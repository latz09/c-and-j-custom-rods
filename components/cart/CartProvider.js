'use client';

import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useRef,
	useState,
	useTransition,
} from 'react';
import {
	getCartAction,
	addToCartAction,
	updateCartLineAction,
	updateCartLinesAction,
	removeCartLinesAction,
} from '@/app/actions/cart';
import { addBuildToCart } from '@/app/actions/builder';
import { fetchCartWithTimeout } from '@/lib/cart/cartHelpers';

const CartContext = createContext(null);

// Shown when a cart action call itself fails (network drop, server error). An add may still
// have gone through then, so the add messages ask the customer to check the cart first.
const CART_FAILED_MESSAGE = 'Could not update your cart. Please try again.';
const ADD_FAILED_MESSAGE = 'Could not add to cart. Please open your cart to check before trying again.';
const BUILD_ADD_FAILED_MESSAGE =
	'Could not add your build to the cart. Please open your cart to check before trying again.';

// After a failed change, wait this long before re-reading the cart: a change that timed out on
// our side often still finishes at Shopify a moment later, and an instant re-read misses it.
const REREAD_DELAY_MS = 1500;

// Dev flag: force the cart refresh to fail ('fail') or never answer ('hang') to check that
// Checkout still goes through. Only takes effect under `npm run dev`. Keep it null in commits.
const FORCE_CART_REFRESH = null;

function testableGetCart() {
	if (process.env.NODE_ENV === 'development') {
		if (FORCE_CART_REFRESH === 'fail') return Promise.reject(new Error('Forced cart refresh failure'));
		if (FORCE_CART_REFRESH === 'hang') return new Promise(() => {});
	}
	return getCartAction();
}

export function CartProvider({ children }) {
	const [cart, setCart] = useState(null);
	const [isOpen, setIsOpen] = useState(false);
	const [error, setError] = useState(null);
	const [isPending, startTransition] = useTransition();
	// Bumped by every mutation result. A refresh that started before a mutation finished is
	// stale and is dropped, so it can't put back a line the customer just removed.
	const cartVersion = useRef(0);

	// Load the existing cart once on mount.
	useEffect(() => {
		let active = true;
		getCartAction()
			.then((res) => {
				if (active && res.cart) setCart(res.cart);
			})
			.catch(() => {}); // network drop: no cart shown yet, the drawer refetches on open
		return () => {
			active = false;
		};
	}, []);

	// Fresh cart from Shopify, so a rod that sold while the tab was open shows as unavailable.
	// Returns { ok, cart } and never throws. ok is false on an error, a network drop or the
	// 5 second timeout; the cart on screen then stays exactly as it is (never emptied).
	const refreshCart = useCallback(async () => {
		const startedAt = cartVersion.current;
		const res = await fetchCartWithTimeout(testableGetCart);
		if (res.ok && startedAt === cartVersion.current) setCart(res.cart);
		return res;
	}, []);

	// Opening the drawer refetches the cart (the drawer shows the cached cart until it lands).
	const openCart = useCallback(() => {
		setError(null); // an old message from a button elsewhere doesn't belong in the drawer
		setIsOpen(true);
		refreshCart();
	}, [refreshCart]);
	const closeCart = useCallback(() => setIsOpen(false), []);

	// Runs a server action, stores the returned cart, reports success. Never throws, so a
	// failure never reaches the error page: it shows as an inline message instead.
	// A failed change is never retried: a timeout may still have gone through at Shopify. The
	// cart is re-read instead, after a short pause (still inside the transition, so the buttons stay disabled until
	// it lands). If that read fails too, the last known cart stays on screen. The cart cookie is
	// never cleared here.
	const run = useCallback(
		(action, { openOnSuccess = false, failedMessage = CART_FAILED_MESSAGE } = {}) =>
			new Promise((resolve) => {
				startTransition(async () => {
					setError(null);
					let res;
					try {
						res = await action();
					} catch (err) {
						console.error('Cart action failed:', err);
						res = { cart: null, error: failedMessage };
					}
					if (!res || res.error) {
						setError(res?.error || failedMessage);
						await new Promise((r) => setTimeout(r, REREAD_DELAY_MS));
						await refreshCart();
						resolve(false);
						return;
					}
					cartVersion.current += 1;
					setCart(res.cart);
					if (openOnSuccess) setIsOpen(true);
					resolve(true);
				});
			}),
		[refreshCart],
	);

	// lines: [{ variantId, quantity?, attributes? }]
	const addLines = useCallback(
		(lines) => run(() => addToCartAction(lines), { openOnSuccess: true, failedMessage: ADD_FAILED_MESSAGE }),
		[run],
	);

	// config: the builder picks. The server validates and prices it, then adds both build lines.
	const addBuild = useCallback(
		(config) => run(() => addBuildToCart(config), { openOnSuccess: true, failedMessage: BUILD_ADD_FAILED_MESSAGE }),
		[run],
	);

	const updateLine = useCallback(
		(lineId, quantity) => run(() => updateCartLineAction(lineId, quantity)),
		[run],
	);

	// Same quantity on several lines at once (a custom build's two lines).
	const updateLines = useCallback(
		(lineIds, quantity) => run(() => updateCartLinesAction(lineIds, quantity)),
		[run],
	);

	const removeLines = useCallback(
		(lineIds) => run(() => removeCartLinesAction(lineIds)),
		[run],
	);

	const value = useMemo(
		() => ({
			cart,
			lines: cart?.lines?.nodes || [],
			totalQuantity: cart?.totalQuantity || 0,
			isOpen,
			isPending,
			error,
			openCart,
			closeCart,
			refreshCart,
			addLines,
			addBuild,
			updateLine,
			updateLines,
			removeLines,
		}),
		[cart, isOpen, isPending, error, openCart, closeCart, refreshCart, addLines, addBuild, updateLine, updateLines, removeLines],
	);

	return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
	const ctx = useContext(CartContext);
	if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
	return ctx;
}

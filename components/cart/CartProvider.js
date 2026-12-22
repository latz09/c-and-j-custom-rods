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

const CartContext = createContext(null);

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
		getCartAction().then((res) => {
			if (active && res.cart) setCart(res.cart);
		});
		return () => {
			active = false;
		};
	}, []);

	// Fresh cart from Shopify, so a rod that sold while the tab was open shows as unavailable.
	// Returns { ok, cart }. ok is false when the fetch failed; the current cart stays as it is.
	const refreshCart = useCallback(async () => {
		const startedAt = cartVersion.current;
		const res = await getCartAction();
		if (res.error) return { ok: false, cart: null };
		if (startedAt === cartVersion.current) setCart(res.cart);
		return { ok: true, cart: res.cart };
	}, []);

	// Opening the drawer refetches the cart (the drawer shows the cached cart until it lands).
	const openCart = useCallback(() => {
		setIsOpen(true);
		refreshCart();
	}, [refreshCart]);
	const closeCart = useCallback(() => setIsOpen(false), []);

	// Runs a server action, stores the returned cart, reports success.
	const run = useCallback(
		(action, { openOnSuccess = false } = {}) =>
			new Promise((resolve) => {
				startTransition(async () => {
					setError(null);
					const res = await action();
					if (res.error) {
						setError(res.error);
						resolve(false);
						return;
					}
					cartVersion.current += 1;
					setCart(res.cart);
					if (openOnSuccess) setIsOpen(true);
					resolve(true);
				});
			}),
		[],
	);

	// lines: [{ variantId, quantity?, attributes? }]
	const addLines = useCallback(
		(lines) => run(() => addToCartAction(lines), { openOnSuccess: true }),
		[run],
	);

	// config: the builder picks. The server validates and prices it, then adds both build lines.
	const addBuild = useCallback(
		(config) => run(() => addBuildToCart(config), { openOnSuccess: true }),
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

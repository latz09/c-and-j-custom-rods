'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import { track } from '@vercel/analytics';
import { useCart } from '@/components/cart/CartProvider';
import CartLineItem from '@/components/cart/CartLineItem';
import CartBuildItem from '@/components/cart/CartBuildItem';
import {
	checkoutUrlAfterRefresh,
	formatMoney,
	groupCartLines,
	countUnavailableLines,
} from '@/lib/cart/cartHelpers';

const EASE = [0.25, 0.46, 0.45, 0.94];

export default function CartDrawer() {
	const { cart, lines, totalQuantity, isOpen, isPending, error, closeCart, refreshCart } = useCart();
	const groups = groupCartLines(lines);
	const unavailableCount = countUnavailableLines(lines);
	const blocked = unavailableCount > 0;
	const unavailableNotice =
		unavailableCount === 1
			? 'An item in your cart is no longer available. Remove it to check out.'
			: `${unavailableCount} items in your cart are no longer available. Remove them to check out.`;
	const [checkingOut, setCheckingOut] = useState(false);
	const panelRef = useRef(null);

	// Back button from Shopify checkout restores this page from the bfcache with the button
	// still in its "checking" state.
	useEffect(() => {
		const onShow = (e) => e.persisted && setCheckingOut(false);
		window.addEventListener('pageshow', onShow);
		return () => window.removeEventListener('pageshow', onShow);
	}, []);

	// Refetch right before leaving for Shopify, so a rod that sold since the drawer opened is
	// caught here. refreshCart never throws and gives up after 5 seconds. Only a Shopify answer
	// that flags a line keeps the customer here; a failed or slow refresh goes on to the
	// checkout URL we already have (Shopify checkout won't sell a sold-out rod anyway).
	async function goToCheckout(e) {
		e.preventDefault();
		if (checkingOut) return;
		setCheckingOut(true);
		// Sent first, without waiting: track() only queues the event, so it never holds up checkout.
		track('Cart - Checkout Click', {
			items: totalQuantity,
			subtotal: Number(cart?.cost?.subtotalAmount?.amount ?? 0),
		});
		const url = checkoutUrlAfterRefresh(await refreshCart(), cart);
		if (!url) {
			setCheckingOut(false);
			return;
		}
		window.location.assign(url);
	}

	// While open: lock page scroll, close on Escape, move focus into the drawer and keep Tab inside
	// it, then hand focus back to whatever opened it (the cart button) on close.
	useEffect(() => {
		if (!isOpen) return;
		const opener = document.activeElement;
		const focusables = () => [
			...(panelRef.current?.querySelectorAll(
				'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])',
			) || []),
		];
		panelRef.current?.querySelector('button[aria-label="Close cart"]')?.focus({ preventScroll: true });
		const onKey = (e) => {
			if (e.key === 'Escape') {
				closeCart();
				return;
			}
			if (e.key !== 'Tab') return;
			const items = focusables();
			if (!items.length) return;
			const first = items[0];
			const last = items[items.length - 1];
			const current = document.activeElement;
			if (!panelRef.current?.contains(current)) {
				e.preventDefault();
				first.focus();
			} else if (e.shiftKey && current === first) {
				e.preventDefault();
				last.focus();
			} else if (!e.shiftKey && current === last) {
				e.preventDefault();
				first.focus();
			}
		};
		document.addEventListener('keydown', onKey);
		// html is the page scroller here (it carries overflow-x hidden), so lock both.
		const html = document.documentElement;
		const prevBody = document.body.style.overflow;
		const prevHtml = html.style.overflow;
		document.body.style.overflow = 'hidden';
		html.style.overflow = 'hidden';
		return () => {
			document.removeEventListener('keydown', onKey);
			document.body.style.overflow = prevBody;
			html.style.overflow = prevHtml;
			if (opener instanceof HTMLElement && document.contains(opener)) opener.focus({ preventScroll: true });
		};
	}, [isOpen, closeCart]);

	return (
		<AnimatePresence>
			{isOpen && (
				<>
					<motion.div
						key='cart-overlay'
						className='fixed inset-0 bg-dark/70 z-[1000000]'
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						transition={{ duration: 0.3, ease: EASE }}
						onClick={closeCart}
					/>

					<motion.aside
						key='cart-panel'
						ref={panelRef}
						role='dialog'
						aria-modal='true'
						aria-label='Shopping cart'
						className='fixed top-0 right-0 h-full w-[93%] max-w-[36rem] 3xl:max-w-[46rem] bg-white z-[1000001] flex flex-col'
						initial={{ x: '100%' }}
						animate={{ x: '0%' }}
						exit={{ x: '100%' }}
						transition={{ duration: 0.4, ease: EASE }}
					>
						<header className='flex items-center justify-between px-1.25 py-1 border-b border-accent'>
							<h6>Your cart ({totalQuantity})</h6>
							<button
								type='button'
								onClick={closeCart}
								aria-label='Close cart'
								className='text-caption underline hover:text-primary transition duration-300'
							>
								Close
							</button>
						</header>

						{/* Live region is always in the drawer, so a line flagged by the refresh after the
						    drawer opened is announced too. */}
						<div role='alert' aria-live='assertive'>
							{blocked && (
								<p className='flex items-start gap-0.5 mx-1.25 mt-1 px-0.75 py-0.75 border-2 border-alert bg-alert/5 rounded text-paragraph-sm font-[700] text-dark'>
									<span className='text-alert mt-0.25'>
										<WarningIcon />
									</span>
									{unavailableNotice}
								</p>
							)}
						</div>

						<div className='flex-1 overflow-y-auto overscroll-contain px-1.25'>
							{groups.length === 0 ? (
								<div className='py-2 flex flex-col items-start gap-0.75'>
									<p className='text-paragraph'>Your cart is empty.</p>
									<Link
										href='/shop/rods'
										onClick={closeCart}
										className='py-0.75 px-1.25 bg-primary hover:bg-dark transition duration-300 text-light text-button rounded'
									>
										Keep shopping
									</Link>
								</div>
							) : (
								<ul>
									{groups.map((group) =>
										group.buildId ? (
											<CartBuildItem key={group.key} lines={group.lines} />
										) : (
											<CartLineItem key={group.key} line={group.lines[0]} />
										),
									)}
								</ul>
							)}
						</div>

						{groups.length > 0 && (
							<footer className='px-1.25 py-1 border-t border-accent bg-accent/30'>
								{error && (
									<p role='alert' className='mb-0.5 text-paragraph-sm text-dark bg-light border border-dark/20 rounded px-0.75 py-0.5'>
										{error}
									</p>
								)}
								{/* Shopify's subtotal can still count a sold line, so it's hidden until the
								    line is removed rather than shown wrong. */}
								{blocked ? (
									<p className='mb-1 text-paragraph-sm'>
										Subtotal shows once the unavailable {unavailableCount === 1 ? 'item is' : 'items are'} removed.
									</p>
								) : (
									<>
										<div className='flex items-center justify-between mb-0.5 text-paragraph-lg font-[700]'>
											<span>Subtotal</span>
											<span>{formatMoney(cart?.cost?.subtotalAmount)}</span>
										</div>
										<p className='mb-1 text-paragraph-sm'>
											Shipping and taxes calculated at checkout.
										</p>
									</>
								)}
								{blocked && (
									<p id='cart-checkout-blocked' className='mb-0.5 text-paragraph-sm font-[700] text-alert'>
										Remove the unavailable {unavailableCount === 1 ? 'item' : 'items'} to check out.
									</p>
								)}
								{blocked ? (
									<button
										type='button'
										disabled
										aria-describedby='cart-checkout-blocked'
										className='block w-full text-center py-0.75 px-1.25 bg-primary text-light text-button rounded opacity-50 cursor-not-allowed'
									>
										Checkout
									</button>
								) : (
									<a
										href={cart?.checkoutUrl}
										onClick={goToCheckout}
										aria-disabled={isPending || checkingOut}
										className={`block text-center py-0.75 px-1.25 bg-primary hover:bg-dark transition duration-300 text-light text-button rounded ${
											isPending || checkingOut ? 'opacity-50 pointer-events-none' : ''
										}`}
									>
										{checkingOut ? 'Checking your cart...' : 'Checkout'}
									</a>
								)}
							</footer>
						)}
					</motion.aside>
				</>
			)}
		</AnimatePresence>
	);
}

// Triangle with an exclamation mark. Decorative: the notice text says it.
function WarningIcon() {
	return (
		<svg viewBox='0 0 16 16' aria-hidden='true' className='w-1 h-1 shrink-0' fill='none'>
			<path d='M8 1.75 15 14.25H1L8 1.75Z' stroke='currentColor' strokeWidth='1.5' strokeLinejoin='round' />
			<path d='M8 6v3.75' stroke='currentColor' strokeWidth='1.75' strokeLinecap='round' />
			<circle cx='8' cy='12' r='0.9' fill='currentColor' />
		</svg>
	);
}

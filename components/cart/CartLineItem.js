'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCart } from '@/components/cart/CartProvider';
import {
	formatMoney,
	getProductUrl,
	isLineUnavailable,
	visibleAttributes,
} from '@/lib/cart/cartHelpers';

export default function CartLineItem({ line }) {
	const { updateLine, removeLines, closeCart, isPending } = useCart();
	const { merchandise: variant, quantity, cost } = line;
	const product = variant?.product;
	const image = variant?.image;
	const url = getProductUrl(product);

	// Single-variant products show "Default Title"; hide it.
	const options = (variant?.selectedOptions || []).filter(
		(o) => o.value !== 'Default Title',
	);
	const attributes = visibleAttributes(line.attributes);
	const discounts = line.discountAllocations || [];

	// Sold or gone: alert border and tint, a badge with an icon (not color alone), dimmed image,
	// struck-through price, a real Remove button. No product link (it would land on the sold page),
	// no quantity controls. The drawer blocks checkout until this line is removed.
	if (isLineUnavailable(line)) {
		const title = product?.title || 'This item';
		return (
			<li className='flex gap-1 my-0.75 p-0.75 border-2 border-alert bg-alert/5 rounded'>
				<div className='relative w-6 h-6 shrink-0 bg-accent/30 rounded overflow-hidden'>
					{image?.url && (
						<Image
							src={image.url}
							alt={image.altText || product?.title || ''}
							fill
							sizes='96px'
							className='object-contain p-0.25 opacity-40 grayscale'
						/>
					)}
				</div>

				<div className='flex-1 min-w-0'>
					<p className='font-[700] text-dark'>{title}</p>

					<p className='mt-0.25'>
						<span className='inline-flex items-center gap-0.25 rounded-full bg-alert text-white px-0.5 py-0.25 text-paragraph-sm font-[700] leading-none'>
							<AlertIcon />
							No longer available
						</span>
					</p>

					<div className='flex items-center justify-between gap-0.5 mt-0.75'>
						<button
							type='button'
							disabled={isPending}
							onClick={() => removeLines([line.id])}
							aria-label={`Remove ${title} from cart`}
							className='py-0.5 px-1 bg-white border border-dark text-dark text-button rounded hover:bg-dark hover:text-light transition duration-300 disabled:opacity-50'
						>
							Remove
						</button>
						{cost?.totalAmount && (
							<span className='text-dark/60 line-through'>
								<span className='sr-only'>Was </span>
								{formatMoney(cost.totalAmount)}
							</span>
						)}
					</div>
				</div>
			</li>
		);
	}

	return (
		<li className='flex gap-1 py-1 border-b border-accent'>
			<div className='relative w-6 h-6 shrink-0 bg-accent/30 rounded overflow-hidden'>
				{image?.url && (
					<Image
						src={image.url}
						alt={image.altText || product?.title || ''}
						fill
						sizes='96px'
						className='object-contain p-0.25'
					/>
				)}
			</div>

			<div className='flex-1 min-w-0'>
				{url ? (
					<Link
						href={url}
						onClick={closeCart}
						className='block font-[700] hover:text-primary transition duration-300'
					>
						{product?.title}
					</Link>
				) : (
					<p className='font-[700]'>{product?.title}</p>
				)}

				{options.length > 0 && (
					<p className='text-paragraph-sm'>
						{options.map((o) => o.value).join(' / ')}
					</p>
				)}

				{attributes.map((a) => (
					<p key={a.key} className='text-paragraph-sm'>
						{a.key}: {a.value}
					</p>
				))}

				{discounts.map((d, i) => (
					<p key={i} className='text-paragraph-sm'>
						{d.title || d.code || 'Discount'}: -{formatMoney(d.discountedAmount)}
					</p>
				))}

				<div className='flex items-center justify-between mt-0.5'>
					<div className='inline-flex items-center gap-0.5'>
						<button
							type='button'
							aria-label='Decrease quantity'
							disabled={isPending}
							onClick={() => updateLine(line.id, quantity - 1)}
							className='w-1.5 h-1.5 border border-accent bg-light hover:bg-accent/50 transition duration-300 rounded-sm disabled:opacity-50'
						>
							-
						</button>
						<span aria-live='polite' className='min-w-1 text-center text-paragraph-sm font-[700]'>{quantity}</span>
						<button
							type='button'
							aria-label='Increase quantity'
							disabled={isPending}
							onClick={() => updateLine(line.id, quantity + 1)}
							className='w-1.5 h-1.5 border border-accent bg-light hover:bg-accent/50 transition duration-300 rounded-sm disabled:opacity-50'
						>
							+
						</button>
					</div>

					<span className='font-[700]'>{formatMoney(cost?.totalAmount)}</span>
				</div>

				<button
					type='button'
					disabled={isPending}
					onClick={() => removeLines([line.id])}
					className='mt-0.5 text-caption underline hover:text-primary transition duration-300 disabled:opacity-50'
				>
					Remove
				</button>
			</div>
		</li>
	);
}

// Exclamation in a circle. Decorative: the badge text says it.
function AlertIcon() {
	return (
		<svg viewBox='0 0 16 16' aria-hidden='true' className='w-[0.875rem] h-[0.875rem] shrink-0' fill='none'>
			<circle cx='8' cy='8' r='7' stroke='currentColor' strokeWidth='1.5' />
			<path d='M8 4.25v4.5' stroke='currentColor' strokeWidth='1.75' strokeLinecap='round' />
			<circle cx='8' cy='11.25' r='1' fill='currentColor' />
		</svg>
	);
}

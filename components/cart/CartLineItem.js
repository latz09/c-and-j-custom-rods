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

	// Sold or gone: no link (it would land on the sold page), no quantity or price, only Remove.
	// The drawer blocks checkout until this line is removed.
	if (isLineUnavailable(line)) {
		return (
			<li className='flex gap-1 py-1 border-b border-accent'>
				<div className='relative w-6 h-6 shrink-0 bg-accent/30 rounded overflow-hidden opacity-50'>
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
					<p className='font-[700]'>{product?.title || 'This item'}</p>
					<p className='text-paragraph-sm font-[700]'>No longer available</p>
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

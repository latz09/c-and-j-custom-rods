import PageContainer from '@/components/animations/PageContainer';
import ButtonLink from '@/components/ui/ButtonLink';

// Site-wide 404 (404 status, noindex from Next). Same layout as the sold page
// (app/shop/rods/[slug]/not-found.js): PageContainer clears the fixed nav, section-y-padding is the
// site's section spacing, and the h1 is styled at h2 size (.h1-as-h2 in globals.css).
// Unknown URLs get this server-rendered. A notFound() from a dynamic route (/shop/reels/[slug],
// /shop/apparel/[slug], /shop/custom/[series]) shows it too, drawn in the browser (Next 15.5, see
// handoffs/phase-l3a-seo-redirects.md).
export default function NotFound() {
	return (
		<PageContainer>
			<section className='section-x-padding section-y-padding flex flex-col items-center text-center'>
				<h1 className='h1-as-h2 max-w-[48rem] text-balance'>We couldn&apos;t find that page</h1>
				<p className='text-paragraph-lg mt-1.25 lg:mt-1.5 max-w-[44rem] text-balance'>
					It may have moved, or the link is out of date. Browse our in-stock rods, or build your own.
				</p>
				{/* Mobile: full-width buttons, same width, stacked. sm and up: side by side. */}
				<div className='mt-2 lg:mt-2.5 w-full max-w-[22rem] sm:max-w-none sm:w-auto flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-1'>
					<ButtonLink href='/shop/rods' variant='primary-on-light' event='404 page - In-Stock Rods' className='w-full sm:w-auto'>
						Shop in-stock rods
					</ButtonLink>
					<ButtonLink href='/shop/custom' variant='secondary-on-light' event='404 page - Custom Rod Builder' className='w-full sm:w-auto'>
						Build a custom rod
					</ButtonLink>
				</div>
			</section>
		</PageContainer>
	);
}

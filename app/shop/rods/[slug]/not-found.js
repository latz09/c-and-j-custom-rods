import PageContainer from '@/components/animations/PageContainer';
import ButtonLink from '@/components/ui/ButtonLink';

// Sold page. Shown (404 status) by ./page.js when a /shop/rods/[slug] is neither a series nor a
// rod that is for sale: sold (0 inventory), archived, or an unknown handle. Every in-stock rod is
// one of a kind, so a sold rod's old link lands here. The site-wide app/not-found.js covers
// everything else.
// PageContainer clears the fixed nav (pt-[10vh]); section-y-padding is the site's section spacing.
// The h1 keeps the page's one h1 but is styled at h2 size (.h1-as-h2 in globals.css).
export default function SoldRodNotFound() {
	return (
		<PageContainer>
			<section className='section-x-padding section-y-padding flex flex-col items-center text-center'>
				<h1 className='h1-as-h2 max-w-[48rem] text-balance'>
					This rod has sold or is no longer available
				</h1>
				<p className='text-paragraph-lg mt-1.25 lg:mt-1.5 max-w-[44rem] text-balance'>
					Every in-stock rod is one of a kind. Browse the rods we have now, or build your own.
				</p>
				{/* Mobile: full-width buttons, same width, stacked. sm and up: side by side. */}
				<div className='mt-2 lg:mt-2.5 w-full max-w-[22rem] sm:max-w-none sm:w-auto flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-1'>
					<ButtonLink href='/shop/rods' variant='primary-on-light' event='Sold page - In-Stock Rods' className='w-full sm:w-auto'>
						Shop in-stock rods
					</ButtonLink>
					<ButtonLink href='/shop/custom' variant='secondary-on-light' event='Sold page - Custom Rod Builder' className='w-full sm:w-auto'>
						Build a custom rod
					</ButtonLink>
				</div>
			</section>
		</PageContainer>
	);
}

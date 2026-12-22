import ButtonLink from '@/components/ui/ButtonLink';

// Sold page. Shown (404 status) by ./page.js when a /shop/rods/[slug] is neither a series nor a
// rod that is for sale: sold (0 inventory), archived, or an unknown handle. Every in-stock rod is
// one of a kind, so a sold rod's old link lands here. The site-wide app/not-found.js covers
// everything else.
export default function SoldRodNotFound() {
	return (
		<section className='section-x-padding min-h-[60vh] flex flex-col items-center justify-center text-center py-5'>
			<h1 className='mb-1.5'>This rod has sold or is no longer available</h1>
			<p className='text-paragraph-lg mb-2.5 max-w-[40rem]'>
				Every in-stock rod is one of a kind. Browse the rods we have now, or build your own.
			</p>
			<div className='flex flex-col lg:flex-row items-center gap-1'>
				<ButtonLink href='/shop/rods' variant='primary-on-light' event='Sold page - In-Stock Rods'>
					Shop in-stock rods
				</ButtonLink>
				<ButtonLink href='/shop/custom' variant='secondary-on-light' event='Sold page - Custom Rod Builder'>
					Build a custom rod
				</ButtonLink>
			</div>
		</section>
	);
}

import { notFound } from 'next/navigation';
import { fetchContent as fc } from '@/utils/cms/fetchContent';
import { getProductByHandle } from '@/utils/shopify/getProductByHandle';
import { getProductsByTagQuery } from '@/utils/shopify/getProductsByTagQuery';
import { ROD_LIST_OPTIONS } from '@/utils/shopify/rodListOptions';
import { FETCH_SERIES_LANDING_PAGE_QUERY as SERIES_Q } from '@/data/queries/pages/FETCH_SERIES_LANDING_PAGE_QUERY';
import { FETCH_PRODUCT_TESTIMONIAL_QUERY as TQ } from '@/data/queries/testimonials/FETCH_PRODUCT_TESTIMONIAL_QUERY';
import { FETCH_GLOBAL_CTA_QUERY as CQ } from '@/data/queries/globalCta/FETCH_GLOBAL_CTA_QUERY';
import { fetchSeoSettings } from '@/utils/cms/fetchSeoSettings';
import { seoMetadata, metaDescription, notFoundMetadata } from '@/utils/seo/buildPageMetadata';
import PageContainer from '@/components/animations/PageContainer';
import RodSeriesHero from '@/components/sections/in-stock-rods/RodSeriesHero';
import RodCard from '@/components/sections/in-stock-rods/RodCard';
import SeriesEmptyState from '@/components/sections/in-stock-rods/SeriesEmptyState';
import CallToAction from '@/components/ui/CallToActions';
import RodProductDetail from '@/components/sections/in-stock-rods/product-detail/RodProductDetail';

// A slug is a series (Sanity) or a rod (Shopify handle). Both fetches throw on an API error or
// timeout, so a Shopify outage shows the error page, never the sold page. `product` is null only
// when Shopify answered cleanly with no product (unknown handle, archived, or unpublished).
async function resolveSlug(slug) {
	const [series, product] = await Promise.all([
		fc(SERIES_Q, { slug }),
		getProductByHandle(slug),
	]);
	return { series, product };
}

// Sold, archived or never existed: the sold page (./not-found.js) with a 404 status.
// A rod at 0 inventory stays in Shopify with availableForSale false until Flow archives it.
const isForSale = (product) => product?.availableForSale === true;

// Series: name and water type, series copy, hero image. Rod: Shopify title, short description,
// featured image. Anything else is the sold page: a title only, no canonical (notFoundMetadata).
export async function generateMetadata({ params }) {
	const { slug } = await params;
	const [{ series, product }, site] = await Promise.all([resolveSlug(slug), fetchSeoSettings()]);
	const path = `/shop/rods/${slug}`;

	if (series) {
		const water = series.applicationType === 'ice' ? 'Ice Rods' : 'Open Water Rods';
		return seoMetadata({
			site,
			path,
			title: `${series.name} ${water}`,
			description: metaDescription(series.description, site?.defaultDescription),
			image: series.heroImage?.asset?.url,
		});
	}

	if (isForSale(product)) {
		return seoMetadata({
			site,
			path,
			title: product.title,
			description: metaDescription(
				product.metafields?.short_description || product.description,
				site?.defaultDescription,
			),
			image: product.featuredImage?.url,
		});
	}

	return notFoundMetadata('Rod not available');
}

const RodsSlugPage = async ({ params }) => {
	const { slug } = await params;
	const { series, product } = await resolveSlug(slug);

	// ----- SERIES LANDING BRANCH -----
	if (series) {
		const tagQuery = `tag:'${series.applicationType}' AND tag:'${series.slug}'`;
		const products = await getProductsByTagQuery(tagQuery, ROD_LIST_OPTIONS);

		return (
			<PageContainer>
				<RodSeriesHero data={series} />

				<div className='section-x-padding space-y-2.5 lg:space-y-3.5'>
					<h2>{`Rods in the ${series.name} Series`}</h2>
					{products.length > 0 ? (
						<div className='  grid md:grid-cols-2 lg:grid-cols-3 gap-1.5 mt-1.5 lg:mt-1.25'>
							{products.map((p, index) => (
								<RodCard key={p.id} product={p} index={index} />
							))}
						</div>
					) : (
						<SeriesEmptyState series={series} />
					)}
				</div>

				<div className='mt-5 lg:mt-8.75'>
					<CallToAction variant='product' />
				</div>
			</PageContainer>
		);
	}

	// ----- PRODUCT DETAIL BRANCH -----
	if (isForSale(product)) {
		const seriesTag =
			product.tags.find((t) => t !== 'open-water' && t !== 'ice') ?? '';

		const [testimonialData, ctaData, seriesInfo] = await Promise.all([
			fc(TQ, { seriesTag }),
			fc(CQ),
			fc(SERIES_Q, { slug: seriesTag }),
		]);

		const testimonial = testimonialData?.matched || testimonialData?.default;
		const ctaBanner = ctaData?.productCtaBanner;

		return (
			<PageContainer>
				<RodProductDetail
					product={product}
					testimonial={testimonial}
					seriesInfo={seriesInfo}
					seriesTag={seriesTag}
					ctaBanner={ctaBanner}
				/>
				<CallToAction variant='product' />
			</PageContainer>
		);
	}

	notFound();
};

export default RodsSlugPage;
export const revalidate = 10;

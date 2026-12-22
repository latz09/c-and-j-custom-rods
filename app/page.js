import { buildPageMetadata as BPM } from '@/utils/seo/buildPageMetadata';
import { fetchContent as fc } from '@/utils/cms/fetchContent';
import { getProductByHandle } from '@/utils/shopify/getProductByHandle';
import { getProductsByCollection } from '@/utils/shopify/getProductsByCollection';
import { ROD_LIST_OPTIONS } from '@/utils/shopify/rodListOptions';
import { FETCH_HOME_PAGE_QUERY as Q } from '@/data/queries/pages/FETCH_HOME_PAGE_QUERY';
import PageContainer from '@/components/animations/PageContainer';
import Hero from '@/components/sections/home-page/Hero';
import FeaturedProduct from '@/components/sections/home-page/FeaturedProduct';
import Collections from '@/components/sections/home-page/Collections';
import AboutBlurb from '@/components/sections/home-page/AboutBlurb';
import CallToAction from '@/components/ui/CallToActions';

export async function generateMetadata() {
	return BPM({ slug: '/', query: Q, isRoot: true });
}

// The CMS pick, if it's still for sale. A sold, archived or unset pick falls back to the newest
// available in-stock rod, so the section never links to the sold page. Nothing available at all:
// product is null and FeaturedProduct renders nothing.
async function resolveFeaturedProduct(featured) {
	const picked = featured?.productHandle
		? await getProductByHandle(featured.productHandle)
		: null;
	if (picked?.availableForSale) return { product: picked, category: featured.category };

	const [newest] = await getProductsByCollection('in-stock-rods', {
		...ROD_LIST_OPTIONS,
		first: 1,
		warnIfCutOff: false,
	});
	const fallback = newest ? await getProductByHandle(newest.handle) : null;
	return fallback?.availableForSale
		? { product: fallback, category: 'rods' }
		: { product: null, category: null };
}

const Home = async () => {
	const data = await fc(Q);

	const { hero, shopCollections, aboutBlurb } = data ? data : {};

	const { product: featuredProduct, category: featuredCategory } =
		await resolveFeaturedProduct(data?.featuredProduct);

	return (
		<PageContainer>
			<Hero data={hero} />
			<div className='bg-dark space-y-5 lg:space-y-8.75 lg:pt-8.75 pb-5 lg:pb-8.75'>
				<FeaturedProduct
					featuredProduct={featuredProduct}
					data={{ ...data?.featuredProduct, category: featuredCategory }}
				/>
				<Collections data={shopCollections} />
			</div>
			<AboutBlurb data={aboutBlurb} />
			<CallToAction variant='triple' />
		</PageContainer>
	);
};

export default Home;

export const revalidate = 10;

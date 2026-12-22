import { fetchContent as fc } from '@/utils/cms/fetchContent';
import { getProductsByCollection } from '@/utils/shopify/getProductsByCollection';
import { FETCH_SITEMAP_SERIES_QUERY as Q } from '@/data/queries/seo/FETCH_SITEMAP_SERIES_QUERY';
import { SITE_URL } from '@/utils/seo/siteDefaults';

// /sitemap.xml. Static pages, live series (in-stock and builder), and every product that is for
// sale right now. Sold rods drop out on the next refresh (the L2 webhook refreshes the Shopify cache
// within seconds). Reels and apparel are listed only while available too.
// The Custom Rod Build and Build Options helper products are tagged `builder` and are never listed.

const STATIC_PATHS = [
	'/',
	'/shop/rods',
	'/shop/custom',
	'/shop/reels',
	'/shop/apparel',
	'/about',
	'/reviews',
	'/contact',
	'/legal/privacy-policy',
];

const PRODUCT_OPTIONS = { first: 250, availableOnly: true };

const isRod = (p) => p.tags?.some((t) => t === 'ice' || t === 'open-water');
const isHelper = (p) => p.tags?.includes('builder');

const entry = (path, lastModified) => ({
	url: `${SITE_URL}${path === '/' ? '' : path}`,
	...(lastModified && { lastModified }),
});

export default async function sitemap() {
	const [series, rods, reels, apparel] = await Promise.all([
		fc(Q),
		getProductsByCollection('in-stock-rods', PRODUCT_OPTIONS),
		getProductsByCollection('reels', PRODUCT_OPTIONS),
		getProductsByCollection('apparel', PRODUCT_OPTIONS),
	]);

	return [
		...STATIC_PATHS.map((path) => entry(path)),
		...(series?.inStock ?? []).map((s) => entry(`/shop/rods/${s.slug}`, s._updatedAt)),
		...(series?.builder ?? []).map((s) => entry(`/shop/custom/${s.slug}`, s._updatedAt)),
		...rods.filter((p) => isRod(p) && !isHelper(p)).map((p) => entry(`/shop/rods/${p.handle}`)),
		...reels.filter((p) => !isHelper(p)).map((p) => entry(`/shop/reels/${p.handle}`)),
		...apparel.filter((p) => !isHelper(p)).map((p) => entry(`/shop/apparel/${p.handle}`)),
	];
}

export const revalidate = 10;

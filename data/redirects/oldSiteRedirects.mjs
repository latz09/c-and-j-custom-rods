// data/redirects/oldSiteRedirects.mjs
// Permanent redirects (308) from the old candjcustomrods.com URLs to the new routes.
// Full map and test results: docs/build/launch/redirect-map.md.
//
// Order matters: Next uses the first rule that matches, so specific rules come before the fallbacks.
// Every target is a real page, so each old URL takes one hop.
// No rule for `/` and `/legal/privacy-policy`: same path on both sites.

// Old in-stock series slugs that still exist with the same slug on the new site.
const LIVE_SERIES =
	'hole-hog|hog-whip|eyece-commander|panfish-carbon|panfish-spinning|bass-spinning|walleye-spinning';
const WATER = 'ice-rods|open-water-rods';

// Only old-site paths may be redirected. A rule outside these first segments could catch
// /api/shopify-webhook (Shopify does not follow redirects) or a live page, so the build fails instead.
const ALLOWED_FIRST_SEGMENTS = ['shop-rods', 'who-we-are', 'feedback', 'get-in-touch'];

const rules = [
	// Main pages
	{ source: '/who-we-are', destination: '/about' },
	{ source: '/feedback', destination: '/reviews' },
	{ source: '/get-in-touch', destination: '/contact' },

	// Custom rods: the old ice and open water custom pages go to the one builder landing page
	{ source: '/shop-rods/custom-rods', destination: '/shop/custom' },
	{ source: `/shop-rods/custom-rods/:water(${WATER})`, destination: '/shop/custom' },

	// In-stock landing pages: no ice-only or open-water-only pages on the new site
	{ source: '/shop-rods/in-stock-rods', destination: '/shop/rods' },
	{ source: `/shop-rods/in-stock-rods/:water(${WATER})`, destination: '/shop/rods' },

	// In-stock series, and old rod pages under them (old rod slugs don't match Shopify handles)
	{
		source: `/shop-rods/in-stock-rods/:water(${WATER})/:series(${LIVE_SERIES})`,
		destination: '/shop/rods/:series',
	},
	{
		source: `/shop-rods/in-stock-rods/:water(${WATER})/:series(${LIVE_SERIES})/:rod`,
		destination: '/shop/rods/:series',
	},

	// Panger was renamed Hog Whip
	{ source: '/shop-rods/in-stock-rods/ice-rods/panger', destination: '/shop/rods/hog-whip' },
	{ source: '/shop-rods/in-stock-rods/ice-rods/panger/:rod', destination: '/shop/rods/hog-whip' },

	// Fallbacks: retired or unknown series (Bass Casting, Musky Casting, Musky Spinning) and anything else
	{ source: '/shop-rods/custom-rods/:path*', destination: '/shop/custom' },
	{ source: '/shop-rods/:path*', destination: '/shop/rods' },
];

// Throws at build time (next.config.mjs calls this from redirects()) if a source starts anywhere
// but an allowed old-site segment. An allowlist on purpose: a blocklist like "not /api" would let
// a catch-all such as /:path* through.
function assertOldSitePaths(list) {
	for (const { source } of list) {
		const first = source.split('/')[1];
		if (!ALLOWED_FIRST_SEGMENTS.includes(first)) {
			throw new Error(
				`oldSiteRedirects: "${source}" is not an old-site path. Allowed first segments: ${ALLOWED_FIRST_SEGMENTS.join(', ')}`,
			);
		}
	}
	return list;
}

export function oldSiteRedirects() {
	return assertOldSitePaths(rules).map((rule) => ({ ...rule, permanent: true }));
}

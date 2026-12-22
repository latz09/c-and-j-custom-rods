// utils/seo/siteDefaults.js
// The one source for the site's public URL. Canonicals, og:url, JSON-LD, the sitemap and robots
// all build from SITE_URL. A code constant on purpose, not an env var: a wrong or missing env var
// would break every canonical. Sanity seoSettings.siteUrl is not read anywhere.
export const SITE_URL = 'https://candjcustomrods.com';

// The only host that may be indexed. middleware.js sends noindex on every other host (preview
// domains, *.vercel.app, www before Vercel redirects it). Derived, so there is one value to change.
export const PRODUCTION_HOST = new URL(SITE_URL).host;

// Share image when Sanity seoSettings.ogImage is empty. A copy of that Sanity image (1200x630).
export const FALLBACK_OG_IMAGE = '/images/og-default.jpg';

// Brand names for the Organization JSON-LD. The official spelling plus the ways people search it.
export const SITE_NAME = 'C & J Custom Rods';
export const SITE_ALTERNATE_NAMES = ['C and J Custom Rods', 'C&J Custom Rods'];

import { SITE_URL } from '@/utils/seo/siteDefaults';

// /robots.txt. Crawling is allowed on every host on purpose: preview hosts are kept out of Google
// by the noindex header in middleware.js, which Google only sees if it may fetch the page.
export default function robots() {
	return {
		rules: [{ userAgent: '*', allow: '/', disallow: ['/api/'] }],
		sitemap: `${SITE_URL}/sitemap.xml`,
	};
}

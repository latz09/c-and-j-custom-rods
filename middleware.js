import { NextResponse } from 'next/server';
import { PRODUCTION_HOST } from '@/utils/seo/siteDefaults';

// noindex on every host except the production domain: preview hosts (c-and-j.latzwebdesign.com),
// *.vercel.app deployment URLs, localhost, and www until Vercel redirects it. Keyed on the host
// name, not an env var or a flag, so it switches off on the real domain by itself at launch.
// robots.txt still allows crawling everywhere: Google has to fetch a page to see this header.
export function middleware(request) {
	const host = (request.headers.get('host') || '').toLowerCase();
	const response = NextResponse.next();

	if (host !== PRODUCTION_HOST) {
		response.headers.set('X-Robots-Tag', 'noindex, nofollow');
	}

	return response;
}

// Never runs on /api (the Shopify webhook must be reached directly, see guide-jordan.md section 9)
// or on Next's static files. Pages, /robots.txt and /sitemap.xml still go through it.
export const config = {
	matcher: ['/((?!api/|_next/static/|_next/image|favicon.ico).*)'],
};

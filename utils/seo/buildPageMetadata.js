// utils/seo/buildPageMetadata.js

import { fetchContent }      from '@/utils/cms/fetchContent'
import { fetchSeoSettings }  from '@/utils/cms/fetchSeoSettings'
import { FALLBACK_OG_IMAGE } from '@/utils/seo/siteDefaults'

// Shared metadata for every indexable page: title, description, canonical, Open Graph, Twitter.
// Relative paths resolve against metadataBase (SITE_URL, set in app/layout.js).
// Next merges metadata shallowly: a page that sets openGraph or twitter replaces the layout's whole
// object, so siteName and type are repeated here.
// `title` is the page's own title; the layout's template adds " | C & J Custom Rods". Pass
// { absolute: '...' } for a title that should not get the template (the home page).
// `image` is a URL. Width and height only when known (the 1200x630 defaults); Shopify and Sanity
// photos go without them.
export function seoMetadata({ site, path, title, description, image, keywords, noIndex = false }) {
	const ogTitle = typeof title === 'string'
		? (site?.titleTemplate ? site.titleTemplate.replace('%s', title) : title)
		: title?.absolute

	const ogImage = image
		? { url: image }
		: { url: site?.ogImage ?? FALLBACK_OG_IMAGE, width: 1200, height: 630 }

	return {
		title,
		description,
		...(keywords && { keywords }),
		alternates: { canonical: path },
		robots: { index: !noIndex, follow: true },
		openGraph: {
			title: ogTitle,
			description,
			url: path,
			siteName: site?.siteName,
			type: 'website',
			images: [ogImage],
		},
		twitter: {
			card: 'summary_large_image',
			title: ogTitle,
			description,
			images: [ogImage.url],
		},
	}
}

// Plain text for a meta description: whitespace collapsed, cut at a word near 160 characters.
// Empty text gives the fallback (usually the site default).
export function metaDescription(text, fallback) {
	const clean = text?.replace(/\s+/g, ' ').trim()
	if (!clean) return fallback
	if (clean.length <= 160) return clean
	return `${clean.slice(0, 157).replace(/\s+\S*$/, '')}...`
}

// Metadata for a 404 (sold rod, unknown handle, hidden series): a title only. No canonical and no
// og:url, so a gone page never points search engines at itself. Next adds noindex with the 404.
export const notFoundMetadata = (title = 'Page not found') => ({ title })

// "Title | Brand" from the Sanity template, unless the title already names the site.
function withBrand(title, site) {
	if (!site?.titleTemplate || (site.siteName && title.includes(site.siteName))) return title
	return site.titleTemplate.replace('%s', title)
}

// Metadata for a Sanity-driven page. Page `seo` fields win; otherwise `fallbackTitle` (code) and the
// site defaults. Without a fallbackTitle the site's default title is used as-is (home page).
// `isRoot`: the home page shares the layout's segment, so the layout title template never applies
// to it. Its Sanity title is run through the template here and passed as absolute, so <title>,
// og:title and twitter:title all carry the brand name once.
export async function buildPageMetadata({ slug, query, fallbackTitle, isRoot = false }) {
	const [pageData, site] = await Promise.all([
		fetchContent(query),
		fetchSeoSettings(),
	])

	// seoSettings document not created in Sanity yet: return empty until it exists
	if (!site) return {}

	// Most page queries return seo at the top level; the In-Stock Rods query nests it under `page`.
	const seo = pageData?.seo ?? pageData?.page?.seo

	const title = isRoot && seo?.title
		? { absolute: withBrand(seo.title, site) }
		: seo?.title ?? fallbackTitle ?? { absolute: site.defaultTitle }

	return seoMetadata({
		site,
		path:        slug,
		title,
		description: seo?.description ?? site.defaultDescription,
		image:       seo?.ogImage,
		keywords:    seo?.keywords ?? site.keywords,
		noIndex:     seo?.noIndex,
	})
}

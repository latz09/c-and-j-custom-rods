import { Analytics } from '@vercel/analytics/next';


import Footer from '@/components/layout/navigation/Footer';
import { fetchSeoSettings } from '@/utils/cms/fetchSeoSettings';
import { buildOrganizationSchema } from '@/lib/seo/buildOrganizationSchema';
import { SITE_URL, FALLBACK_OG_IMAGE } from '@/utils/seo/siteDefaults';
import JsonLd from '@/components/seo/JsonLd';
import NavigationContainer from '@/components/layout/navigation/NavigationContainer';
import { CartProvider } from '@/components/cart/CartProvider';
import CartDrawer from '@/components/cart/CartDrawer';
import './globals.css';
import { Roboto_Condensed } from 'next/font/google';

// Guide uses a single family — Roboto Condensed — for both headings and
// body copy, at weights 400 (body/paragraphs), 500 (buttons/links), and
// 600 (headings H1-H6). No italics used anywhere in the guide. Loaded
// twice so it can feed both CSS vars the config/globals reference.
const robotoCondensedHeading = Roboto_Condensed({
	subsets: ['latin'],
	weight: ['600'],
	display: 'swap',
	variable: '--font-heading',
});

const robotoCondensedBody = Roboto_Condensed({
	subsets: ['latin'],
	weight: ['400', '500'],
	display: 'swap',
	variable: '--font-body',
});

export async function generateMetadata() {
	const seo = await fetchSeoSettings();
	// metadataBase from the code constant, never Sanity seoSettings.siteUrl (see siteDefaults.js).
	if (!seo) return { metadataBase: new URL(SITE_URL) };
	const ogImage = seo.ogImage ?? FALLBACK_OG_IMAGE;

	// Defaults for pages that set no metadata of their own (404s). No canonical and no og:url here:
	// each indexable page sets its own through buildPageMetadata, and the sold page must have none.
	return {
		metadataBase: new URL(SITE_URL),
		applicationName: seo.siteName,
		title: {
			default: seo.defaultTitle,
			template: seo.titleTemplate,
		},
		description: seo.defaultDescription,
		keywords: seo.keywords,
		icons: { icon: '/favicon.ico' },
		verification: {
			google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || '',
		},
		openGraph: {
			title: seo.defaultTitle,
			description: seo.defaultDescription,
			siteName: seo.siteName,
			images: [{ url: ogImage, width: 1200, height: 630 }],
			type: 'website',
		},
		twitter: {
			card: 'summary_large_image',
			title: seo.defaultTitle,
			description: seo.defaultDescription,
			...(seo.twitterHandle && { creator: seo.twitterHandle }),
			images: [ogImage],
		},
	};
}

export default async function RootLayout({ children }) {
	const seo = await fetchSeoSettings(); // same cached call — no extra Sanity hit
	const schema = buildOrganizationSchema(seo);

	return (
		<html lang='en'>
			<body
				className={`min-h-screen ${robotoCondensedHeading.variable} ${robotoCondensedBody.variable}`}
			>
				{schema && <JsonLd data={schema} />}
				<CartProvider>
					<NavigationContainer />
					{children}
					<Footer businessName={seo?.siteName} />
					<CartDrawer />
				</CartProvider>
				<Analytics />
				
				{/* {(await draftMode()).isEnabled && <VisualEditingClient />} */}
			</body>
		</html>
	);
}
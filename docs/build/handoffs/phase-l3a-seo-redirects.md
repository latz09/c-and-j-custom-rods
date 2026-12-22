# Phase L3A Handoff: Launch prep, SEO and redirects (part 1)

**Date:** 2026-12-22
**Status:** Partially complete. Stopped at the session token limit after step 6 (metadata and the site 404). Redirects, the webhook check and the redirect map are not started.
**Next phase:** L3A part 2 (finish L3A), then L3B

## Repo state at end of session
- Frontend `latz09/c-and-j-custom-rods`: branch `phase-l3a-seo-redirects` from `master` at `1fcda5d3`. Commits: `31d401d0`, `8df1192d`, `e9deba1c`, `525cd2e1`, then the docs commit at the branch tip. Merged to `master`: no (finish L3A first)
- `phase-l2-live-results` (docs only, diff checked) fast-forwarded into `master` and pushed at the start of the session: `master` = `1fcda5d3` on GitHub
- CMS `latz09/c-and-j-custom-rods-cms`: untouched
- Pushed: `phase-l3a-seo-redirects` no (Jordan: don't push or merge yet)
- Lint: only the existing `ApparelProductDetail.js` warning. Build: passes

## Step status
| Step | Status | Commit |
|---|---|---|
| Merge L2 docs, branch | Done | `1fcda5d3` on `master` |
| L3A.1 Site URL, metadata base, template leftovers | Done | `31d401d0` |
| Middleware noindex by host, matcher off `/api` | Done, tested | `8df1192d` |
| L3A.2 Sitemap and robots (Next built-in, `next-sitemap` removed) | Done, tested | `e9deba1c` |
| L3A.3 Metadata and OG on every route | Done, except the home title (below) | `31d401d0`, `525cd2e1` |
| L3A.3b Home `<title>` without the brand name | **Not started** | |
| L3A.4 Site 404 restyled | Done (server-rendered for unknown URLs) | `525cd2e1` |
| L3A.4 Dynamic-route 404s rendered on the server | **Stopped per time-box.** Cause found, options below, needs Jordan's pick | |
| L3A.5 Redirects + allowlist guard | **Not started** | |
| Webhook check (`webhook-test.mjs` + POST curl) | **Not started** (runs after L3A.5) | |
| L3A.6 `docs/build/launch/redirect-map.md` | **Not started** | |
| Wrap-up: how-to notes, `architecture.md`, `guide-jordan.md`, plan L3A "as built" | **Not started** (tracker row only) | |

## What got built
| File | New / Changed | What it does |
|---|---|---|
| `utils/seo/siteDefaults.js` | New | `SITE_URL = 'https://candjcustomrods.com'` (code constant, no env var), `PRODUCTION_HOST` derived from it, `FALLBACK_OG_IMAGE` |
| `utils/seo/buildPageMetadata.js` | Changed | `seoMetadata()` (title, description, canonical, robots, full openGraph with url, siteName and type, twitter). `buildPageMetadata()` takes `fallbackTitle`, reads `seo` at the top level or under `page` (the In-Stock Rods query nests it, so its Sanity SEO was never read before). `metaDescription()` (trim to about 160 characters). `notFoundMetadata()` (title only, no canonical) |
| `app/layout.js` | Changed | `metadataBase` from `SITE_URL`, no `og:url` in the layout (each page sets its own; 404s get none), share image falls back to `FALLBACK_OG_IMAGE` |
| `lib/seo/buildOrganizationSchema.js` | Changed | JSON-LD `url` is `SITE_URL`, logo falls back to the repo image |
| `data/queries/seo/FETCH_SEO_SETTINGS_QUERY.js` | Changed | No longer fetches `siteUrl` |
| Static pages (`about`, `contact`, `reviews`, `shop/rods`, `shop/custom`, `shop/reels`, `shop/apparel`) | Changed | `fallbackTitle` for when Sanity `seo.title` is empty (fixes "C & J Custom Rods \| C & J Custom Rods") |
| `app/legal/privacy-policy/page.js` | Changed | Had no metadata; now title, description, canonical |
| `app/shop/rods/[slug]/page.js` | Changed | Series: "{name} Ice Rods" or "{name} Open Water Rods", series description, hero image. Rod: Shopify title, `short_description` or description, featured image. Sold or unknown: `notFoundMetadata('Rod not available')` |
| `app/shop/reels/[slug]`, `app/shop/apparel/[slug]`, `app/shop/custom/[series]` | Changed | Full metadata; a missing product or series returns `notFoundMetadata()` with no canonical |
| `app/not-found.js` | Changed | Restyled to match the sold page: PageContainer, `h1-as-h2`, two `ButtonLink`s with `404 page - ...` events |
| `middleware.js` | Changed | `X-Robots-Tag: noindex, nofollow` on every host except `PRODUCTION_HOST`. Matcher skips `/api/`, `_next/static/`, `_next/image`, `favicon.ico` |
| `app/sitemap.js`, `app/robots.js` | New | Built-in sitemap and robots on `SITE_URL`. Sitemap: 9 static pages, series with `inStockStatus == "live"`, builder series with `builderStatus == "live"`, available rods (tagged `ice`/`open-water`), available reels and apparel; anything tagged `builder` is excluded. `revalidate = 10` and the Shopify reads carry the `shopify-catalog` tag, so the webhook refreshes it. robots: allow `/`, disallow `/api/`, sitemap line |
| `data/queries/seo/FETCH_SITEMAP_SERIES_QUERY.js` | New | Live in-stock and live builder series slugs |
| `public/images/og-default.jpg` | New | Copy of the Sanity default share image (C&J logo on topo, 1200x630). Used only if Sanity `seoSettings.ogImage` is cleared |
| `package.json`, `package-lock.json`, `.gitignore` | Changed | `next-sitemap` uninstalled, `sitemap` and `postbuild` scripts dropped, its gitignore lines dropped |
| Deleted | | `next-sitemap.config.js`, `app/opengraph-image.jpg` (Latz template image), `lib/seo/mainLayoutMetadata.js` and `lib/seo/pageMetadata.js` (unused Latz template), `public/images/business-name.png` (Latz logo, unused), `public/images/landing-hero-holder/` (copy of the template OG image, unused) |

## Tests run (local production build, `npm run build && npm start`)
- **Noindex by host** (`/`, a rod page, `/robots.txt`, `/sitemap.xml` each): plain localhost noindex; `Host: candjcustomrods.com` **no** `X-Robots-Tag` on all four; `Host: www.candjcustomrods.com` noindex; `Host: c-and-j.latzwebdesign.com` noindex. Pass.
- **robots.txt:** `Allow: /`, `Disallow: /api/`, `Sitemap: https://candjcustomrods.com/sitemap.xml`. Pass.
- **Sitemap:** 88 URLs, all `https://candjcustomrods.com`, none on www or latzwebdesign.com. 8 in-stock series (the 3 hidden ones, Bass Casting and Musky Casting/Spinning, left out), 7 builder series (Ice Reaper is comingSoon, left out), 56 rods, 4 reels, 3 apparel. No helper products. Every URL requested: 88 of 88 return 200 (one rod 404'd once, see "Found, not in the plan"). Shopify probe: all 56 rod handles for sale, 3 rounds. Pass.
- **Metadata** (with `Host: candjcustomrods.com`): `/about`, `/shop/rods/hole-hog`, a rod, a reel, `/shop/custom/hole-hog` each show a branded title, canonical and `og:url` on the real domain, and the right image (Sanity for series and builder, Shopify for products). Sold page and `/zzz-nope`: no canonical, no `og:url`. `/zzz-nope` returns 404 with the new text in the HTML. Pass.
- **Home** `<title>` is "Custom Fishing Rods for Ice & Open Water" with no brand name: see L3A.3b.

**Still to run:** home and `/about` title, og:title and twitter:title brand-name check (L3A.3b); every redirect test; the webhook check; lint and build at the end; Jordan's browser list.

## Decisions made this session (Jordan)
- Production domain `https://candjcustomrods.com`, no www. The www to non-www redirect is done in Vercel at cutover, not in code.
- **Site URL is a code constant only.** No `NEXT_PUBLIC_SITE_URL`, because a wrong env var would break every canonical. `PRODUCTION_HOST` is derived from `SITE_URL`. Searched first: the env var was only used by `next-sitemap.config.js` (now deleted). `architecture.md` still lists it: remove at wrap-up. The L5.1 checklist item for it is now moot.
- Sanity `seoSettings.siteUrl` (currently `https://www.acmecleaning.com`) is not read by the code.
- Preview host: noindex on every host except `candjcustomrods.com`, by host name, so it can't stay on after launch. Plain localhost must be noindex.
- `/api/shopify-webhook` must never be caught by redirects or middleware. Redirect guard is an **allowlist**: throw unless a source's first path segment is exactly `shop-rods`, `who-we-are`, `feedback` or `get-in-touch` (a `/api` prefix check is not enough: `/:path*` would pass).
- `next-sitemap` uninstalled (approved).
- Sitemap: only `inStockStatus` live series, only `builderStatus` live builder series, never the helper products, no sold rods.
- Default share image: the Sanity `seoSettings.ogImage` (C&J logo on topo, 1200x630), with the repo copy as fallback.
- Email footer: "Powered by **Latz Web Design**" (`emails/EmailLayout.js`) is a clearly labeled credit, so it stays as is.
- Redirect answers: `/feedback` to `/reviews` (it was the testimonials page). Old ice and open water landing pages go to the general `/shop/rods` and `/shop/custom`: **no new ice-only or open-water-only pages**. Retired series (Bass Casting, Musky Casting, Musky Spinning) fall to `/shop/rods` (in-stock) and `/shop/custom` (custom) through the fallback rules, no extra rules. Old custom per-series pages go to `/shop/custom`. www old URLs take two hops (Vercel, then Next): leave it.
- Sold page must not output a canonical (done). Server-rendering fix time-boxed: stop and report if not cheap (done, see below).
- Commit after each step; don't push or merge the L3A branch; give results and a browser test list before that.

## L3A.4: why dynamic 404s render in the browser (time-boxed, not fixed)
- **Cause:** Next 15.5 behavior. When a page calls `notFound()` during an on-request render, React's server render can't use the client-side not-found boundary, so the page shell fails. Next catches it (`node_modules/next/dist/server/app-render/app-render.js` about line 1388), sets 404, and sends an empty `<html id="__next_error__">`; the browser then draws the not-found UI from the RSC payload. Affects `/shop/rods/[slug]` (sold page), reels, apparel and builder 404s. `/zzz-nope` is fine because `/_not-found` is prerendered as a normal page.
- **Ruled out:** ISR (same with `export const dynamic = 'force-dynamic'`, tested and reverted), bots (Googlebot UA gets the same empty body).
- **Effects:** status 404 and `noindex` are right. No text in the HTML (Google indexes 404s neither way, so SEO impact is small). The sold page title is the layout default "C & J Custom Rods", not "Rod not available", because the error shell drops the route metadata. It has no canonical either way.
- **Options for Jordan:**
  1. **Accept it** (recommended for launch): correct status and noindex, the page shows after JS loads.
  2. **Middleware rewrite** for `/shop/rods/:slug`: check Shopify and Sanity in middleware, rewrite sold/unknown slugs to a prerendered sold route with status 404. Adds a Storefront call to every rod page view and duplicates `resolveSlug`. Not cheap.
  3. **Wait for or test a Next upgrade** (16.x) after launch, then recheck.

## Not started, for the next session (in order)
1. **L3A.3b: home title brand name.** The home `<title>` shows "Custom Fishing Rods for Ice & Open Water" with no brand, because the layout's title template doesn't apply to `app/page.js` (same segment). Fix: when `homePage` `seo.title` is set, pass `title: { absolute: ... }` built from the existing Sanity `titleTemplate` (`titleTemplate.replace('%s', seo.title)`); if `seo.title` is empty, keep `defaultTitle` as now. `seoMetadata` already builds og:title from the template for string titles; for the home case make og:title and twitter:title use the same absolute string. Check `<title>`, `og:title` and `twitter:title` each show "C & J Custom Rods" exactly once on `/` and on `/about`.
2. **L3A.5: redirects.** `data/redirects/oldSiteRedirects.js` + `redirects()` in `next.config.mjs`, all `permanent: true` (308). Allowlist guard that throws at build time (see Decisions). Rules, most specific first:
   - `/who-we-are` to `/about`; `/feedback` to `/reviews`; `/get-in-touch` to `/contact`
   - `/shop-rods/custom-rods`, `/shop-rods/custom-rods/ice-rods`, `/shop-rods/custom-rods/open-water-rods` to `/shop/custom`
   - `/shop-rods/in-stock-rods`, `.../ice-rods`, `.../open-water-rods` to `/shop/rods`
   - `/shop-rods/in-stock-rods/:type(ice-rods|open-water-rods)/:series(hole-hog|hog-whip|eyece-commander|panfish-carbon|panfish-spinning|bass-spinning|walleye-spinning)` and the same with `/:rod` to `/shop/rods/:series`
   - `.../ice-rods/panger` and `.../ice-rods/panger/:rod` to `/shop/rods/hog-whip`
   - Fallbacks: `/shop-rods/custom-rods/:path*` to `/shop/custom`, then `/shop-rods/:path*` to `/shop/rods`
   - No rule for `/` and `/legal/privacy-policy` (same path)
   - Tests: for every line of `old-urls.txt` show status, target, hop count and final status (expect one 308 then 200; the two same-path URLs 200 with no redirect). Also the Seafoam rod URL, one Panger URL, one made-up `/shop-rods/...` URL, one made-up `/shop-rods/custom-rods/...` URL.
3. **Webhook check** after the redirects: `npm run build && npm start`, `node --env-file=.env.local scripts/webhook-test.mjs` (4 of 4 PASS), then `curl -s -D - -o /dev/null -X POST http://localhost:3000/api/shopify-webhook` and the same with `-H "Host: candjcustomrods.com"`: expect the route's 401 with no `Location` and no `X-Robots-Tag`.
4. **L3A.6:** `docs/build/launch/redirect-map.md`: every mapping, the pattern rules, the no-match list (Bass Casting, Musky Casting, Musky Spinning, any unknown series, via fallbacks), test results.
5. **Wrap-up:** lint, build, how-to notes (site URL constant, noindex by host, sitemap contents, `seoSettings.siteUrl` unused, fallback titles, 404 behavior), `architecture.md` (drop `NEXT_PUBLIC_SITE_URL`, add sitemap/robots/middleware), `guide-jordan.md` (L5: webhooks use the apex URL, not www, or Shopify gets a redirect), plan L3A "as built" and L5.1 (`NEXT_PUBLIC_SITE_URL` moot; middleware item becomes "check `curl -I https://candjcustomrods.com` has no `X-Robots-Tag`"), browser test list for Jordan, final handoff.

## Found, not in the plan
- Live preview canonical, `og:url` and JSON-LD pointed to `https://www.acmecleaning.com` (Sanity `seoSettings.siteUrl` template value). Fixed in code.
- Sitemap and robots pointed to `www.latzwebdesign.com` and listed only 9 static pages. Fixed.
- Sanity content (Jordan or Chris, in Studio): `seoSettings.defaultDescription` is literally "Default Description" and shows on every page without its own description (static pages, 404s). Pages need SEO descriptions. Some page SEO titles are now set (home, about); the rest use the code fallback titles.
- In-Stock Rods page Sanity SEO was never read (nested under `page`). Fixed.
- More Latz template leftovers deleted (listed above). Favicon is the C&J mark (checked); no apple-icon or manifest exists.
- **One-off false 404s on for-sale rods** in local tests: twice, each on the first request for that rod (one was the L2 test rod, archived and restored earlier today). Not reproducible: 112 more requests after a restart all 200, and Shopify returned every handle 3 of 3 rounds. Likely stale-while-revalidate serving an old cached "not for sale" answer from `.next/cache` (survives rebuilds) once, then refreshing. In production the webhook clears that cache. Watch for it in the browser test; if a for-sale rod ever shows the sold page on Vercel, investigate before launch.
- `docs/build/launch/old-seo-baseline.md` does **not** exist. It wasn't made this session, so there is no list of missing search terms.

## Admin changes outside the code
- `master` pushed with the L2 docs (`1fcda5d3`). Done (approved).
- Sanity Studio: real `defaultDescription` and page SEO descriptions. To do (Jordan or Chris).
- Optional: set Sanity `seoSettings.siteUrl` to `https://candjcustomrods.com` for tidiness (not read). To do (Jordan).
- Vercel: no `NEXT_PUBLIC_SITE_URL` needed. If it exists, it can be removed.

## Start of next session
- Kickoff: `Continue Phase L3A on phase-l3a-seo-redirects. Follow CLAUDE.md.`
- Prerequisites: none; stay on `phase-l3a-seo-redirects` (not merged).
- Read: this handoff, `docs/build/plan.md` (L3A), `docs/build/launch/old-urls.txt`.
- Ask Jordan which L3A.4 option he picks (recommended: accept).
- First step: L3A.3b (home title), then L3A.5.

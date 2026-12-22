# Phase L3A Handoff: Launch prep, SEO and redirects

**Date:** 2026-12-22
**Status:** Complete (two sessions: part 1, then part 2 on the same branch). Not pushed or merged.
**Next phase:** L3B

## Repo state at end of session
- Frontend `latz09/c-and-j-custom-rods`: branch `phase-l3a-seo-redirects` from `master` at `1fcda5d3`. Commits: `31d401d0`, `8df1192d`, `e9deba1c`, `525cd2e1`, then the docs commit at the branch tip. Part 2 commits: `422e028e` (home title), `455174d8` (Organization schema), `26521e67` (SEO baseline), `b81ffa42` (redirects), `081e5981` (redirect map), then the wrap-up docs commit at the branch tip. Merged to `master`: no
- `phase-l2-live-results` (docs only, diff checked) fast-forwarded into `master` and pushed at the start of the session: `master` = `1fcda5d3` on GitHub
- CMS `latz09/c-and-j-custom-rods-cms`: untouched
- Pushed: `phase-l3a-seo-redirects` no (Jordan: don't push or merge yet)
- Lint: only the existing `ApparelProductDetail.js` warning. Build: passes (from a deleted `.next`)

## Step status
| Step | Status | Commit |
|---|---|---|
| Merge L2 docs, branch | Done | `1fcda5d3` on `master` |
| L3A.1 Site URL, metadata base, template leftovers | Done | `31d401d0` |
| Middleware noindex by host, matcher off `/api` | Done, tested | `8df1192d` |
| L3A.2 Sitemap and robots (Next built-in, `next-sitemap` removed) | Done, tested | `e9deba1c` |
| L3A.3 Metadata and OG on every route | Done, except the home title (below) | `31d401d0`, `525cd2e1` |
| L3A.3b Home title brand name | Done, tested | `422e028e` |
| Organization schema name and alternateName | Done, tested | `455174d8` |
| False sold pages check | Not reproduced from a cold `.next`; code checked, no change | |
| Old site SEO baseline + gap list | Done | `26521e67` |
| L3A.4 Site 404 restyled | Done (server-rendered for unknown URLs) | `525cd2e1` |
| L3A.4 Dynamic-route 404s rendered on the server | **Accepted for launch** (Jordan, Dec 22). Known limitation | |
| L3A.5 Redirects + allowlist guard | Done, tested | `b81ffa42` |
| Webhook check (`webhook-test.mjs` + POST curl) | Done, pass | no change |
| L3A.6 `docs/build/launch/redirect-map.md` | Done | `081e5981` |
| Wrap-up: how-to notes, `architecture.md`, `guide-jordan.md`, plan | Done | docs commit |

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

## Part 2 (this session)
| File | New / Changed | What it does |
|---|---|---|
| `utils/seo/buildPageMetadata.js`, `app/page.js` | Changed | `isRoot` option: the home page's Sanity title goes through `titleTemplate` and is passed as `{ absolute }` (the layout template never applies to the root segment). Skips the template if the title already contains the site name |
| `utils/seo/siteDefaults.js`, `lib/seo/buildOrganizationSchema.js` | Changed | `SITE_NAME` and `SITE_ALTERNATE_NAMES` constants; JSON-LD `name` "C & J Custom Rods", `alternateName` ["C and J Custom Rods", "C&J Custom Rods"] |
| `data/redirects/oldSiteRedirects.mjs` | New | 13 rules, all 308, first-segment allowlist guard that throws at build time. `.mjs` (not `.js`) so `next.config.mjs` imports it without Node's module-type warning |
| `next.config.mjs` | Changed | `redirects()` returns `oldSiteRedirects()` |
| `docs/build/launch/old-seo-baseline.md` | New | Title, description, headings and body text of all 19 old URLs (read-only, live site), plus the gap list |
| `docs/build/launch/redirect-map.md` | New | Rules, no-match list, test results |

**Part 2 tests (local production build from a deleted `.next`):**
- Home: `<title>`, `og:title`, `twitter:title` = "Custom Fishing Rods for Ice & Open Water \| C & J Custom Rods". `/about` = "Who We Are \| C & J Custom Rods". Brand once on each. Pass.
- JSON-LD: `"@type":"LocalBusiness","name":"C & J Custom Rods","alternateName":["C and J Custom Rods","C&J Custom Rods"]`. Pass.
- False sold pages: every `/shop/rods/*` URL in the sitemap requested once from a cold start (8 series, 56 rods, plus `/shop/rods`): 65 of 65 return 200, including the 32" Neon Orange Carbon Crush (Olive Drab Green) and 36" Metallic Blue Carbon Crush (Gray). Part 1 recorded only that one of the two false 404s was the L2 test rod; the other rod's name wasn't logged. Code: `shopifyFetch` throws on any non-OK status (429 included) and on GraphQL `errors` (THROTTLED included); `fetchContent` rethrows. Only a clean answer with `product: null` reaches `notFound()`. Cause in part 1: an ISR-cached 404 or data-cache `null` from when the rod was archived during testing, served once by stale-while-revalidate. No code change.
- Redirects: all 19 old URLs plus Seafoam rod, `panger`, a made-up Panger rod, `musky-casting`, a made-up `/shop-rods` URL, a made-up `/shop-rods/custom-rods` URL: 308 then 200, one hop; `/` and `/legal/privacy-policy` 200, no redirect. Full table in `redirect-map.md`. Guard: `/:path*`, `/api/shopify-webhook`, `/shop/rods/x`, `/shop-rodsx/y`, `/:first/shop-rods` each throw.
- Webhook: `webhook-test.mjs` 4 of 4 PASS. Unsigned POST to `/api/shopify-webhook` with and without `Host: candjcustomrods.com`: 401, no `Location`, no `X-Robots-Tag`.
- Lint and build: pass (existing apparel warning only).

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

## L3A.4: why dynamic 404s render in the browser (accepted for launch)
- **Decision (Jordan, Dec 22):** option 1, accept for launch. Known limitation; recheck after a Next upgrade.
- **Cause:** Next 15.5 behavior. When a page calls `notFound()` during an on-request render, React's server render can't use the client-side not-found boundary, so the page shell fails. Next catches it (`node_modules/next/dist/server/app-render/app-render.js` about line 1388), sets 404, and sends an empty `<html id="__next_error__">`; the browser then draws the not-found UI from the RSC payload. Affects `/shop/rods/[slug]` (sold page), reels, apparel and builder 404s. `/zzz-nope` is fine because `/_not-found` is prerendered as a normal page.
- **Ruled out:** ISR (same with `export const dynamic = 'force-dynamic'`, tested and reverted), bots (Googlebot UA gets the same empty body).
- **Effects:** status 404 and `noindex` are right. No text in the HTML (Google indexes 404s neither way, so SEO impact is small). The sold page title is the layout default "C & J Custom Rods", not "Rod not available", because the error shell drops the route metadata. It has no canonical either way.
- **Options for Jordan:**
  1. **Accept it** (recommended for launch): correct status and noindex, the page shows after JS loads.
  2. **Middleware rewrite** for `/shop/rods/:slug`: check Shopify and Sanity in middleware, rewrite sold/unknown slugs to a prerendered sold route with status 404. Adds a Storefront call to every rod page view and duplicates `resolveSlug`. Not cheap.
  3. **Wait for or test a Next upgrade** (16.x) after launch, then recheck.

## Found, not in the plan
- Live preview canonical, `og:url` and JSON-LD pointed to `https://www.acmecleaning.com` (Sanity `seoSettings.siteUrl` template value). Fixed in code.
- Sitemap and robots pointed to `www.latzwebdesign.com` and listed only 9 static pages. Fixed.
- Sanity SEO text (`defaultDescription`, `siteUrl`, title and description on all 8 pages): done by Jordan Dec 22. Closed.
- In-Stock Rods page Sanity SEO was never read (nested under `page`). Fixed.
- More Latz template leftovers deleted (listed above). Favicon is the C&J mark (checked); no apple-icon or manifest exists.
- **One-off false 404s on for-sale rods** in part 1 local tests (checked in part 2, see above): twice, each on the first request for that rod (one was the L2 test rod, archived and restored earlier today). Not reproducible: 112 more requests after a restart all 200, and Shopify returned every handle 3 of 3 rounds. Likely stale-while-revalidate serving an old cached "not for sale" answer from `.next/cache` (survives rebuilds) once, then refreshing. In production the webhook clears that cache. Watch for it in the browser test; if a for-sale rod ever shows the sold page on Vercel, investigate before launch.
- Old site: `/shop-rods/custom-rods/ice-rods` and `/open-water-rods` already redirect to `/shop-rods/custom-rods` there.
- Gap list (`old-seo-baseline.md`): "Panfish Carbon" (old series name) appears nowhere on the new site; "ready to ship" / "prebuilt", "hard water", "custom ice rod" are gone; `/shop/rods` lost the per-series descriptions (species, blank material). Copy decisions for Jordan and Chris, nothing changed.
- Trailing-slash old URLs (`/who-we-are/`) take two hops (Next strips the slash first). Accepted.

## Admin changes outside the code
- `master` pushed with the L2 docs (`1fcda5d3`). Done (approved).
- Sanity Studio SEO text: done (Jordan, Dec 22).
- Vercel: no `NEXT_PUBLIC_SITE_URL` needed. If it exists, it can be removed.

## Start of next session
- Jordan first: push `phase-l3a-seo-redirects`, check the Vercel preview (browser test list in the chat), merge into `master`.
- Kickoff: `Starting Phase L3B. Follow CLAUDE.md.`
- Read: this handoff, `docs/build/plan.md` (L3B).

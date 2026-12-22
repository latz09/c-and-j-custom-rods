# Phase L3B Handoff (session 1 of 2): Timeout, error pages, cleanup

**Date:** 2026-12-22
**Status:** Partially complete. L3B.7, L3B.6 and L3B.1 done. L3B.2, L3B.3, L3B.4 and L3B.5 are left for session 2 on the same branch.
**Next:** L3B session 2 (Lighthouse and accessibility, analytics events, Chris's checklist, final L3B handoff)

## Repo state at end of session
- Frontend `latz09/c-and-j-custom-rods`: branch `phase-l3b-quality-pass` from `master` at `a1a31e6c` (L3A merged). Commits: `974609da` (L3B.7), `038c10b8` (L3B.6), `391b2a30` (L3B.1), then this docs commit at the branch tip. Merged to `master`: no
- CMS `latz09/c-and-j-custom-rods-cms`: untouched (another session is working there)
- Pushed: no (Jordan: don't push or merge yet)
- Lint: clean, no warnings (the old `ApparelProductDetail.js` warning is fixed). Build: passes
- No local servers or headless Chrome left running. The temporary timeout override is gone (searched the repo, `.next` included: no match)

## Step status
| Step | Status | Commit |
|---|---|---|
| L3B.7 Shopify timeout + cart failure handling | Done, tested | `974609da` |
| L3B.6 `app/error.js` + `app/global-error.js` | Done, tested (global-error not forced, see below) | `038c10b8` |
| L3B.1 Dead code and flags | Done | `391b2a30` |
| L3B.2 Lighthouse and accessibility | Session 2 | |
| L3B.3 Analytics events | Session 2 | |
| L3B.4 `final-review-checklist.md` | Session 2 | |
| L3B.5 Handoff reminder (tax, shipping, weights before the checklist goes out) | Session 2 (final handoff) | |

## What got built
| File | New / Changed | What it does |
|---|---|---|
| `utils/shopify/shopifyFetch.js` | Changed | `SHOPIFY_TIMEOUT_MS = 8000`. Every call gets a new `AbortSignal.timeout(8000)`. A timeout throws `Shopify API timed out after 8000ms`; it never reads as "no product" or "no cart". Non-OK status and GraphQL errors still throw as before. Covers catalog and cart calls (both use this function) |
| `components/cart/CartProvider.js` | Changed | `run()` never throws: a rejected server action call becomes the inline message `Could not update your cart. Please try again.` On any failed change: no retry, wait `REREAD_DELAY_MS` (1.5s), then re-read the cart (`refreshCart`) inside the same transition, so buttons stay disabled until it lands. If the re-read fails, the last known cart stays. The cookie is never cleared on a failure. `openCart()` clears an old message |
| `components/ui/AddToCartButton.js` | Changed | Shows the error below the button on a failed add (in-stock rods, reels, apparel). Before this, a failed add showed nothing: the drawer only opens on success |
| `components/sections/rod-builder/AddBuildToCartButton.js` | Changed | Comment only (it already showed its error below the button) |
| `app/error.js` | New | Branded error page, same layout as the 404 and sold pages. "Try again" runs `router.refresh()` and `reset()` together in `startTransition`, so it refetches from the server. "Go to the home page" link (`Error page - Home` event). The raw error goes only to the console and server logs |
| `app/global-error.js` | New | Minimal last-resort page with its own `<html>` and `<body>`, `globals.css` only, no Shopify or Sanity fetch, same retry, `next/link` home link |
| `components/sections/in-stock-rods/rodImageBlend.js` | Changed | `SKIP_BLEND_FOR_WHITE_BLANKS`, `isWhiteBlank()` and `shouldBlendRodImages()` removed. Only `BLEND_CLASS` is left. Behavior unchanged: every rod photo blends, as before |
| `FeaturedProduct.js`, `RodCard.js`, `RodProductDetail.js` | Changed | Use `BLEND_CLASS` directly (glow photos still skipped in `FeaturedProduct` and `ProductGallery`) |
| `components/cart/CartDrawer.js` | Changed | Unused `hasUnavailableLines` import removed (the helper stays in `cartHelpers.js`) |
| `components/sections/apparel/ApparelProductDetail.js` | Changed | `productVariants` wrapped in `useMemo` (fixes the long-standing lint warning) |
| Deleted | | `data/set-up/SanitySetup.js`, `data/set-up/SEOSetup.js` (unused starter files, held all 6 TODOs), `components/ui/button-kits/` (4 kits + README, nothing imported them; the live button is `components/ui/ButtonLink.js`) |

## How the timeouts were forced (test only, removed before commit)
- A temporary block in `shopifyFetch.js` read an env var set on the command line, `SHOPIFY_TIMEOUT_TEST_FILE`, naming a scratch file. The server re-read the file on every call, so the failure could be switched on and off without a restart:
  - `off`: normal 8s timeout
  - `all:1`: every Shopify call times out after 1 ms (Shopify down)
  - `mutation:150`: only cart mutations time out after 150 ms. The request reaches Shopify and usually still goes through, which is the real "timed out on our side but applied at Shopify" case
- Normal `npm run build` (no override at build time, so prerender wasn't affected), then `next start` with the env var set. `.next/cache/fetch-cache` deleted before the page tests, so the tested pages had nothing cached.
- Browser tests: headless Chrome driven over the DevTools protocol with Node's built-in WebSocket (scripts in the session scratchpad, nothing installed, nothing in the repo).
- Bogus token test: `SHOPIFY_STOREFRONT_ACCESS_TOKEN=bogus npx next start` (command line only, `.env.local` untouched).
- The block was removed, the build re-run without it, and the repo searched: no match.

## Test results (local production build)
**Pages (uncached, `all:1`)**
| URL | Shopify down | Shopify back |
|---|---|---|
| A rod page | 500, browser shows "Something went wrong", no raw error text | 200, the rod |
| `/shop/rods/hole-hog` (series) | 500 | 200 |
| `/shop/rods/zzz-made-up-rod` | 500 (never the sold page while Shopify is down) | 404, sold page |
| `/shop/reels/zzz`, `/shop/custom/hole-hog` | 500 | builder 200 |
| `/`, `/shop/rods` (already cached) | 200, last good page | 200 |
- Error not cached: the same URLs returned 200 on the next request once Shopify was back.
- Bogus Storefront token: a real rod and a made-up rod both 500. With the real token the made-up rod is 404 with the sold page.
- Data cache with the signal: 25 cached Shopify reads in `fetch-cache` carry the `shopify-catalog` tag, and a warmed rod page returned 200 with Shopify forced down. Caching works.

**Retry button (headless Chrome)**
- Rod page timed out, Shopify back on, "Try again": the rod page loaded (h1 = the rod title).
- Series page: "Try again" while Shopify was still down stayed on the error page; the next "Try again" after Shopify came back loaded the series.

**Cart (headless Chrome).** Each row: cart count before, then after the re-read. Cart cookie unchanged in every row, never the error page.
| Action | `all:1` (change and re-read both fail) | `mutation:150` (change times out, re-read works) |
|---|---|---|
| Add in-stock rod | 1 to 1, "Could not add to cart." below the button | 1 to 2, message shown, re-read picked up the add that went through |
| Add custom build | 2 to 2, "Could not add your build to the cart." | 2 to 4, message shown, re-read picked up the build |
| Build quantity up | 4 to 4, "Could not update cart." | 4 to 6, message shown, re-read picked it up |
| Remove in-stock rod | 2 to 2, message | 2 to 2, message (the remove didn't reach Shopify in time) |
| Remove build | 6 to 6, message | 6 to 2, message, re-read picked up the remove |
- A page reload after each run matched the re-read counts (Shopify's real state).
- Before the 1.5s pause was added, the re-read ran right away and missed changes that Shopify finished a moment later (they showed one step late). With the pause it caught every case above.
- In-stock quantity changes weren't tested: rods are always quantity 1. Reel and apparel quantity changes go through the same `updateLine` path.
- Not forced: `global-error.js` (needs a Sanity failure, see Known issues).

## Which failures reach which error page
- **`app/error.js`** (the site nav, footer and cart drawer stay around it): any failure while rendering a page. That covers every Shopify read (home featured rod, In-Stock grid, series pages, rod, reel and apparel pages, builder base prices) and every page-level Sanity query.
- **`app/global-error.js`** (replaces the whole document): failures in the root layout itself. Both are Sanity: `fetchSeoSettings()` in `app/layout.js` (also used by the layout metadata) and the nav's Sanity query in `NavigationContainer`, which renders in the layout outside the page's error boundary. `Footer` doesn't fetch (it gets `siteName` as a prop).
- **Cart: neither.** Cart reads and changes are server actions called from the browser, so a failure is an inline message (drawer footer, or below the Add to cart button). The first cart load on page load fails silently: the badge stays empty until the drawer is opened, which re-reads the cart.
- In `npm run dev` Next shows its error overlay instead; the pages only show as customers see them in a production build.

## Shopify call chains (up to 8s each)
| Where | Calls in a row | Worst case |
|---|---|---|
| Home (`app/page.js`, `resolveFeaturedProduct`) | Sanity page query, then featured pick by handle, then newest in-stock rod, then that rod by handle | 3 Shopify calls, 24s, plus Sanity. Home is a cached page, so this mostly runs in the background refresh |
| Builder add to cart (`addBuildToCart`) | Helper products (alongside Sanity), then `cartLinesAdd`, then `cartCreate` if the cart expired | 3, 24s |
| In-stock add to cart (`addLinesToCart`) | `cartLinesAdd`, then `cartCreate` if the cart expired | 2, 16s |
| Series page (`/shop/rods/[slug]`) | `resolveSlug` (Shopify and Sanity together), then the series rods | 2, 16s |
- **Vercel function limit (Jordan to check, Settings, Functions):** with Fluid compute the limit is 300s and none of this matters. Without it, the default is 10s (Hobby) or 15s (Pro), and these chains could hit it first: a page would get Vercel's own 504 instead of the branded page. A cart action would still show the inline message (the client catches a failed action call).

## Background refresh has no timeout
Next 15.5 drops the `signal` when it refreshes a stale cached fetch in the background (`node_modules/next/dist/server/lib/patch-fetch.js`, "don't pass through signal when revalidating"). The customer is served the cached copy right away, so no page hangs, but that background refresh can run to the function limit if Shopify hangs. Noted in a comment in `shopifyFetch.js`. No change; recheck after a Next upgrade.

## Sanity timeout gap (not changed, Jordan's call)
Server-side Sanity reads (`sanityClient.fetch`, `fetchContent`, `fetchSeoSettings`) have no short timeout. A hung Sanity request hangs the page until the function limit. A Sanity failure in the root layout shows `global-error.js`; in a page, `error.js`. Left as is this phase.

## Stale docs (fix in session 2 wrap-up)
- `docs/build/architecture.md` line 52: lists `data/set-up/` (SanitySetup.js, SEOSetup.js). Deleted, remove the line.
- `docs/build/architecture.md` line 190: says the `data/set-up/` starter files point at `/static/cms-guide.pdf`. Files are gone, drop that sentence.
- `docs/build/status-2026-12-18.md` lines 138 and 234 mention the same files (old status doc, can stay as history).
- Add `app/error.js`, `app/global-error.js`, the 8s timeout and the cart failure behavior to `architecture.md`, and a how-to note.

## Unused variables (left in place, Jordan's call)
Found with ESLint `no-unused-vars` (the project config doesn't flag these). Some may be UI turned off on purpose.
- `app/reviews/page.js:15` `testimonials`
- `components/layout/navigation/Footer.js:21` `CopyRight`
- `components/sections/about-page/SuccessOnWater.js:41-49` `canPrev`, `canNext`, `prev`, `next`
- `components/sections/contact/SubmitContactForm.js:57` `err`
- `components/sections/home-page/Hero.js:22` `rodImage`
- `components/sections/in-stock-rods/RodCard.js:10` `CARD_IMAGE_SIZE`
- `components/sections/in-stock-rods/RodSeriesHero.js:6` `applicationType`, `slug`
- `components/sections/in-stock-rods/product-detail/RodProductDetail.js:15,17` `description`, `tags`

## Decisions made this session (Jordan)
- Timeout: 8 seconds for every server Shopify call, catalog and cart, a new signal per call.
- Cart: a timeout or Shopify failure is an inline message, never the error page. Keep the cart ID and items. Never treat a timeout as "no cart". Never auto-retry a change; re-read the cart before the customer can try again, keep the last known cart if that read fails. (Added by Claude, tested: a 1.5s pause before the re-read.)
- `app/global-error.js`: yes, minimal, own html and body, no Shopify or Sanity fetch.
- `SKIP_BLEND_FOR_WHITE_BLANKS`: deleted, behavior unchanged.
- Sanity timeouts: leave, note here.
- TODOs: all 6 were in the deleted starter files; none were real, nothing moved to `open-items.md`.
- Unused variables: leave all in place.

## Admin changes outside the code
- None this session.
- To do (Jordan): check the Vercel function duration limit (above). Check the Vercel plan for custom events (L3B.3: Vercel only records custom events on Pro or Enterprise).

## Carried forward for session 2 (Jordan's rules, given this session)
**L3B.2 Lighthouse and accessibility** (npx lighthouse is approved)
- Home, a series page, a product page, the builder, the cart drawer. Before and after scores in the handoff.
- Don't change any site copy, for SEO or any other reason. Alt text and aria labels are fine.
- Don't change brand colors, layout or visual design. List those issues for Jordan instead.
- localhost is noindex, which lowers the SEO score. Expected, leave it.
- Lighthouse won't open the cart drawer: check it open by hand (keyboard, focus, Escape, labels).

**L3B.3 Analytics**
- Builder step completed, build added to cart, in-stock add to cart, checkout click. `track()` from `@vercel/analytics`, named like the nav events.
- Fire add-to-cart events only after the add succeeds (`addLines` / `addBuild` resolve `true`).
- Never send sticker text or anything else a customer types.
- The checkout event must send before the redirect without delaying or blocking checkout.
- Vercel records custom events only on Pro or Enterprise. Build them either way, note it in the handoff.

**L3B.4 `docs/build/final-review-checklist.md`**
- Plain language, no em dashes, one checkbox per thing to look at and a notes line each. Pages and flows as in the plan.
- In-stock count: "27 as of Dec 22" (drops when a rod sells).
- Four in-stock series are empty right now: Eyece Commander, Hog Whip, Ice Reaper, Walleye Spinning. Verify against live data first.
- Test checkout: card number 1, any name, any future date, any 3-digit code. Ask Chris to use a custom build. If he tests an in-stock rod it comes off the site, so he should tell Jordan, who puts it back.
- Mark shipping, tax and the Ice Reaper builder status as "update before sending".
- L3B.5: the final handoff reminds Jordan to do the L5 Shopify tax, shipping and weight setup before sending the checklist.

**Session rules:** commit after each item, keep the session under about 120k tokens (stop, commit and hand off if close), don't push or merge, don't touch `../cms`. Jordan is editing builder blank colors in Sanity; changes there are expected, not bugs.

## Start of next session
- Kickoff: `Continuing Phase L3B, session 2 of 2. Follow CLAUDE.md. Read docs/build/plan.md and docs/build/handoffs/phase-l3b-quality-pass-1.md, then check out phase-l3b-quality-pass (don't branch from master).`
- First step: L3B.2, after the rundown and Jordan's go-ahead.
- Read: this handoff, `docs/build/plan.md` (L3B section).

# Phase L1B Handoff: Stock states (frontend)

**Date:** 2026-12-22
**Status:** Complete. Browser checklist passed (Jordan, Dec 22)
**Next phase:** L2, Auto-remove on sale

## Repo state at end of phase
- Frontend `latz09/c-and-j-custom-rods`: branch `phase-l1b-stock-states` (from `master` at `8a243bf9`), commits `d8f86469` (stock states), `c65bc8ec` (cart refresh timeout), `d04e9e7d` (cart line and sold page polish), plus docs commits; the branch tip is the commit that marks L1B done. Merged to `master`: pending (Jordan pushes and merges)
- CMS `latz09/c-and-j-custom-rods-cms`: untouched (`main` at `c26e7c1`)
- Pushed: no

## What got built
| File | New / Changed | What it does |
|---|---|---|
| `data/queries/pages/FETCH_SERIES_LANDING_PAGE_QUERY.js` | Changed | Excludes only `hidden` (a leftover `comingSoon` loads as live). Adds `builderStatus` |
| `components/sections/in-stock-rods/RodsBySeriesSection.js` | Changed | Every card links. Empty series: "None available right now" badge, no price, "View {series}". Coming soon and Out of stock states removed. Dead `WaterTypeToggle` removed |
| `components/sections/in-stock-rods/WaterTypeBadge.js` | Deleted | Imported nowhere (repo-wide search) |
| `components/sections/in-stock-rods/SeriesEmptyState.js` | New | "None available right now, check back soon." plus a build button: `/shop/custom/{slug}` only when `builderStatus` is `live`, else `/shop/custom` |
| `app/shop/rods/[slug]/page.js` | Changed | Series grid uses `ROD_LIST_OPTIONS`, empty state instead of the old line. Product branch only when `availableForSale` is true, otherwise `notFound()` |
| `app/shop/rods/[slug]/not-found.js` | New | Sold page: "This rod has sold or is no longer available", Shop in-stock rods, Build a custom rod |
| `utils/shopify/getProductsByTagQuery.js`, `getProductsByCollection.js` | Changed | Options `{ first, newestFirst, availableOnly }` (+ `warnIfCutOff` on the collection). Availability is filtered in the Shopify query (`available_for_sale:true` / `filters: [{ available: true }]`) and again after the fetch. Warns in the server log when a grid is cut off. Reels and apparel call with defaults: order and limit unchanged |
| `utils/shopify/rodListOptions.js` | New | `ROD_LIST_OPTIONS = { first: 250, newestFirst: true, availableOnly: true }` |
| `app/shop/rods/page.js` | Changed | Both rod fetches use `ROD_LIST_OPTIONS` |
| `utils/shopify/shopifyFetch.js` | Changed | Throws on a non-OK HTTP status, so an outage can never read as "no product" |
| `app/page.js` | Changed | Featured product: the Studio pick if for sale, else the newest available in-stock rod, else nothing |
| `lib/cart/cartHelpers.js` | Changed | `isLineUnavailable` (variant unavailable, or no variant / product; build lines never), `hasUnavailableLines`, `fetchCartWithTimeout` (5 s, never throws), `checkoutUrlAfterRefresh` |
| `components/cart/CartProvider.js` | Changed | `refreshCart` (through `fetchCartWithTimeout`), run on every `openCart`. Only a Shopify answer replaces the cart. A refresh that started before a mutation finished is dropped (can't restore a removed line). Dev flag `FORCE_CART_REFRESH` ('fail' / 'hang', dev only, null in commits) |
| `components/cart/CartDrawer.js` | Changed | Checkout refetches the cart before redirecting (`checkoutUrlAfterRefresh`), blocks with a note only when Shopify flags a line. Disabled button while blocked |
| `components/cart/CartLineItem.js` | Changed | Unavailable line: dimmed image, title (no link), "No longer available", Remove only |
| `scripts/instock/cart-line-check.mjs` | New | Read only. Prints the raw Storefront answer for each line of a cart (cart id from the `cj_cart_id` cookie, URL-encoded or decoded, `?key=` kept) |
| `tailwind.config.js` | Changed | New color token `alert` (`#B42318`, 6.6:1 on white). The guide has no red or amber; blue and green read as CTA and success |
| `app/globals.css` | Changed | `.h1-as-h2`: an h1 styled at the h2 size, no uppercase (sold page) |
| Cart drawer polish (after Jordan's browser test) | Changed | Sold line: alert border and tint, "No longer available" badge with an icon, dimmed grayscale image, struck-through price ("Was" for screen readers), a bordered Remove button. Top notice (`role="alert"`, singular and plural). Subtotal hidden while a sold line is in the cart (Shopify's subtotal can still count it). Note by the disabled Checkout, linked with `aria-describedby` |
| Sold page polish | Changed | Inside `PageContainer` (clears the fixed nav) with `section-y-padding`; h1 at h2 size; balanced paragraph; buttons full width and stacked on mobile, side by side from `sm` |
| `scripts/instock/contact-sheet.mjs` | Changed | Comments only: it keeps the pre-L1B order on purpose (Chris's numbers) |
| `docs/build/guide-chris.md`, `how-to-notes.md`, `plan.md` | Changed | When a rod sells, newest first, Live/Hidden wording; L1B notes; tracker |

## Checks run (Dec 22)

**Storefront API, real data (scratch probe, read only)**
- `products(sortKey: CREATED_AT)` without `reverse` and `collection.products(sortKey: CREATED)` without `reverse` both return **oldest first**. With `reverse: true` both return newest first (Carbon Crush: `16:22:01Z`, `16:22:00Z`, `16:21:59Z`...).
- Both availability filters are accepted (no errors) and return the same 28 / 57 rods today, because nothing is at 0. That they actually drop a sold rod is checklist step 3.
- `in-stock-rods` collection: 57 rods. The old `first: 50` was cutting off 7 on the All Rods grid. The built page now carries all 57.

**Cart refresh, forced failure and hang** (node, against the real `lib/cart/cartHelpers.js`; the on-screen cart's URL is OLD, the fresh one FRESH)
```
PASS  forced failure (rejected call / network drop) ok=false -> https://shop/OLD  (0 ms)
PASS  Shopify error result { error }             ok=false -> https://shop/OLD  (0 ms)
PASS  forced hang (never answers)                ok=false -> https://shop/OLD  (5009 ms)
PASS  slow answer (6 s, sold line) ignored       ok=false -> https://shop/OLD  (5015 ms)
PASS  answer, all available (build line ok)      ok=true  -> https://shop/FRESH  (0 ms)
PASS  answer, rod sold                           ok=true  -> stay in drawer  (0 ms)
PASS  answer, line without merchandise           ok=true  -> stay in drawer  (1 ms)
PASS  answer, cart expired (null)                ok=true  -> stay in drawer  (0 ms)
```

**Production build (`npm run build`, `next start -p 3100`), curl**
```
404  /shop/rods/made-up-rod-handle-xyz
200  /shop/rods/ice-reaper
200  /shop/rods/walleye-spinning
200  /shop/rods/panfish-carbon
200  /shop/rods/32-metallic-blue-carbon-crush-black-thread-custom-cork-eva-mix-split-grip
200  /shop/rods
200  /

made-up handle headers:
HTTP/1.1 404 Not Found
Cache-Control: private, no-cache, no-store, max-age=0, must-revalidate
robots meta in the HTML: <meta name="robots" content="noindex"/>   (exactly one)
robots meta on an available rod page: none (indexable)
```
- No `loading.js`, `error.js` or Suspense above the page anywhere in `app/`, and the status above is a real 404 from the production server.
- Empty states: Ice Reaper (builder Coming soon) page has the empty copy and only `/shop/custom` links, no `/shop/custom/ice-reaper`. Walleye Spinning (builder live) links to `/shop/custom/walleye-spinning`.
- Carbon Crush page, first three cards: `32-metallic-blue...black-thread...`, `28-metallic-blue...gray-thread...`, `32-black...gray-thread...`, the same as the API's newest first.
- **Shopify error path:** a second server with a bogus Storefront token, a real for-sale Hole Hog rod: `HTTP/1.1 500 Internal Server Error` (log: `Shopify API responded 403`). The same rod on the healthy server: 200. Not the sold page.

## Admin changes outside the code
- None. Nothing written to Shopify or Sanity. The checklist below has Jordan set one rod to 0 and back to 1 by hand.

## Browser test results (Jordan, Dec 22)
- Checklist passed: the sold line is flagged in the cart and the sold page works.
- **Real shape of a sold cart line** (`cart-line-check.mjs`): with the rod at 0, Shopify keeps the line in the cart with full merchandise and product data, `availableForSale: false` and `quantityAvailable: 0`. After also archiving the product, the response was identical: the line did not drop out and `merchandise` was not null. So the line is flagged through `availableForSale: false`. The no-merchandise handling in `isLineUnavailable` stays as a fallback.
- **Subtotal:** stays hidden while an unavailable line is in the cart. The script doesn't print cost, so whether Shopify's subtotal counts a sold line is unknown, and it doesn't need answering.
- The drawer styling (alert line, badge, top notice with singular and plural, note by Checkout) is approved.

## Decisions made this phase
- Newest first and the 250 limit apply to rods only, through `ROD_LIST_OPTIONS`. Reels and apparel unchanged (Jordan, Dec 22).
- Empty-state build button respects `builderStatus` (Jordan, Dec 22).
- Featured product falls back to the newest available rod instead of disappearing. If no rod is available, the section is left out (Collections below it still renders).
- Cart refetches on open and before checkout (Jordan, Dec 22), with a 5 second timeout (`CART_REFRESH_TIMEOUT_MS`). Checkout is blocked only when Shopify answers and flags a line. An error, a network drop or the timeout goes on to the checkout URL already on screen: Shopify checkout is the final stock check. A failed refresh on drawer open leaves the cart on screen as it is (Jordan, Dec 22).

## Deviations from the plan
- `WaterTypeBadge.js` deleted, not trimmed (unused). Jordan OK'd.
- `shopifyFetch` non-OK status check, the 250 limit and the featured product fallback were not in the plan.
- The sold page's `<title>` is the site default ("C & J Custom Rods"), not "Rod not available": on a 404 Next keeps the root title.

## Browser checklist (Jordan, passed Dec 22)
Run against a production build (`npm run build`, then `npm start`, http://localhost:3000) or the Vercel preview after pushing. Not `npm run dev`. Test rod: **Hole Hog #3** `28-black-hole-hog-brown-threads-custom-cork-straight-grip`. Timing: after a change in Shopify, wait about 90 seconds, then refresh twice (the first refresh triggers the rebuild, the second shows it). The cart has no cache and changes right away.

1. **Before touching Shopify.**
   - In-Stock Rods: every series card links. Ice Reaper and Walleye Spinning say "None available right now", no price. No Coming soon or Out of stock anywhere.
   - Grids are newest first. All Rods shows every rod (57 until the deletions).
   - `/shop/rods/ice-reaper`: "None available right now, check back soon." The button says "Build a custom rod" and goes to `/shop/custom`.
   - `/shop/rods/walleye-spinning`: the button says "Build a custom Walleye Spinning" and opens that builder.
   - `/shop/rods/anything-made-up`: the sold page.
2. **Fill a cart.** Add Hole Hog #3, one other in-stock rod, a custom build, a reel and a shirt. Leave the tab open. Copy the `cj_cart_id` cookie (DevTools > Application > Cookies).
3. **Now set Hole Hog #3 to 0 in Shopify** (Products > the rod > Inventory > 0, save). Right away, without refreshing the page:
   - Open the cart drawer. Hole Hog #3 shows "No longer available" with only Remove. The note shows and Checkout is disabled. The other lines are normal.
   - Run `node --env-file=.env.local scripts/instock/cart-line-check.mjs "<cookie value>"` and paste me the output. That's the real shape of a sold line.
   - Optional, `npm run dev` only: set `FORCE_CART_REFRESH` in `components/cart/CartProvider.js` to `'hang'`, press Checkout with only available items: "Checking your cart..." for about 5 seconds, then Shopify checkout. `'fail'`: straight to checkout. Set it back to `null` (don't commit it).
4. **Sold while the drawer was open.** Optional, needs a second rod. Open the drawer with a rod that's still for sale, set that rod to 0 in Shopify, then press Checkout. It should say "Checking your cart...", then show the line as unavailable and stay put. Set that rod back to 1 after.
5. **Remove the sold line.** Checkout turns on immediately. Press it: Shopify checkout opens with the other rod, the build (both lines), the reel and the shirt. Don't pay; back out.
6. **After about 90 seconds and two refreshes:**
   - Hole Hog #3 is gone from the Hole Hog grid and from All Rods.
   - Its URL shows the sold page. In DevTools > Network it's a 404.
   - If it was the last Hole Hog rod (after the deletions), the Hole Hog card says "None available right now" and its page shows the empty state.
   - Home page: if Hole Hog #3 was the featured pick, the newest available rod shows instead.
7. **Set Hole Hog #3 back to 1.** After about 90 seconds and two refreshes: its page loads normally, it's back at its spot in the grids, and it can be added to the cart again.

## How to verify (code)
1. `npm run lint`: only the existing `ApparelProductDetail.js` warning.
2. `npm run build` passes.
3. With `npm start`: `curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/shop/rods/made-up` prints `404`.

## Known issues / loose ends
- **Every dynamic-route 404 renders on the client.** The sold page (and unknown reels, apparel and builder slugs, which already did this) come back as `404` with `<html id="__next_error__">`: the visible content is filled in by JavaScript from the page payload, not in the server HTML. Status and `noindex` are right, and a browser shows the page. Calling `notFound()` from `generateMetadata` too made no difference (tried, reverted). Plain unknown URLs render on the server. Carry to L3A (404 work).
- **Timing:** a sold rod can still show for about 70 seconds (60 second Shopify data cache plus the 10 second page revalidate). Buying it in that window fails in the cart (flagged) or at Shopify checkout. L2's webhook closes it.
- No timeout on server-side Shopify calls: a hung request ends in a function timeout (5xx), never the sold page. Moved to L3B.7, with a branded `app/error.js` in L3B.6.
- The sitemap build still prints `latzwebdesign.com` URLs (L3A).
- Lint warning in `ApparelProductDetail.js`, carried to L3B.1.

## New open questions
- For Chris: none.
- For Alyssa: none. The empty state, sold page and "No longer available" line are unstyled beyond existing tokens.

## Start of next phase
- Prerequisites: the checklist above passes, `phase-l1b-stock-states` merged.
- First file: L2.1 in `docs/build/plan.md`.
- Files the next session should read in the repo: `docs/build/plan.md` (L2), this handoff (timing and cart line shape).

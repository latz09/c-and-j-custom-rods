# Phase L2 Handoff: Auto-remove on sale

**Date:** 2026-12-22
**Status:** Complete. Live setup and tests passed on `c-and-j.latzwebdesign.com` (Jordan, Dec 22)
**Next phase:** L3A, Launch prep: SEO and redirects

## Repo state at end of phase
- Frontend `latz09/c-and-j-custom-rods`: branch `phase-l2-auto-remove` (from `master` at `9f7c399f`). Commits: `4ab7f687` (old URL list for L3A), `02d7e06c` (cache tag, webhook route, test script), then the docs commit at the branch tip. Merged to `master`: yes (`master` at `270cedfa`). Live results recorded on `phase-l2-live-results` (docs only)
- CMS `latz09/c-and-j-custom-rods-cms`: untouched
- Pushed: `phase-l2-auto-remove` yes; `phase-l2-live-results` no

## What got built
| File | New / Changed | What it does |
|---|---|---|
| `utils/shopify/shopifyFetch.js` | Changed | `tags` option, default `[SHOPIFY_CATALOG_TAG]` (`'shopify-catalog'`) on every cached read. Covers the three catalog helpers and the builder's cached base prices without editing them. `no-store` calls (cart, builder add-to-cart) unchanged |
| `app/api/shopify-webhook/route.js` | New | Node runtime, `force-dynamic`. Raw body via `req.text()`, HMAC-SHA256 base64 with `SHOPIFY_WEBHOOK_SECRET`, `timingSafeEqual` after a length check. Bad or missing signature 401, missing secret 500, nothing refreshed in either case. Any valid event: `revalidateTag('shopify-catalog')` + `revalidatePath('/', 'layout')`, one log line with the topic, 200 |
| `scripts/webhook-test.mjs` | New | One signed request (expect 200), then wrong secret, changed body, no signature (expect 401 each). Base URL argument, optional `VERCEL_PROTECTION_BYPASS` sent as `x-vercel-protection-bypass`. Never prints the secret. Flags a redirect with its target |
| `docs/build/launch/old-urls.txt` | Committed | Jordan's old candjcustomrods.com URL list (38 lines), its own commit, needed on `master` before L3A |
| `docs/build/guide-jordan.md` | Changed | New section 9: setup order, the four webhooks, Flow recipe, live tests, canceled or refunded orders, cutover. Four "what breaks" rows. Known issues is now section 10 |
| `docs/build/guide-chris.md` | Changed | Sold rods leave within seconds and Flow archives them. Putting a rod back after a cancel or refund is by hand (Active, 1, Headless) |
| `docs/build/architecture.md` | Changed | Webhook route, cache tag, env var |
| `docs/build/how-to-notes.md`, `plan.md` | Changed | L2 notes; tracker, L2 as built, L5.1 cutover and post-transfer checks |

## Checks run (Dec 22)
- Next installed: **15.5.23**. Single-argument `revalidateTag` is current in 15 (the "max" profile change is Next 16).
- `npm run lint`: only the existing `ApparelProductDetail.js` warning. `npm run build`: passes, `/api/shopify-webhook` dynamic.
- Script against `npm start` (port 3100) with the real secret from `.env.local`:
```
PASS  200 (expect 200)  signed with the secret
PASS  401 (expect 401)  signed with a wrong secret
PASS  401 (expect 401)  body changed after signing
PASS  401 (expect 401)  no signature header
```
- **Cache proof** (temporary route, deleted, never committed: a fetch cached 1 hour with the `shopify-catalog` tag, so only a refresh can change it):
```
12:05:27 before:  18:05:27.816Z
12:05:30 +3s:     18:05:27.816Z  same (cached)
12:05:30 webhook: 200
12:05:30 after:   18:05:30.860Z  CHANGED (refresh cleared it)
12:05:35 +5s:     18:05:30.860Z  same (cached again)
12:05:35 bad webhook: 401
12:05:35 after bad: 18:05:30.860Z  same (bad signature cleared nothing)
```
- **Page cache:** `/shop/rods` `x-nextjs-cache` HIT, HIT, webhook, **MISS** (fresh render, not stale), HIT. `/`, `/shop/rods`, `/shop/rods/hole-hog`, `/shop/reels`, `/shop/apparel`, `/shop/custom` all 200 after.
- Shopify data (read-only Storefront probe): helpers tagged `builder`, no type, no collection, IDs `gid://shopify/Product/15494679330868` (Custom Rod Build) and `15494708985908` (Build Options). 5 reels and 3 apparel: no tags, no type, in `reels` / `apparel`. 55 rods typed Ice Rod / Open Water Rod, 2 untyped (Jordan fixing in Shopify). Every rod tagged `ice` or `open-water`. Test rod `gid://shopify/Product/15573706539060`, quantity 1.

## Admin changes outside the code
- `SHOPIFY_WEBHOOK_SECRET` in `.env.local` and Vercel: done (Jordan).
- Flow installed on the transfer store: done (Jordan).
- `scripts/webhook-test.mjs` against `https://c-and-j.latzwebdesign.com` after the production deploy: 4 of 4 PASS (200 signed; 401 wrong secret, changed body, no signature). Done.
- Four Shopify webhooks (Inventory level update, Product update, Product creation, Product deletion), JSON, `https://c-and-j.latzwebdesign.com/api/shopify-webhook`, **API version 2026-10**. Test notifications from all four accepted. Done (Jordan).
- Flow "Archive sold in-stock rods" built and on, all 7 conditions as in the recipe. Done (Jordan).
- At cutover (L5): repoint the four webhooks before `c-and-j.latzwebdesign.com` is redirected or removed; after the transfer, recheck Flow, webhooks and secret. To do (Jordan).

## Decisions made this phase
- Topic ignored: any valid signed event refreshes everything (Jordan: refresh too much over missing a sold rod).
- Whole site refresh (`revalidatePath('/', 'layout')`) instead of `/shop/rods` and `/` only, so reels, apparel and builder prices refresh too.
- **No second refresh** (Jordan, Dec 22). See below.
- Webhooks go to `https://c-and-j.latzwebdesign.com` (Production, Standard Protection, no bypass needed), not a branch preview (Jordan).
- Flow: "Product variant out of stock" trigger and "Update product status" action, plus a `totalInventory <= 0` condition so location count doesn't matter (store has one location) (Jordan).
- Test rod is the 32" Neon Orange Carbon Crush, Olive Drab Green Thread, not Hole Hog #3 (Chris is keeping it).

## Deviations from the plan
- Tags set by default in `shopifyFetch`, not per helper.
- Flow trigger, action name and conditions differ from the original L2.4 text (no "Archive product" action exists; product type unusable). Plan updated.
- Flow work moves from L5 to now; L5 only rechecks it after the transfer. Plan updated.
- **Second refresh dropped.** Built as a 10 second `after()` pass and tested: it logged but did not clear the cache. Cause: `revalidate()` adds a tag to the request's pending list only if it isn't already there, and `after()` flushes only tags that are new since the request (`next/dist/server/revalidation-utils.js`, `diffRevalidationState`). Pass 1 already used the tag, so pass 2 is a no-op. One refresh per event; the 60 second revalidate is the safety net.

## Fallback if live restocks lag (option 1, not built)
If restock test step 3 is consistently near 60 to 70 seconds while the sold step is fast, Shopify's search index is lagging the inventory change. Fix: in the route, after the refresh, use `after()` to wait about 10 seconds and then POST to its own URL with the same raw body, a fresh HMAC and a `x-cj-second-pass: 1` header. That request runs one refresh and schedules nothing. It is a new request, so its tags are new and get flushed. Needs `export const maxDuration = 30`. Prove it with the same 1 hour cache test (the value must change at about +10 seconds). Cost: one extra request per event. A protected preview needs the bypass for the self-call; production does not.

## Live test results (Jordan, Dec 22, on `c-and-j.latzwebdesign.com`)
Test rod: 32" Neon Orange Carbon Crush, Olive Drab Green Thread.
| Test | Result |
|---|---|
| Sold rod (quantity 1 to 0) | Left the site quickly, showed the sold page, Flow archived it. Pass |
| Restock (Active, 1, Headless) | Came back quickly. Exact seconds not recorded. **No fallback needed**: the single refresh is enough |
| Reel at 0 | Not archived. Pass |
| Shirt, every size at 0 | Not archived. Pass |
| Builder helpers | Still Active; a custom build reaches checkout. Pass |
| Test rod end state | Back to Active, quantity 1, Headless |

## How to verify
1. `npm run lint`, `npm run build`.
2. `npm start`, then `node --env-file=.env.local scripts/webhook-test.mjs`: four PASS lines, one `cleared shopify-catalog` log line.
3. Live: `guide-jordan.md` section 9.

## Known issues / loose ends
- Flow field paths: Jordan confirmed all 7 conditions match the recipe in the editor.
- Restock lag: not timed, but the restock came back quickly in the live test, so the fallback above stays unbuilt.
- Carried from L1B: dynamic-route 404s render on the client (L3A); no timeout on server-side Shopify calls (L3B.7); sitemap prints `latzwebdesign.com` (L3A); `ApparelProductDetail.js` lint warning (L3B.1).

## New open questions
- For Chris: none.
- For Alyssa: none.

## Start of next phase
- Prerequisites: `phase-l2-live-results` merged (docs only). `docs/build/launch/old-urls.txt` is already on `master`.
- First file: L3A in `docs/build/plan.md`.
- Files the next session should read in the repo: `docs/build/plan.md` (L3A), this handoff, `docs/build/launch/old-urls.txt`.

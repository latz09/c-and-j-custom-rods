# Phase 8C-B1 Handoff: Preview push, stock flag + builder defaults

**Date:** 2026-12-18
**Status:** Items 1 and 2 built. Item 3 (hero) **not done**: `public/images/hero-chris.jpg` is not in the repo.
**Next:** 8C-B2 (hero once the file lands, mobile pass, remaining copy), then 8B-3
**Checks:** `npm run lint` passes (the one old `ApparelProductDetail.js` warning). `npm run build` fails in `next/font` while fetching Google Fonts (`loader.js:122`, a network error in my shell), before reaching any file I changed. Not verified by build, Jordan's `npm run dev` or the Vercel preview will confirm. `node --check` passes on the CMS script.

## Repo state
- Frontend: branch `phase-08c-preview-push-b` from `master` at `6637929`.
- CMS: branch `phase-08c-preview-push-b` from `main` at `20c6468`.
- Final commit hashes: see git log on each branch (not pushed).

## 1. HIDE_EMPTY_STOCK_MESSAGING removed
`components/sections/in-stock-rods/RodsBySeriesSection.js`. The flag is gone. A card is "Coming soon" with **no link** when the CMS says coming soon **or** the series has zero Shopify products, and the price line only shows on non-coming-soon cards. So no card can link to an empty series page, even if stock sells out of a whole series later (a series with products that are all sold out still links and shows "Out of stock").
Live Sanity at the time of the check: Walleye Spinning and Ice Reaper are `comingSoon`, Bass Casting, Musky Casting and Musky Spinning are `hidden`, the other six are live with stock. Other links to series pages: none (the series card is the only one; the in-stock hero buttons are page anchors).
**Jordan still to check:** 55 of 55 rods visible. Run `node --env-file=.env.local scripts/check-shopify-rods.mjs --manifest <path>/manifest.json` (the manifest lists 57, so expect 2 missing if only 55 were imported) and look at `/shop/rods` in the browser.

## 2. Builder defaults
| Q | Decision | Where | State |
|---|---|---|---|
| 1 | Flat ice length pricing | Code | Nothing to do. `pricing.js` has no length upcharge, `iceLengths` (20" to 36") are just choices |
| 2 | Ice Reaper builder stays coming soon | Sanity `rodSeries.builderStatus` | Already `comingSoon`, verified live. Needs a Shopify `ice-reaper` variant on Custom Rod Build only when it goes live |
| 4 | Keep blank lists | Sanity `builderBlankColors` | No change |
| 5 | Keep grip names | Sanity `grip` | No change |
| 6 | Hex swatches Seafoam and Titanium Chrome | Sanity `blankColor` | Kept the existing guesses: Seafoam `#7FD1B9`, Titanium Chrome `#8D9094`. No change |
| 7 | Bass Casting, Musky Casting, Musky Spinning hidden | Sanity | Already `hidden`, verified |
| 8 | Sticker max 20, no font choice | Sanity `pricingRules.stickerMaxCharacters` (code default was already 20) | **Needs the script** |
| 9 | No notes field | Nothing built | None |
| 10 | Lead time note | Sanity `builderCopy.leadTimeNote` | **Needs the script.** Live value was "Each custom rod is handcrafted. Please allow 4 to 5 weeks for completion prior to shipping." It becomes "Most custom builds ship in 2 to 3 weeks." |
| 11 | Returns text | Sanity `builderCopy.returnsNote` (**new field**) | **Needs the script**, plus the frontend change below |

Nothing in this list is Shopify. Shopify only comes in for Ice Reaper's variant later and the Hole Hog and Hog Whip $119.99 base prices Jordan already set.

**Code added for Q11:** new `returnsNote` text field in `cms/schemaTypes/customBuilderPage.js`, fetched in `FETCH_BUILDER_SERIES_QUERY.js`, shown under the lead time note in `BuilderShell.js`. The stickerMaxCharacters field description no longer says "waiting on Chris".

### Jordan's steps (CMS repo, needs `SANITY_WRITE_TOKEN`)
```
cd /c/LatzWebDesign/CODE/Client-Code/Active/2026/C-and-J-Custom-Rods/cms
git checkout phase-08c-preview-push-b
node scripts/migrate-builder-data.mjs builder-defaults --dry-run
node scripts/migrate-builder-data.mjs builder-defaults
```
The dry run prints the current values and the three it will set. The write works without `sanity deploy`, but the Returns Note field only shows in Studio after `sanity deploy`.
**Studio instead of the script:** Shop, Custom Rod Builder, tab "③ Builder Copy", Lead Time Note: replace the text. Returns Note: paste the text (after deploy). Tab "④ Pricing Rules", Sticker Max Characters: 20. Publish.

## 3. Hero: blocked
`public/images/hero-chris.jpg` does not exist (checked `public/`, the repo, Downloads, Desktop and the c-and-j INFO folder). Nothing was changed. Please drop the file in or tell me where it is.

What I found for when it lands:
- The home hero (`components/sections/home-page/Hero.js`) is **Sanity driven**: `backgroundImage` through `SanityImage` preset `heroBackground` (2560 wide, webp, quality 80, `fit: 'max'`). The box is `h-[126svh]` on mobile and `lg:h-[113vh]`, so it is tall and cropped with object-cover. A 1290x490 landscape photo (2.6:1) would be stretched to roughly 3.4x its height in that box: it will look soft and heavily cropped, whatever we do. Which page the photo is for is unconfirmed (home, or another hero). **Question for Jordan.**
- Sharpness plan once the file exists: upload the original untouched to Sanity (no recompression, no resizing), raise the `heroBackground` quality from 80 to 90, and keep `fit: 'max'` so Sanity never upscales (the browser upscales, which is smoother than a baked upscale). If it is a banner hero, use a short landscape box that matches 2.6:1 so it is not cropped, and cap its width so a 1290px source is not stretched past about 1.5x on wide screens.
- **When a higher-res original arrives:** swap the image in Studio only. No code change. If the box was capped for the small file, remove the cap and the quality bump is already in place.

## Confirm with Chris
1. We set ice rod lengths to a flat price (no upcharge for longer rods). Correct?
2. We set the Ice Reaper builder to Coming soon. Correct?
3. We set the blank color choices per series as they are now. Correct?
4. We set the grip names as they are now (Cork Split 1, 2, 3 style). Correct, or does he have real names?
5. We set Seafoam and Titanium Chrome swatches to a close guess in color until he sends photos. Correct?
6. We set Bass Casting, Musky Casting and Musky Spinning to hidden. Correct?
7. We set the sticker to a 20 character limit with no font choice. Correct?
8. We set no notes field on custom builds. Correct?
9. We set the build lead time to "Most custom builds ship in 2 to 3 weeks." The site said 4 to 5 weeks before. Correct?
10. We set the returns text to "Custom builds are made to order and are final sale. Contact us with any issues." Correct?
11. We set Walleye Spinning to Coming soon on the in-stock page. Correct?

## Known issues
- `npm run build` not verified (Google Fonts fetch error in this shell).
- The 57 vs 55 count: the manifest has 57, Jordan imported 55. Not looked at here.
- Phone, location and hours (question 13) still owed.

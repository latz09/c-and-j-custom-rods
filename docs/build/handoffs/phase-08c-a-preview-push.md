# Phase 8C-A Handoff: Preview push, change log + catalog

**Date:** 2026-12-18
**Status:** Built, not finished. Code, scripts and the import file are done. Every Shopify and Sanity step below is Jordan's and has not been run. `HIDE_EMPTY_STOCK_MESSAGING` is still on (see "After the import").
**Next phase:** 8C-B (builder defaults, hero, copy, mobile), then 8B-3 (launch)
**Checks:** `npm run lint` passes (one old warning in `ApparelProductDetail.js`). `npm run build` was not run: it calls Shopify and Sanity. The two new scripts pass `node --check`. The import builder ran against the local export with 0 parse problems.

## Repo state
- Frontend `latz09/c-and-j-custom-rods`: branch `phase-08c-preview-push-a` from `master` at `dba2a53`. Commit hash: see `git log` (committed at the end of the session). Not pushed.
- CMS `latz09/c-and-j-custom-rods-cms`: branch `phase-08c-preview-push-a` from `main`, commit `20c6468` (`rename-series` command). Not pushed.

## What got built
| File | New / Changed | What it does |
|---|---|---|
| `components/sections/in-stock-rods/RodsBySeriesSection.js` | Changed | Removed the hardcoded `Starting at $229.99` fallback. A series card with no Shopify products now shows no price line |
| `scripts/build-instock-import.mjs` | New | Builds the Shopify CSV from the 57 old listings. Draft only, unpublished. Never touches Shopify |
| `scripts/check-shopify-rods.mjs` | New | Read-only Storefront audit (before) and verify (after the import). Jordan runs it |
| `.gitignore` | Changed | Ignores `scripts/output/` |
| `../cms/scripts/migrate-builder-data.mjs` | Changed | New `rename-series` command (Panfish Carbon to Carbon Crush, name only) |
| `plan.md`, `open-items.md` | Changed | Part 1 refresh: stale text fixed, tracker rows 8C-A and 8C-B, Dec 7 change log as item 6 |
| `cj-export/instock-import/` (outside both repos) | Generated | `shopify-rods-import.csv`, `import-report.md`, `manifest.json` |

## Part 2: where each of Chris's changes lives

| # | Change | Where it lives | Done in code | Jordan's step |
|---|---|---|---|---|
| 1 | Eyece Commander "$229" to starting at $129.99 | Card price = lowest in-stock variant price in Shopify (`startingPrice()` in `RodsBySeriesSection.js`). The `$229` was most likely the hardcoded fallback, which showed on every series with no Shopify products | Fallback removed | Import supplies the real prices (Eyece listings are $129.99). If existing Shopify test products are priced $229, edit them (steps below). The audit shows which |
| 2 | Panfish Carbon to Carbon Crush, starting at $124.99 | Sanity `rodSeries.name` (slug stays `panfish-carbon`: it is the Shopify tag and the Custom Rod Build SKU, locked in `guide-jordan.md`). Also any Shopify product titles that say "Panfish Carbon" | None needed, no hardcoded name in the code | Run `rename-series` (below). Rename existing Shopify products (below). The import already uses "Carbon Crush" in titles, handles and descriptions |
| 3 | Hog Whip to starting at $119.99 | Shopify variant price, same as 1 | Same | Same. Import listings are $119.99 |
| 4 | Ice Reaper: new in-stock series, $119.99 | Sanity doc `ice-reaper` already exists. Its `inStockStatus` is **hidden** right now, so the in-stock page does not show it | None needed | Set to `comingSoon` (below). The card shows "Coming soon", no link, no price |

The existing `in-stock-status` command in the CMS script already maps `ice-reaper` to `comingSoon`, but the live dataset still says `hidden`, so it was never run (or was run before the mapping was added).

### Custom Rod Build base price next to the in-stock prices

Base prices are from the Nov 20 check (`guide-jordan.md`). They were not re-read from live Shopify. Run the audit to confirm.

| Series | Custom Rod Build base (Nov 20) | Chris Dec 7 starting price | Old-listing price in the import | Mismatch |
|---|---|---|---|---|
| Hole Hog | $119.00 | none given | $119.99 (14) | $0.99 |
| Hog Whip | $119.00 | $119.99 | $119.99 (2) | $0.99 |
| Eyece Commander | $129.99 | $129.99 | $129.99 (2) | none |
| Carbon Crush | $124.99 | $124.99 | $124.99 (28) | none |
| Ice Reaper | no variant yet | $119.99 | no listings | builder is coming soon, so nothing breaks. Add a `ice-reaper` variant when it goes live |
| Bass Spinning | $229.99 | none given | $234.99 (7), $239.99 (1) | $5.00 to $10.00 |
| Panfish Spinning | $219.99 | none given | $229.99 (3) | $10.00 |
| Walleye Spinning | $234.99 | none given | no listings | n/a |

The builder card says "Starting at" the base price and the in-stock card says "Starting at" the lowest stock price, so Hole Hog and Hog Whip will read $119 on one and $119.99 on the other. Chris's Dec 7 numbers for Hog Whip say $119.99, which suggests the base should be $119.99 too. This was not changed: base prices are Chris's call (open question 3).

## Part 3: the catalog load

### Method: Shopify product CSV (recommended), not an Admin API script
- No new token or app. The Admin API route needs a custom app with write scopes, which is a bigger permission to hand out for a one-time load.
- Shopify's import screen shows a preview and does not touch anything until you confirm. Every product is a **draft** and `Published` is FALSE.
- Photos come from the old Sanity CDN (`cdn.sanity.io/images/xov8qqkx/...`, public, checked with one HEAD request: 200). Shopify downloads and keeps its own copy. **Do the import before the old Sanity project is ever deleted.**
- One real gap: a CSV cannot publish to a specific sales channel. After the import, products must be made available on **Cj Custom Rods Headless** in the admin (step 8). The verify run (`--manifest`) lists every product the Storefront API cannot see, so a miss is caught.

### What was matched, and what was guessed
Matched from code (what the site reads in `getProductByHandle.js`, `RodCard.js`, `RodProductDetail.js`):
- Tags: water type (`ice` or `open-water`) plus the series slug. No other tags.
- One variant, option `Title` = `Default Title`.
- Metafields in namespace `custom`: `rod_length`, `power`, `action`, `line_weight`, `lure_weight`, `short_description`, `grip_description`, `thread_color`, `blank`. (`accent_thread_color` exists on the site, the old listings carry no accent info, so it is left out.)

**Guessed, because I cannot see the live products** (all constants at the top of `build-instock-import.mjs`): vendor `C&J Custom Rods`, product types `Ice Rod` / `Open Water Rod`, SKU style `IS-HH-01`, metafield value formats (`28"`, `Black`, `Cork Split Grip`), inventory policy `deny`, tax and shipping on, weight blank. The audit prints one existing product in full so these can be compared. Run it **before** the import.

Metafield values are parsed out of the old titles. Open water line and lure weights are pulled from the descriptions when written as "2-6 lb" and "1/32-3/16 oz". `short_description` is the first paragraph of the description, and the body is the full description, so the first paragraph shows twice on the page. Change this in the script if the existing products do it differently.

### Mapping: every listing maps
57 listings, 0 unmapped, 178 photos. Counts: Carbon Crush 28 (was Panfish Carbon), Hole Hog 14, Bass Spinning 8, Panfish Spinning 3, Eyece Commander 2, Hog Whip 2, Walleye Spinning 0, Ice Reaper 0. Bass Casting, Musky Casting and Musky Spinning have no listings (they are hidden series). 46 ice, 11 open water, matches the export.
- Old handles were not reused. Several were pasted from description sentences (one bass rod's handle was `features-a-custom-cork-handle-...`). Handles now come from the cleaned title, all 57 unique, longest 106 characters.
- "Panfish Carbon" is replaced with "Carbon Crush" in titles, handles and descriptions. Nothing else in the text was edited.
- Old `available` was true for all 57 and every stock count is 1 or more. Quantities are carried over.

### Price conflicts
- Against Chris's Dec 7 starting prices: **none**. Eyece $129.99, Carbon Crush $124.99 and Hog Whip $119.99 equal the lowest old listing price in each series.
- Against the builder base prices: see the table above.
- Ice Reaper has no listings, so $119.99 has nothing to attach to yet.

## Steps for Jordan, in order

All commands from Git Bash.

**1. Sanity: rename and Ice Reaper (CMS repo, needs `SANITY_WRITE_TOKEN` in `../cms/.env.local`)**
```
cd /c/LatzWebDesign/CODE/Client-Code/Active/2026/C-and-J-Custom-Rods/cms
git checkout phase-08c-preview-push-a
node scripts/migrate-builder-data.mjs rename-series --dry-run
node scripts/migrate-builder-data.mjs in-stock-status --dry-run
```
The first should show `panfish-carbon : Panfish Carbon -> Carbon Crush`. The second should change only `ice-reaper` to `comingSoon` (the rest read `(unchanged)`). If both look right, run each again without `--dry-run`.
Studio instead of the script: **Rod Series, Panfish Carbon**: change Series Name to `Carbon Crush`, leave Series Tag as `panfish-carbon`, publish. **Rod Series, Ice Reaper**: set In-Stock Rods Status to Coming soon, publish.

**2. Audit what is in Shopify now (frontend repo, read-only)**
```
cd /c/LatzWebDesign/CODE/Client-Code/Active/2026/C-and-J-Custom-Rods/code
node --env-file=.env.local scripts/check-shopify-rods.mjs
```
Read the series table and the full example product. Check it against the guesses above. If a convention differs (vendor, type, metafield format), edit the constants at the top of `scripts/build-instock-import.mjs`. Paste the output into the next session if it needs fixing. It also writes `scripts/output/shopify-rods-audit.json`.

**3. Fix the prices and names on products that already exist (only if the audit lists any)**
- Prices: Shopify admin, **Products**, filter by tag (`eyece-commander`, `hog-whip`, `panfish-carbon`), select them, **Edit products** (bulk editor), change the **Price** column to the series' starting price, **Save**. Any product that is a placeholder and not a real rod: delete or archive it instead.
- Names: in the same bulk editor, change **Title** for any that says "Panfish Carbon" to "Carbon Crush". The handle does not need to change. Leave the tag `panfish-carbon`.

**4. Regenerate the import so handles cannot collide with existing products**
```
node scripts/build-instock-import.mjs --existing scripts/output/shopify-rods-audit.json
```
Open `cj-export/instock-import/import-report.md`: check the "Problems" and "Renamed handles" sections are empty or expected.

**5. Spot-check the CSV.** Open `shopify-rods-import.csv` in a text editor (not Excel, it can mangle the quotes in `28"`). Check a few rows. Photos are extra rows with only the handle and an image URL.

**6. Import.** Shopify admin, **Products**, **Import**, choose the CSV. **Leave "Overwrite any current products that have the same handle" unchecked.** Upload and wait for the email. Expect 57 products, all Draft. Open 3 or 4 (one ice, one open water, one Carbon Crush): photos, tags, the Rod Length and other metafields, price, quantity.

**7. If the metafields come in empty:** the metafield definitions in the CSV header must match the store's definitions (namespace `custom`). Fix the header label or type in the script and re-import only after deleting the drafts. Do not edit 57 products by hand.

**8. Go live in two moves.**
- Set to **Active**: Products, select all 57 (filter by status Draft), **Set as active**.
- Publish to the **Cj Custom Rods Headless** channel. Bulk: select the products, **More actions**, then the option for sales channels or publishing, tick Headless. I did not click through this menu, the exact label may differ. Fallback: open one product, **Sales channels and apps** card, **Manage**. Do not tick other channels unless Chris wants them on the Online Store.

**9. Verify.**
```
node --env-file=.env.local scripts/check-shopify-rods.mjs --manifest /c/LatzWebDesign/INFO/Clients/Active/2026/c-and-j/cj-export/instock-import/manifest.json
```
It lists any product the Storefront API cannot see (not active or not on Headless), wrong prices, wrong tags, missing photo or empty `rod_length`. Then check `/shop/rods` in the browser.

**10. Tell me it worked** (paste the verify output). Then the next step is below.

**11. Builder base prices, if Chris agrees:** Shopify admin, **Products, Custom Rod Build, Variants**, set Hog Whip to $119.99 (and Hole Hog, if he wants it to match the stock listings at $119.99). Add an `ice-reaper` variant (SKU `ice-reaper`) only when the builder goes live for it.

## After the import: `HIDE_EMPTY_STOCK_MESSAGING`
Not removed yet: it is Jordan's confirm first. The result once the import is done:
- **Series with stock:** Carbon Crush, Hole Hog, Bass Spinning, Panfish Spinning, Eyece Commander, Hog Whip.
- **Live series with no stock: Walleye Spinning.** It is `live` in Sanity but has no listing in the old CMS. So the flag cannot simply come off. With the flag off, an empty live series shows a "Coming soon" badge and button on the card (the card has no link only when the CMS says Coming soon, so an empty live series would still link to a page that says "No rods in this series yet"). Options, Chris's call: (a) set Walleye Spinning In-Stock Rods Status to Coming soon in Sanity, then remove the flag; (b) leave the flag on until he sends Walleye rods.
- **Ice Reaper** is coming soon in Sanity, so it is not affected by the flag.

## Decisions made
- `$229.99` fallback removed instead of replaced: no price line is more honest than a made-up one.
- Series slug for Carbon Crush stays `panfish-carbon`. Name only.
- CSV, drafts only, with an explicit Headless publish step and a verify script.
- Handles regenerated from titles.

## Confirm with Chris
Every default or assumption made. Anything marked **(Jordan)** is a technical default he does not need to see.

1. **Eyece, Carbon Crush and Hog Whip prices:** I assumed "starting at" means the lowest in-stock rod in the series, and that the old listing prices are the right ones ($129.99, $124.99, $119.99). Are any existing in-stock rods meant to cost more than the starting price?
2. **Hole Hog:** his list does not mention it. The old listings are $119.99, the builder base is $119. Confirm $119.99 for both?
3. **Hog Whip builder base:** $119 today, his new number is $119.99. Change the base to match?
4. **Bass Spinning ($234.99 / $239.99) and Panfish Spinning ($229.99) listings:** old prices carried over as is. They sit above the builder base ($229.99 and $219.99). Intended?
5. **Walleye Spinning has no old listings.** Mark it coming soon, hide it, or does he have rods to add?
6. **Ice Reaper:** shows "Coming soon" with no price on the in-stock side. Starting price $119.99 is recorded but not shown. Colors still owed. What builder base price does he want when it goes live (open question 2)?
7. **Old listings carried over as is:** all 57 imported with their old stock counts (all in stock). Are all 57 still for sale? The listings were last edited in March 2026 and the export is from Nov 17, so some may have sold since.
8. **"Panfish Carbon" to "Carbon Crush" inside descriptions:** I replaced the name in every old description too. Check the wording reads right.
9. **Titles:** old long titles kept (for example `28" Metallic Blue Carbon Crush, Neon Pink Thread, Custom Cork Split Grip`). Does he want shorter product names?
10. **Gunmetal / Glow in the Dark:** blank color text is kept as written in the old titles, not matched to the builder's color names (Metallic Gun Metal, Glow). **(Jordan)**
11. **Description:** the first paragraph is also used as the short description, so it appears twice on the product page. **(Jordan)**
12. **Weights:** blank. Real weights are needed for shipping (8B-3). **(Jordan)**
13. **Photos:** the old listing photos are used as is, up to 6 per rod.
14. **Ice Reaper "in-stock status" before the series has products:** coming soon, no link. Same pattern as the builder card.

## Known issues / loose ends
- The existing live Shopify in-stock products were not inspected (no Shopify calls from me). The `$229` explanation is an inference from the code. The audit confirms or corrects it.
- `rod_length` and the other metafield values for old titles were parsed with rules, 0 failures on the 57 titles, but one bad parse would show on a product page. Spot-check 5 products after the import.
- Old ice listings' `size` field is a plain length (28, 32, 36). The script reads the length from the title, which matches.
- The CMS repo's `phase-08c-preview-push-a` branch and this repo's branch are unpushed and unmerged.
- Everything in the earlier loose-end lists still stands (see `status-2026-12-18.md` section 5).

## Start of next phase (8C-B)
- Prerequisites: Jordan has finished steps 1 to 9, pasted the verify output, and merged both branches.
- Read: `plan.md` 8C, `open-items.md` items 5 and 6, this handoff, `design-notes.md`.
- Inputs still owed from Chris: camera original of the hero (1290x490 is too small), Ice Reaper colors, extra reels, the fuller change list.
- Kickoff message: `Starting Phase 8C-B. Follow CLAUDE.md.`

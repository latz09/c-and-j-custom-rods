# Phase L1A Handoff: Housekeeping and in-stock tools

**Date:** 2026-12-22
**Status:** Complete (in code; Jordan actions below)
**Next phase:** L1B, Stock states (frontend)

## Repo state at end of phase
- Frontend `latz09/c-and-j-custom-rods`: branch `phase-l1a-instock-tools` (from `master` at `fa1b1923`), scripts commit `74d5aab4`, docs commit `45e7639b`, plus the commit that fills in these hashes. Merged to `master`: pending
- CMS `latz09/c-and-j-custom-rods-cms`: branch `phase-l1a-instock-tools` (from `main` at `300583a`), last commit `c26e7c1`. Merged to `main`: pending
- Pushed: no, neither branch

## What got built
| File | New / Changed | What it does |
|---|---|---|
| `../cms/schemaTypes/rodSeries.js` | Changed | `inStockStatus` options are Live and Hidden. Description updated. `builderStatus` untouched |
| `../cms/scripts/migrate-builder-data.mjs` | Changed | New `in-stock-live` command: lists every `rodSeries` doc (drafts included) with `inStockStatus: comingSoon` and sets it to `live` only with `--confirm`. `in-stock-status` no longer maps `ice-reaper` to `comingSoon`. `builder-defaults` lead time is now "4 to 5 weeks" (Chris, Dec 19), so a rerun can't undo the live value |
| `scripts/instock/removal-list.json` | New | Chris's Dec 20 list as data. `remove: [..]`, `remove: "all"` or `keepOnly: [..]` per series slug |
| `scripts/instock/contact-sheet.mjs` | New | Read only. Series list from Sanity (published, not hidden, by `order`), then the series page's exact Storefront call per series (same query string, `first: 50`, no sortKey). Writes `scripts/output/contact-sheet.html` and `scripts/output/delete-list.md` (direct admin product link by ID plus a search fallback). Warns on out-of-range numbers, a cut-off grid (50) and removal slugs that aren't visible series |
| `scripts/instock/inventory-audit.mjs` | New | Reads `scripts/input/products_export.csv` (no API). Groups by Handle, counts only rows with a Variant Price. Rods = tag `ice` or `open-water`, minus tag `builder` and the two helper titles. Flags untracked, qty not 1, policy `continue`. Separate sections for qty 0 and odd ones (more than one variant, no variant). Marks rods that are on `delete-list.md` |
| `docs/build/open-items.md` | Changed | Item 7: the 19-item reconcile. Table rows 1, 5, 6 refreshed. Outstanding list points to item 7 |
| `docs/build/how-to-notes.md`, `docs/build/guide-jordan.md` | Changed | Live/Hidden status, the two tools, one-of-a-kind inventory rule |
| `docs/build/plan.md` | Changed | Tracker row and L1A "As built" |

## Results (run Dec 22)
**Contact sheet:** 57 rods across 8 visible series, 30 marked. Same order on two runs.

| Series | Rods | Remove |
|---|---|---|
| walleye-spinning | 0 | none |
| eyece-commander | 2 | 1, 2 (all) |
| ice-reaper | 0 | none |
| hole-hog | 14 | all except 3 |
| panfish-carbon (Carbon Crush) | 28 | 1, 3, 8, 9, 10, 12, 25, 28 |
| hog-whip | 2 | 1, 2 (all) |
| panfish-spinning | 3 | 2, 3 |
| bass-spinning | 8 | 3, 4, 8 |

Hole Hog #1 is `glow-in-the-dark-lime-green-power-noodle`, an older listing from before the import. It's on Chris's list ("all except #3"). The photo check should catch it if that's a mistake.

**Inventory audit:** 64 products in the export, 57 rods. All tracked, all `deny`. 2 flagged, both keepers, both quantity 4. These were Jordan's test quantities, not real stock:
- Hole Hog #3 `28-black-hole-hog-brown-threads-custom-cork-straight-grip`
- Panfish Spinning #1 `68-black-ultra-light-fast-panfish-spinning-light-tan-thread-custom-eva-split-grip`

None at 0, none with more than one variant.

## Admin changes outside the code
- To do (Jordan): `sanity deploy` from the CMS branch (or after merge), so Studio shows Live / Hidden only.
- To do (Jordan): `node scripts/migrate-builder-data.mjs in-stock-live` in `../cms` (dry run, expect Walleye Spinning and Ice Reaper), then again with `--confirm`. Safe to run any time: before L1B the In-Stock Rods card for an empty series still says Coming soon with no link (the zero-products rule in `RodsBySeriesSection.js`). The only change is that `/shop/rods/ice-reaper` and `/shop/rods/walleye-spinning` load with "No rods in this series yet." instead of a 404.
- To do (Jordan): send Chris `scripts/output/contact-sheet.html` (opens in a browser, prints to PDF cleanly). After he confirms, delete the 30 rods on `scripts/output/delete-list.md` in Shopify admin. Tick them off in the file as you go.
- To do (Jordan): set the two keepers at quantity 4 (Hole Hog #3 and Panfish Spinning #1, test quantities) to 1 by hand.
- Not done: the CMS patch was not run, and nothing was written to Shopify or Sanity.

## Decisions made this phase
- The new CMS command follows the L-track rule (dry run by default, `--confirm` to write). The older commands keep their opt-in `--dry-run`.
- `in-stock-live` patches drafts too, so an old draft can't reintroduce Coming soon on publish.
- The two quantity 4 rods are Jordan's test quantities (confirmed Dec 22): a Jordan action, not a question for Chris.
- Admin links go straight to the product by ID (the Storefront GID shares the admin numeric ID), with a handle search as fallback. The store handle comes from `SHOPIFY_STORE_DOMAIN`, with `--store <handle>` to override.

## Deviations from the plan
- `builder-defaults` lead time default fixed (not in the plan, found while reconciling item 17).
- The removal-list format uses `keepOnly` for Hole Hog ("all except #3"). The plan said `allExcept`. Same meaning.

## How to verify
1. Open `scripts/output/contact-sheet.html`: photos on all 57 cards, red REMOVE on the 30 above.
2. In `scripts/output/delete-list.md`, open two or three Product links: each lands on the right product in admin.
3. `node scripts/instock/inventory-audit.mjs`: matches the results above.
4. In `../cms`: `node scripts/migrate-builder-data.mjs in-stock-live` prints the Coming soon series and "Dry run." Nothing is written.
5. `npm run lint` (only the existing `ApparelProductDetail.js` warning) and `npm run build` pass.

## Known issues / loose ends
- Contact sheet numbers are true for the catalog on Dec 22 only. Rerun before sending if anything changed in Shopify.
- **Housekeeping (L1A.7), nothing dropped or deleted:**
  - `stash@{0}` "blend-wip" (`91ce0e36`, Dec 18, made on `phase-08d-blend-fix`). The 8D-alt handoff says it's a safety copy of the untracked `scripts/photos/` (8D-1 venv and outputs). `scripts/photos/` now holds only `output/`, so the venv may already be gone. If you don't need the 8D-1 tooling, `git stash drop stash@{0}`. If you do, check the stash first (`git stash show --include-untracked stash@{0}`).
  - `phase-08d-photo-cleanup` (`a8c202d3`, one commit, 8 files: 8D-1 photo tooling) is unmerged. 8D-2 is parked. Keep it or delete it; if it's ever merged, its tracker rows conflict with the 8D-alt row (keep both).
- Lint warning in `ApparelProductDetail.js` (useMemo deps), carried to L3B.1.

## New open questions
- For Chris: confirm the contact sheet.
- For Alyssa: none.

## Start of next phase
- Prerequisites: merge `phase-l1a-instock-tools` in both repos. Ideally the removals done in Shopify. The CMS patch can run before or after L1B (the frontend will treat a leftover `comingSoon` as live anyway).
- First file: `data/queries/pages/FETCH_SERIES_LANDING_PAGE_QUERY.js` (L1B.1).
- Files the next session should read in the repo: `docs/build/plan.md` (L1B), this handoff, `docs/build/open-items.md` item 7.

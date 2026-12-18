# Phase 8D-1 Handoff: Product photo cleanup, part 1

**Date:** 2026-12-18
**Status:** Complete. 8-image sample processed, nothing uploaded.
**Next phase:** 8D-2 (process the rest, host, 1-product CSV test, full re-import, verify, cleanup). Then 8B-3.

## Repo state at end of phase
- Frontend `latz09/c-and-j-custom-rods`: branch `phase-08d-photo-cleanup` from `master` at `beafc59`. Last commit: see `git log -1` (docs commit). Merged to `master`: pending
- CMS `latz09/c-and-j-custom-rods-cms`: untouched
- Pushed: no
- Local only, gitignored: `scripts/photos/output/` (manifest, 179 originals, masks, processed, compare sheets) and `scripts/photos/.venv/`. **Back up `scripts/photos/output/manifest.json` before 8D-2:** it is the rollback record.

## What got built
| File | New / Changed | What it does |
|---|---|---|
| `scripts/photos/fetch.mjs` | New | Manifest of all 57 rods (tag `ice` / `open-water` on the Storefront): handle, title, source, every image's position, alt, source URL and current Shopify URL. 55 rods take their images from the 8C-A import CSV (old Sanity CDN originals), the 2 older rods from the Storefront. Downloads originals |
| `scripts/photos/process.py` | New | rembg + BiRefNet (`birefnet-general`), thin-part rescue on light backgrounds (tips, guides, wraps; wide blobs like shadows are excluded), trim, 2000px square transparent WebP, 6% padding, edge-flush when the original photo cut the rod off. Mask cache. Writes compare sheets |
| `scripts/photos/host-sanity.mjs` | New, not run | Uploads processed WebP to a throwaway dataset `photo-staging` in `vx4e4v7t`, writes `hosted.json`, checks every URL is public. Refuses `production`. Dry run unless `--go` |
| `scripts/photos/build-csv.mjs` | New, dry-tested | Shopify overwrite CSV (Handle, Title, Option1 Name/Value, Image Src, Image Position, Image Alt Text). `--handle` for the test file, `--rollback` for the undo file |
| `.gitignore` | Changed | `/scripts/photos/output/`, `/scripts/photos/.venv/` |
| `docs/build/plan.md` | Changed | 8D-1 / 8D-2 rows, Phase 8D section |
| `docs/build/how-to-notes.md` | Changed | Photo cleanup notes |

## Admin changes outside the code
- None. The "LWD Photo Tools" Dev Dashboard app is not installed (Partner ID verification skipped). It can be deleted in the Dev Dashboard, it holds no access. To do (Jordan, optional).

## Decisions made this phase
- **No Admin API** (Jordan). The Headless token only has `unauthenticated_*` Storefront scopes. Photos go back through a product CSV import with "Overwrite products with matching handles".
- **Format: transparent WebP, 2000 x 2000.** `RodCard` is `aspect-square` + `object-cover` (anything non-square gets cropped; the current portrait photos are cropped today). `ProductGallery` is `object-contain` on the same gradient. Both containers already have the gradient behind the image, so **no CSS change is needed**. Glow rods keep the dark gallery background through "glow" in the alt text (alt text is carried over unchanged).
- **Close-ups stay flush to the edge** where the original photo cut the rod off, instead of ending at a hard line mid-canvas.
- **Hosting: throwaway Sanity dataset** (`vx4e4v7t/photo-staging`). Public CDN outside the Vercel password, Shopify already downloaded from `cdn.sanity.io` in 8C-A, nothing touches `production`, cleanup is one command. Fallbacks if a second dataset is not allowed on the plan: upload into Shopify Content > Files (not preferred, the uploaded files and the imported product images end up with similar names, so cleanup by search is risky), or a public bucket.
- **CSV carries Title and Option1** copied unchanged. Shopify's docs list Title as required for updates, and say leaving out Option1 Name/Value can delete and recreate the variant.

## Deviations from the plan
- Session prompt said Admin API fetch and staged upload. Replaced by the CSV path above. Plan updated.
- Sample is 8, not 6: the 6 asked for plus a glow rod and a shadowed shot.

## Findings
- 57 rods, 179 images: 55 from the CSV (167 images), plus `68-black-ultra-light-fast-panfish-spinning-light-tan-thread-custom-eva-split-grip` (7) and `glow-in-the-dark-lime-green-power-noodle` (5). Image counts match Shopify for every CSV rod. This also closes the 8C-B2 "57 vs 55" loose end: 55 imported + 2 that already existed.
- Most photos are portrait 1512x2016 on white. About 25 are landscape on black (both older rods, the `68-black-medium-extra-fast-bass-spinning-*` close-ups). Both kinds process fine.
- Glow rod photos already have a hand-drawn white outline in the source. It stays.
- Full-rod shots of long open water rods end up as a thin line in a square. That is the photo, not the processing.
- Speed: about 60s per image for the model on CPU, 8s for everything else. All 179: about 3 hours. Re-runs from cached masks: about 25 minutes.

## Sample (review these)
Compare sheets (original | result on the card gradient | result on dark): `scripts/photos/output/compare/`. Processed files: `scripts/photos/output/processed/<handle>/<position>.webp`.

| Handle | # | Covers |
|---|---|---|
| `28-metallic-blue-carbon-crush-neon-pink-thread-custom-cork-split-grip` | 1 | ice, full rod, cork, thin tip |
| `28-metallic-purple-carbon-crush-black-thread-custom-cork-split-grip` | 3 | ice, cork close-up |
| `36-metallic-blue-carbon-crush-gray-thread-custom-eva-split-grip` | 2 | ice, EVA close-up |
| `68-black-medium-extra-fast-bass-spinning-dark-purple-thread-custom-cork-split-grip` | 1 | open water, full rod |
| `68-black-medium-extra-fast-bass-spinning-red-thread-custom-eva-split-grip` | 2 | open water, EVA close-up |
| `68-black-medium-extra-fast-bass-spinning-seafoam-thread-custom-cork-split-grip` | 1 | open water, cork + guide, black background |
| `glow-in-the-dark-lime-green-power-noodle` | 1 | glow rod |
| `28-black-hole-hog-brown-threads-custom-cork-straight-grip` | 1 | soft shadow |

## Part 2: exact commands (repo root, Git Bash)
Prerequisite: Jordan approves the sample. Back up `scripts/photos/output/`.

**1. Process the rest** (about 3 hours, CPU; safe to stop and restart, finished images and masks are skipped):
```
scripts/photos/.venv/Scripts/python -I scripts/photos/process.py --all
```
Then make a contact sheet of the results and scan every one (look for missing tips, leftover background, shadows). Fix single images with `--handle <h> --force` (seconds, masks cached), or `--no-rescue` if the rescue step adds junk.

**2. Host** (writes to Sanity: Jordan's OK first). Create an Editor token for `vx4e4v7t` at sanity.io/manage > API > Tokens, add `SANITY_PHOTO_TOKEN=` to `.env.local`.
```
cd ../cms && npx sanity dataset create photo-staging --visibility public && cd ../code
node --env-file=.env.local scripts/photos/host-sanity.mjs                    # dry run
node --env-file=.env.local scripts/photos/host-sanity.mjs --go --originals   # processed (179) + the 2 older rods' originals (12)
```
It ends with a public check of every URL.

**3. Rollback files first:**
```
node --env-file=.env.local scripts/photos/build-csv.mjs --rollback
```
Check it has 57 products and 179 rows. Keep `reimport-rollback.csv`. The 55 imported rods roll back to the old Sanity CDN, so **the old project `xov8qqkx` must not be deleted until 8D is done.**

**4. 1-product test.** Pick one 3-image ice rod (suggested: `28-metallic-blue-carbon-crush-neon-pink-thread-custom-cork-split-grip`). First note its variant ID, price, inventory, tags, metafields and image count (`node --env-file=.env.local scripts/check-shopify-rods.mjs` or the admin).
```
node --env-file=.env.local scripts/photos/build-csv.mjs --handle 28-metallic-blue-carbon-crush-neon-pink-thread-custom-cork-split-grip
```
Shopify admin > Products > Import > `scripts/photos/output/reimport-28-metallic-...csv`, tick **Overwrite products with matching handles**, check the preview, import. Then in admin and on the site:
- **Images: replaced (3) or added (6)?** Shopify's help pages do not say. This test answers it.
- Variant ID, price, inventory, tags, metafields, Headless publishing unchanged.
- Order: featured image is the processed position 1, then 2, 3.
- WebP accepted (Shopify lists WebP as supported, the test confirms it through CSV).

If images were **added**, not replaced: delete the 3 old images by hand on the test product, and for the full run either delete the old images by hand in bulk (Products > select > Edit images is per product, about 57 products) or ask Shopify support. Decide with Jordan before the full import.
If anything else changed: re-import `reimport-rollback-<handle>.csv` (build it with `--rollback --handle <h>`) and stop.

**5. Full import** (only after the test is right):
```
node --env-file=.env.local scripts/photos/build-csv.mjs
```
Import `reimport.csv` with overwrite ticked. Never open and re-save it in Excel (sorting breaks the image rows, and Excel can mangle the `"` in titles).

**6. Verify:**
```
node --env-file=.env.local scripts/check-shopify-rods.mjs --manifest C:/LatzWebDesign/INFO/Clients/Active/2026/c-and-j/cj-export/instock-import/manifest.json
node --env-file=.env.local scripts/photos/fetch.mjs --no-download --out manifest-after.json
```
`--out` keeps the original `manifest.json` untouched. Compare `manifest-after.json` with `manifest.json`: same 57 handles, same image count per rod, every `shopifyUrl` now a `.webp`, alt text unchanged. Browser: `/shop/rods`, 3 rod pages incl. the glow rod (dark gallery background), mobile.

**7. Cleanup** (after Jordan signs off on the live site):
```
cd ../cms && npx sanity dataset delete photo-staging
```
Remove `SANITY_PHOTO_TOKEN` from `.env.local` and revoke the token in sanity.io/manage. Keep `scripts/photos/output/` (rollback record) until launch.

## Known issues / loose ends
- Whether overwrite replaces or adds images is unconfirmed (step 4).
- If Sanity's plan does not allow a second dataset, use a different hosting option (see Decisions) before step 2.

## New open questions
- For Chris: none.
- For Alyssa: none (the look follows the current card and gallery).

## Start of next phase
- Prerequisites: Jordan approves the sample. Sanity token for step 2.
- First step: `process.py --all`.
- Read: this handoff, `scripts/photos/*.{mjs,py}` headers.

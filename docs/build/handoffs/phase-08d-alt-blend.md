# Phase 8D-alt Handoff: Rod photo blend fix

**Date:** 2026-12-18
**Status:** Complete
**Next phase:** 8B-3, Launch (photo cleanup 8D-2 stays parked)

## Repo state at end of phase
- Frontend `latz09/c-and-j-custom-rods`: branch `phase-08d-blend-fix` (from `master` at `beafc59`), code and docs commit `1cc11b3c`, plus this handoff's commit. Merged to `master`: pending
- CMS `latz09/c-and-j-custom-rods-cms`: untouched
- Pushed: no
- `phase-08d-photo-cleanup` (8D-1, `a8c202d`) is still unmerged. Its `plan.md` tracker rows (8D-1, 8D-2) will conflict with the 8D-alt row added here if it is ever merged. Keep both rows.

## What got built
| File | New / Changed | What it does |
|---|---|---|
| `components/sections/in-stock-rods/rodImageBlend.js` | New | `BLEND_CLASS` (`mix-blend-multiply`), `isWhiteBlank()` (metafield `custom.blank`, falls back to the title), `SKIP_BLEND_FOR_WHITE_BLANKS` flag (false) |
| `components/sections/in-stock-rods/RodCard.js` | Changed | Multiply on the primary and hover images. `bg-light` added under the card gradient |
| `components/sections/in-stock-rods/product-detail/ProductGallery.js` | Changed | New `blend` prop (default off). Multiply on the main image's `motion.div` and on the thumbnails, skipped on glow images. `bg-light` under both light gradients (`LIGHT_BG`) |
| `components/sections/in-stock-rods/product-detail/RodProductDetail.js` | Changed | Passes `blend` to both galleries (mobile and desktop) |
| `components/sections/home-page/FeaturedProduct.js` | Changed | Multiply on the home page featured product image and its hover image, glow skipped. Its gradient is opaque (#c4c4c4 to #383838), so no `bg-light` needed. Multiply darkens the lower part of the photo a little against the dark end. Checked on the current featured rod: reads fine |
| `components/sections/rod-builder/SeriesCard.js`, `components/sections/in-stock-rods/RodsBySeriesSection.js` (local `SeriesCard`) | Changed | Multiply on the series card images (builder picker and In-Stock Rods by series), `bg-light` under the card gradient |
| `docs/build/guide-chris.md` | Changed | New "Product photos" section: Color background, white, never transparent |
| `docs/build/how-to-notes.md` | Changed | How the blend works and what breaks it |
| `docs/build/plan.md` | Changed | Tracker row 8D-alt |

## Stacking checks (why it's built this way)
- **Card:** the image wrapper creates no stacking context, and Next 15 `fill` renders a bare `<img>`. The hover scale and rotate are on the img itself, which does not isolate its own blend. Hover checked in a screenshot: it blends fine, and the hover stays as it was.
- **Gallery main image:** the framer `motion.div` (opacity fade, drag transform) is a stacking context, so a blend on the img inside it would blend with nothing. The class goes on the `motion.div`.
- **Transparent gradient middle:** `via-accent/0` is transparent, and the desktop gallery sits inside `lg:sticky` (a stacking context). Without an opaque color the photo showed about 3/255 lighter than the gradient, a faint box. `bg-light` (same #FCFCFC as the body) under the gradient fixes it with no visual change. Added on the card too, so it holds during the card's fade-in animation.

## Exclusions
- **Glow:** any image whose alt text contains "glow" gets the dark background and no blend, on both the main image and the thumbnail. Only rod: `glow-in-the-dark-lime-green-power-noodle` (images 4 and 5 have the glow alt). Images 1 to 3 are transparent PNGs on the light background, unaffected.
- **White blanks: not excluded.** Checked all three: `28-white-carbon-crush-black-thread-custom-cork-split-grip`, `28-white-hole-hog-neon-pink-thread-custom-cork-eva-pink-camo-split-grip`, `32-white-hole-hog-pink-thread-custom-cork-pink-camo-eva-split-grip`. The white shaft is as faint blended as it was on the white photo background, and the lower half reads slightly better against the darker end of the gradient. `SKIP_BLEND_FOR_WHITE_BLANKS = true` turns them back to unblended.
- **Black backgrounds:** none found. All 24 dark-edged images are transparent PNGs (Photoroom cutouts and the glow rod), which already sit on the gradient. Multiply leaves them as they were. Products: `68-black-ultra-light-fast-panfish-spinning-light-tan-thread-custom-eva-split-grip` (7), `glow-in-the-dark-lime-green-power-noodle` (5), `68-black-medium-extra-fast-bass-spinning-seafoam-thread-custom-cork-split-grip` (4), `68-black-ultra-light-fast-action-panfish-rod-blue-thread-custom-eva-split-grip` (3), `68-black-medium-extra-fast-bass-spinning-neon-green-thread-custom-eva-split-grip` (4).
- **Not blended:** reels, apparel (shares `ProductGallery`, blend defaults off), builder images (Sanity). Not checked in detail. The brief was rods only and the problem was reported on rods.

## Rods that still look off
- **None show a box now.** Every JPG rod photo's edge is 253 or brighter, and after the `bg-light` fix the photo area matches the gradient pixel for pixel in the samples measured.
- **White blanks** stay low contrast (white rod, light page). That is the photo, not the blend.
- **During a gallery crossfade** the outgoing and incoming images overlap for 0.45s and multiply each other, so the overlap is briefly a touch darker. Barely visible.

## Admin changes outside the code
- None.

## Decisions made this phase
- Multiply instead of background removal (8D-1/8D-2 parked: too heavy locally, and Shopify's editor turns transparent JPGs black).
- White blanks blend too (see above).

## Deviations from the plan
- 8D-alt was not in the plan. Added to the tracker. 8D-2 stays "Not started", parked.

## How to verify
Before/after screenshots are in my session scratchpad (`shots/pairs`), which won't survive a reboot. Easier to check live:
1. `npm run dev`, open `/shop/rods/panfish-carbon`: cards have no white squares. Hover a card: the hover image blends too.
2. A Hole Hog product, e.g. `/shop/rods/36-gunmetal-hole-hog-copper-threads-custom-cork-split-grip`, desktop and mobile: no white box in the main image or the thumbnails.
3. `/shop/rods/glow-in-the-dark-lime-green-power-noodle`: thumbnails 4 and 5 on black, photo visible (not blacked out). Click one: the main gallery goes dark and the photo shows.
4. A white blank and an open water rod (`/shop/rods/68-black-medium-extra-fast-bass-spinning-red-thread-custom-eva-split-grip`).
5. An apparel product: unchanged.

## Known issues / loose ends
- **Session note:** a `git stash -u` I ran for before shots swept up the untracked `scripts/photos/` (8D-1 venv and outputs, about 14,600 files). Everything was restored from the stash and checked by hash (the venv imports PIL, rembg and onnxruntime). The stash is still there as `stash@{0}` ("blend-wip"). Once you've confirmed `scripts/photos/` looks right, drop it with `git stash drop stash@{0}`. Also, `scripts/photos/` shows as untracked on this branch because master's `.gitignore` doesn't have the 8D-1 entries. Don't commit it.
- Lint has one existing warning in `ApparelProductDetail.js` (useMemo deps), not from this phase.

## New open questions
- For Chris: none (the guide line covers photo edits).
- For Alyssa: none.

## Start of next phase
- Prerequisites: merge `phase-08d-blend-fix`.
- First file: per `plan.md`, Phase 8B-3.
- Files the next session should read in the repo: `docs/build/plan.md`, this handoff, `docs/build/open-items.md`.

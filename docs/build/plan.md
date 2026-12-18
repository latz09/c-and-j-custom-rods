# C&J Custom Rods: Finish Plan + Rod Builder Build

**Last updated:** Dec 18, 2026 (Phase 8D-1 done)
**How this runs:** one phase per Claude Code session in VS Code, following `CLAUDE.md` at the repo root: read the docs, give the rundown, work on a phase branch, write a handoff to `docs/build/handoffs/`, update the tracker below.

**Decisions locked Nov 17:**
- **Custom rods check out through the regular Cart API, not draft orders.** Supersedes the draft-order plan in the older reference docs (technical overview, Shopify build reference sections 4 and 7, wireframe builder annotation, Sept 2 consolidated handoff section 7).
- From Phase 2 on, Claude Code edits the repos directly on a branch per phase. Jordan reviews, pushes and merges. Phases 0 and 1 ran in claude.ai with copy and paste.

Design reference for the builder UI: `docs/build/design-notes.md` + `docs/build/design/` (all three of Alyssa's screens).
Old v1 CMS structure and migration mapping: `docs/build/old-cms-data-map.md` (required reading for Phases 3 and 4).
Everything the Sept 2 client meeting left open (shipping, free shipping threshold, promotions, cart upsells): `docs/build/open-items.md` (required reading for Phases 8B-3, 9 and 10).

---

## Phase tracker

Update the Status and Handoff columns at the end of every phase.

| Phase | Scope | Depends on | Status | Handoff |
|---|---|---|---|---|
| 0 | Planning, decisions, project reorg, old data export + map | none | Done | `handoffs/phase-00-planning.md` |
| 1 | Quick fixes (6 small edits) | 0 | Done (form backend moved to Phase 8) | `handoffs/phase-01-quick-fixes.md` |
| 2 | Cart | 1 | Done | `handoffs/phase-02-cart.md` |
| 3 | CMS builder schemas | 0 | Done in code (needs `sanity deploy` by Jordan) | `handoffs/phase-03-cms-schemas.md` |
| 4 | Data migration into new Sanity | 3 + `cj-old-full.tar.gz` | Done in Sanity (Jordan: Studio checks, `sanity deploy`, manual content) | `handoffs/phase-04-data-migration.md` |
| 5 | Builder logic (queries, pricing, validation) | 4 | Done | `handoffs/phase-05-builder-logic.md` |
| 6A | Builder UI: landing/picker, builder shell, option sections | 5 | Done (unstyled, Jordan applies classnames) | `handoffs/phase-06a-builder-ui.md` |
| 6B | Builder UI: summary card, mobile bar, add-to-cart button | 6A | Done (the cart call was wired in Phase 7) | `handoffs/phase-06b-builder-summary.md` |
| 6C | Builder styling: approximate first pass of landing and builder to Alyssa's screens, existing tokens and rod card patterns, basic mobile | 6B | Done (styled, then tweaked by Jordan in later commits; mobile check still on the 8C-B list) | `handoffs/phase-06c-builder-styling.md` |
| 7 | Checkout wiring + Shopify helper products | 2, 6B | Done (tested by Jordan) | `handoffs/phase-07-checkout.md` |
| 8A | Preview-ready: cart drawer styling, code cleanup, polish sweep, contact placeholder, noindex check | 7 | Done (Jordan checks before sending Chris the URL) | `handoffs/phase-08a-preview-ready.md` |
| 8B-1 | Contact form backend | 8A | Done (tested by Jordan) | `handoffs/phase-08b-1-contact-form.md` |
| 8B-2 | Docs: architecture doc, Jordan and Chris guides, CMS guide | 8B-1 | Done (markdown; CMS guide PDF and `cmsGuideUrl` are Jordan's) | `handoffs/phase-08b-2-docs.md` |
| 8C-A | Preview push: change log + catalog (Chris's Dec 7 changes, Ice Reaper coming soon, in-stock catalog load) | 8B-2 | Done (Jordan ran the Shopify and Sanity steps, 55 rods live) | `handoffs/phase-08c-a-preview-push.md` |
| 8C-B1 | Preview push: stock flag off, builder defaults, lead time and returns text | 8C-A | Built, Jordan runs `builder-defaults`. Hero blocked (file missing) | `handoffs/phase-08c-b1-preview-push.md` |
| 8C-B2 | Preview push: mobile pass, remaining copy (hero handled by Jordan separately) | 8C-B1 | Done (Jordan: clear fake phone in Studio, copy typo fixes) | `handoffs/phase-08c-b2-preview-push.md` |
| 8D-1 | Product photo cleanup, part 1: manifest + originals, background removal tooling, 8-image sample. No uploads | 8C-B2 | Done (Jordan reviews the sample) | `handoffs/phase-08d-1-photos.md` |
| 8D-2 | Product photo cleanup, part 2: process all 179, host on a throwaway Sanity dataset, 1-product CSV test, full re-import, verify, cleanup | 8D-1 + sample approved | Not started | |
| 8B-3 | Launch: Shopify tax and shipping, reel toggles, launch checklist, analytics events | 8C-B | Not started | |
| 9 | Promotions (automated collections + Sanity promo + popup) and the free shipping bar | 8B-3 + client answers | Not started, see `open-items.md` | |
| 10 | Cart upsells A and B | 9, and only if sold | Not started, see `open-items.md` | |

Phase 3 can run before or alongside 2 if that's more convenient. Everything else is in order. Phases 9 and 10 are post-launch and both wait on answers from Chris, so launch does not wait on them.

**Between phases:** Jordan pushes the phase branch, checks the Vercel preview, and merges into `master` (and `main` in the CMS repo). The next session starts from the merged branch. The handoff records branch names and commit hashes.

---

## How custom rods get paid for (locked)

Two hidden helper products in Shopify:

- **`Custom Rod Build`**: one variant per series, priced at that series' base price. Chris edits base prices here. This price is also what the landing cards and builder header show as "Starting at".
- **`Build Options`**: variants in $5 steps from $5 to $90. Covers every add-on total (max is $30 application + $40 grip + $10 accent + $10 sticker = $90).

When a customer adds a build, our server action:
1. Validates every pick against the CMS (no impossible builds).
2. Computes the add-on total from the CMS pricing rules.
3. Adds the base line + the options line in one call, with shared line attributes: `_buildId` (hidden from the customer), plus Series, Blank, Length or Application, Primary Thread, Accent Thread, Grip (material, style, finish), Sticker Text.
4. Specs show on the order in Shopify admin as line item properties.

The client never sends a price. Prices are Shopify variant prices, and only our server (private token) adds lines. Cart UI groups the two lines by `_buildId` and removes or re-quantities them together. Hosted checkout doesn't allow line edits.

---

## Phase 0: Planning (done)

- Old v1 CMS exported (project `xov8qqkx`, 292 docs, 387 images). Files in `/c/LatzWebDesign/INFO/Clients/Active/2026/c-and-j/cj-export/`. Structure mapped in `docs/build/old-cms-data-map.md`.
- All three design screenshots captured in `docs/build/design-notes.md` and `docs/build/design/`.
- Still wanted: `rod-builder-prototype-singlepage.html` for the warm / cool / neutral thread split (not in the old data, and no hue rule reproduces it).

## Phase 1: Quick fixes (frontend) (done)

| # | File | Fix |
|---|---|---|
| 1.1 | `app/shop/rods/[slug]/page.js` | Remove `import { Link } from 'react-email'` (unused, known silent-styling gotcha) |
| 1.2 | `components/sections/in-stock-rods/product-detail/RodProductDetail.js` | Pass `variantId` (first available variant, else first) to `ProductSpecsAndCta` |
| 1.3 | `components/sections/reels/ReelProductDetail.js` | Pass `variantId` to `ReelSpecsAndCta` |
| 1.4 | `components/sections/apparel/ApparelProductDetail.js` | Pass the **selected** variant's id from the color/size picker |
| 1.5 | `utils/shopify/shopifyFetch.js` | Add a `cache` option. Cart reads and mutations run `no-store` |
| 1.6 | `app/contact/page.js` | Build out with Chris's real info |

**Done when:** every product page logs a real variant id on Add to cart, contact page shows real info.

**As built:** 1.6 built to Alyssa's contact design with CMS-driven business info (`ContactBusinessInfo.js`) and a no-input form placeholder card (`ContactFormPlaceholder.js`). The form backend never existed (no API route, no email templates, starter `clientConfig.js`), so it moved to Phase 8. Phone, location and hours are still owed by Chris (question 13).

## Phase 2: Cart

API 2026-07 discount fields only (`lines[].discountAllocations`, `sourceDiscountApplication`). Every cart call uses `shopifyFetch({ ..., cache: 'no-store' })`.

| # | File | Purpose |
|---|---|---|
| 2.1 | `utils/shopify/cart/cartFragment.js` | Shared fragment: lines (merchandise, image, attributes, cost), totals, `checkoutUrl`, `totalQuantity` |
| 2.2 | `utils/shopify/cart/cartQueries.js` | `cartCreate`, `cartLinesAdd`, `cartLinesUpdate`, `cartLinesRemove`, `getCart` |
| 2.3 | `app/actions/cart.js` | Server actions. `cartId` in an httpOnly cookie, created on first add |
| 2.4 | `components/cart/CartProvider.js` | Client context: cart state, drawer open/close, pending state |
| 2.5 | `components/cart/CartDrawer.js` + `CartLineItem.js` | Drawer, qty, remove, subtotal, Checkout to `checkoutUrl`. Built so build lines can be grouped by `_buildId` later |
| 2.6 | Nav (`DesktopNavbar.js`, `MobileNavbar.js`) | Cart button with count |
| 2.7 | `components/ui/AddToCartButton.js` | Wire to server action, open drawer on success |
| 2.8 | `app/layout.js` | Wrap in `CartProvider`, mount drawer |
| 2.9 | Test | Bogus Gateway checkout end to end |

**Done when:** rod, reel and apparel can be added, edited, removed and checked out with Bogus Gateway.

**As built:** all steps done and tested. Extras: `lib/cart/cartHelpers.js` and `components/cart/CartButton.js`. The mobile nav is `components/modals/MobileNavbar.js`. `sourceDiscountApplication` not queried. Details in `handoffs/phase-02-cart.md`.

## Phase 3: CMS builder schemas (CMS repo)

Read `docs/build/old-cms-data-map.md` first so field names line up with the migration.

Builder fields go **on `rodSeries`** in a new "Rod Builder" group, so one doc per series serves both the in-stock series page and the builder.

| # | File | Contents |
|---|---|---|
| 3.1 | `schemaTypes/builder/blankColor.js` | name, hex (swatch; sampled from the photo during migration), image (real blank photo), order. Replaces the misnamed `iceRodBlankColor` |
| 3.2 | `schemaTypes/builder/threadColor.js` | name, code (`001`), hex, category (warm / cool / neutral), order |
| 3.3 | `schemaTypes/builder/grip.js` | waterType (ice / open-water, one per doc; ice and open water use different photos), material (cork / EVA), style (split / straight), finish name (shown in the build summary), legacyReferenceId (e.g. `cork-split-7`), image, order |
| 3.4 | `schemaTypes/builder/application.js` | Object for open water: length, power/action, line weight, lure weight, upcharge, usage |
| 3.5 | `schemaTypes/rodSeries.js` | "Rod Builder" group: `builderStatus` (**live / comingSoon / hidden**), `builderCardBlurb` (one or two sentences for the landing card), `builderImage` (optional; falls back to `previewImage`), `builderBlankColors` (refs), `applications[]` (hidden for ice). No price here, base price lives in Shopify |
| 3.6 | `schemaTypes/customBuilderPage.js` | Drop the "out of scope" comment. Groups: Hero (exists), Series Picker (section heading "Category and series", tab labels, coming-soon label), Builder Copy (section labels, helper text, lead-time note), Pricing Rules (ice lengths, grip upcharge table per water type and material + style, accent price, sticker price, sticker max characters) |
| 3.7 | `schemaTypes/index.js` + `structure.js` | Register types. "Rod Builder" folder: Builder Page, Blank Colors, Thread Colors, Grips (grouped or filtered by water type) |
| 3.8 | Deploy | `sanity deploy` (Jordan) |

**Done when:** studio deploys, all new types editable, `rodSeries` shows the Rod Builder group.

**As built:** 3.1 to 3.7 done on branch `phase-03-cms-schemas`, schema validates clean. 3.8 is Jordan's. Sanity v6 needs Node 22.12 or newer. Field names for Phase 5 and details are in `handoffs/phase-03-cms-schemas.md`.

## Phase 4: Data migration (CMS repo)

Read `docs/build/old-cms-data-map.md` first. **Do not import the whole old tarball**: it contains 50 customer orders, 41 contact submissions and old page types.

Needs: `cj-old-full.tar.gz` extracted (Claude Code can extract it from the export folder), a Sanity write token for the new project in the CMS repo's local env (Jordan adds it; Claude never reads it).

| # | File / step | Purpose |
|---|---|---|
| 4.1 | `scripts/migrate-builder-data.mjs` (part 1) | Read the old `data.ndjson`, write `builder-import.ndjson` into the same extracted folder with only `threadColor` (63), `blankColor` (12 + Seafoam + Titanium Chrome), `grip` (28). Keep `_sanityAsset: image@file://./images/...` so the import uploads photos. Fixed IDs (`threadColor-001`, `blankColor-black`, `grip-ice-cork-split-7`). Sample a hex from each blank photo. Apply thread categories if the prototype file is available |
| 4.2 | Import | `npx sanity datasets import <folder>/builder-import.ndjson production --replace` from the CMS repo (Jordan approves) |
| 4.3 | `scripts/migrate-builder-data.mjs` (part 2) | Patch builder fields onto existing `rodSeries` docs by slug with `@sanity/client`: `builderStatus` (old `available`: true = live, false = hidden), `builderBlankColors` (**target lists from the data map, not the old ones**), `builderImage` (upload old `mainImage`), `applications[]` (inline the old `openWaterApplication` docs). Panfish Carbon maps to Carbon Crush |
| 4.4 | Pricing Rules | Enter grip prices, accent $10, sticker $10, ice lengths 20" to 36" in `customBuilderPage` |
| 4.5 | Manual | Ice Reaper series doc (`builderStatus: comingSoon`), card blurbs for every live series, grip finish names once Chris sends them |
| 4.6 | Verify | Counts match the data map (63 threads, 14 blanks, 28 grips, 42 applications across 6 open water series), blank lists match the target table, every photo shows in Studio |

**Done when:** every series, blank, thread, grip and application exists in the new studio with photos, and nothing else from the old project came across.

**As built:** 105 docs imported (63 threads, 14 blanks, 28 grips) after a backup, then series patched, pricing rules written and card blurbs drafted by `scripts/migrate-builder-data.mjs` in the CMS repo. Blank hex sampled from photos (Seafoam and Titanium Chrome guessed). Thread categories are a fitted guess (35 / 23 / 5). Grip names are "Cork Split 1, 2, 3" style, with old descriptions used for three. Deviations: Bass Casting, Musky Casting and Musky Spinning were created as hidden series to hold their 21 applications (42 total across 6 open water series), and a new `rodSeries.inStockStatus` field (live / comingSoon / hidden, separate from `builderStatus`) now drives the In-Stock Rods pages, with coming-soon cards and 404s for hidden series. Revisit with `HIDE_EMPTY_STOCK_MESSAGING` in Phase 8. Details in `handoffs/phase-04-data-migration.md`.

## Phase 5: Builder logic (frontend, shared)

Same pricing function runs in the browser (live total) and on the server (what gets charged).

| # | File | Purpose |
|---|---|---|
| 5.1 | `data/queries/builder/FETCH_BUILDER_PAGE_QUERY.js` | Page copy + pricing rules + series list (live and comingSoon only) with card fields |
| 5.2 | `data/queries/builder/FETCH_BUILDER_SERIES_QUERY.js` | One series + blanks + applications + global threads + grips for its water type |
| 5.3 | `lib/builder/pricing.js` | `getBuildPrice(config, catalog, rules)`: base, each upcharge, add-on total, grand total |
| 5.4 | `lib/builder/validateBuild.js` | Rejects non-live series, blank not on series, bad length or application, grip not for water type, sticker text over limit, missing required picks |
| 5.5 | `lib/builder/buildAttributes.js` | Valid config to order-facing attributes (readable names, thread codes, grip as material - style - finish) |
| 5.6 | `utils/shopify/getBuilderProducts.js` | Fetch `Custom Rod Build` variants (base prices) and `Build Options` variants |

**Done when:** queries return real migrated data and pricing reproduces the open water mock total ($459.99 for the Musky Casting example) and computes the ice mock correctly ($144.99; the mock's $119.99 is a placeholder).

**As built:** all six steps done on `phase-05-builder-logic`, checked by `scripts/check-builder.mjs` against the live dataset (30 of 30). Deviations: `getBuildPrice` takes `basePrice` as a fourth argument, the series query also returns builder copy and pricing rules, and the validator enforces that add-ons are a multiple of $5 up to $90. `Custom Rod Build` variant SKUs must equal the series slug (Phase 7). Sticker max defaults to 20 in code. `getBuilderProducts` is untested against real Shopify until Phase 7. Details in `handoffs/phase-05-builder-logic.md`.

## Phase 6A: Builder UI, part 1 (per `docs/build/design-notes.md`)

Routes:
- `/shop/custom`: hero + "Category and series" tabs (Ice selected by default) + series cards.
- `/shop/custom/[series]`: the builder. `notFound()` unless the series is live.

Flow: **Ice:** blank, length, primary thread, accent (optional), grip, sticker (optional). **Open water:** application, blank, primary thread, accent (optional), grip, sticker (optional).

Folder: `components/sections/rod-builder/`

| # | File | Purpose |
|---|---|---|
| 6.1 | `app/shop/custom/page.js` | Landing (server): hero with topography background, picker |
| 6.2 | `app/shop/custom/[series]/page.js` | Fetch series + catalogs + base price |
| 6.3 | `SeriesPicker.js` + `SeriesCard.js` | Water-type tabs; cards with image, water-type badge, name, "Starting at", blurb, "Start building". Coming-soon cards show the coming-soon label and no link |
| 6.4 | `BuilderShell.js` | Client. `useReducer` config, two-column layout, live total. Optional URL param sync |
| 6.5 | `BuilderBreadcrumb.js` + `BuilderHeader.js` | "Custom Rod Builder / Ice Rods / Series", title, "Starting at $X" |
| 6.6 | `BuilderSection.js` | Shared section wrapper (label, optional price note) |
| 6.7 | `ApplicationSelect.js` | Open water. Stacked cards: length, power/action, line, lure, usage, upcharge pill |
| 6.8 | `BlankColorSelect.js` | Real blank photo with swatch + label. Swatch-only fallback |
| 6.9 | `LengthSelect.js` | Ice only, chip row |
| 6.10 | `ThreadColorSelect.js` | Warm (35) / Cool (23) / No color (5) dropdowns. Picking in one clears the others. Reused for primary + accent |
| 6.11 | `GripSelect.js` | Material chips, then style chips priced for that material + water type, then named finish photo tiles |
| 6.12 | `StickerInput.js` | Optional personalized text (+$10), max length from CMS, blank = none |

**Done when:** landing works for both tabs, and every option for an ice and an open water series can be picked with the live total updating.

**As built:** all steps done on `phase-06a-builder-ui` and tested by Jordan. Structure and data only. Decisions: fixed series photo (no swap on blank), plain series name as title, coming-soon cards have no link, single-column stacking. "Starting at" hides until Shopify has the base price (Phase 7). Left column holds a placeholder total and config dump (`SHOW_DEBUG_CONFIG`) that 6B replaces. Added `formatPrice.js`. Details in `handoffs/phase-06a-builder-ui.md`.

## Phase 6B: Builder UI, part 2

| # | File | Purpose |
|---|---|---|
| 6.13 | `BuildSummary.js` | "Your Build" card under the rod image. Rows by water type (Length for ice, Application for open water), grip as material - style - finish, sticker text or "None", Total, Add to cart |
| 6.14 | `MobileBuildBar.js` | Mobile sticky summary + total + CTA. Coordinate with `StickyNav` hide-on-scroll |
| 6.15 | `AddBuildToCartButton.js` | Disabled until valid, says what's missing. Stubbed to log the validated config until Phase 7 |

First pass in 6A and 6B maps data with structure only; Jordan applies classnames.

**Done when:** desktop and mobile builder is complete apart from the actual cart call.

**As built:** all three steps done on `phase-06b-builder-summary`, structure only. Added `BuildTotal.js`, shared by the card and the bar. Until Phase 7 the total line reads "Options: +$X (base price coming)", never "Total" (remove that branch in Phase 7). The button shows once per breakpoint (card on desktop, bar on mobile) and logs the validated config. `BuilderShell` no longer has the debug config. Details in `handoffs/phase-06b-builder-summary.md`.

## Phase 6C: Builder styling (approximate first pass)

Goal: layout and sections match the three screenshots, not pixel-perfect. Jordan fine-tunes.

- Landing: hero panel, tabs and series cards based on the in-stock rod cards (`RodCard`, `RodsBySeriesSection`), so cards stay consistent site-wide.
- Builder: two columns on desktop (rod image + Your Build left, options right), stacked on mobile with the sticky bottom bar.
- Existing Tailwind tokens and typography classes only. No new colors or fonts.
- Not touched: cart drawer (waits until after Phase 7), builder logic, data.

## Phase 7: Checkout wiring

| # | File | Purpose |
|---|---|---|
| 7.1 | `app/actions/builder.js` | `addBuildToCart(config)`: validate, price, resolve base + options variants, `cartLinesAdd` both with shared `_buildId` |
| 7.2 | `components/cart/CartLineItem.js` + `app/actions/cart.js` | Group build lines, list specs, qty/remove act on the whole build |
| 7.3 | Shopify admin (Jordan) | Create `Custom Rod Build` (variant per series) and `Build Options` ($5 to $90). Inventory not tracked, requires shipping, published to Headless channel, in no collection, tagged `builder` |
| 7.4 | Test | Ice build, open water build, mixed cart with reel + apparel, Bogus Gateway, confirm properties on the order |

**Done when:** a custom build and in-stock products check out together and the order in Shopify shows every spec.

**As built:** all steps done on `phase-07-checkout`. Shared cart plumbing moved to `lib/cart/cartServer.js`; `CartBuildItem.js` renders a build as one drawer item; `updateCartLinesAction` changes both lines together. The options line is skipped when add-ons are $0. `BuildTotal` shows "Total unavailable right now" (button disabled) if Shopify returns no base price. Deviations: Build Options is not physical (plan said requires shipping); `CartLineItem.js` itself is unchanged. Tax and shipping setup in Shopify still needs research (Phase 8). Details in `handoffs/phase-07-checkout.md`.

## Phase 8A: Preview-ready (done)

Goal: Chris can click around a Vercel preview for a few days. Looks finished, does not break. Not launch-ready.

- Cart drawer styled with the site's existing tokens and patterns (`CartDrawer.js`, `CartLineItem.js`, `CartBuildItem.js`)
- Cleanup: deleted `test-shopify.js`, generated `public/sitemap*.xml` and `public/robots.txt` (now gitignored, `postbuild` recreates them), renamed the package to `c-and-j-custom-rods`, removed the empty `/legal/accessability` stub and the unlinked starter `/design-and-development` page with its unused badge. `HIDE_EMPTY_STOCK_MESSAGING` stays on
- Polish sweep of every route (details and the remaining list in `handoffs/phase-08a-preview-ready.md`)
- Contact placeholder card already reads as intentional, left as is
- `middleware.js` noindex confirmed on `*.vercel.app` and `*.latzwebdesign.com`, not on a custom domain

## Phase 8B: Finish-up + launch

Split into three sessions: **8B-1** contact form (done; as built the route stayed in `pages/api/submitContactForm.js` and the email logo is `seoSettings.emailLogo`), **8B-2** docs and guides (done), **8B-3** Shopify research, launch checklist and analytics (not started). Two preview sessions, **8C-A** and **8C-B**, run first (below). `HIDE_EMPTY_STOCK_MESSAGING` stays on until the rod catalog is loaded.

## Phase 8C: Preview push (before 8B-3)

Goal: get the site as complete as possible for a client preview. Launch work (tax, real shipping, payments) is out of scope.

**8C-A, change log + catalog.** Chris's Dec 7 change log (see `open-items.md` item 6), the Ice Reaper in-stock coming-soon card, and the in-stock catalog load (`scripts/build-instock-import.mjs` builds a draft-only Shopify CSV from the 57 old listings, `scripts/check-shopify-rods.mjs` audits and verifies). `HIDE_EMPTY_STOCK_MESSAGING` comes off after the import, only if every live series has stock. Handoff: `handoffs/phase-08c-a-preview-push.md`.

**8C-B, builder defaults, hero, copy, mobile.** Scope set in the next session. Known inputs: the hero photo (1290x490, ask Chris for the camera original), builder defaults, copy and the mobile pass.

**8B-2 as built (done):** `architecture.md`, `guide-jordan.md`, `guide-chris.md` and `cms-guide-builder-section.md` written in `docs/build/`. The CMS repo had no existing CMS guide to add a section to, so the builder section stands alone for Jordan to merge into the PDF. `cmsGuideUrl` is empty in the CMS repo's `sanity.config.jsx`; left empty until the PDF has a home. Details in `handoffs/phase-08b-2-docs.md`.

**How-to guide (done in 8B-2)**
- Turn `docs/build/how-to-notes.md` into two guides: one for Jordan (technical, how the whole system fits together) and one for Chris (plain language: base prices, adding series, Ice Reaper, what not to touch). Notes are added every phase.

**Code cleanup** (done in 8A and 8B-2 except where marked)
- Done: `test-shopify.js` deleted, generated sitemap files gitignored, package renamed, architecture doc written
- Moved to 8C-A: remove `HIDE_EMPTY_STOCK_MESSAGING` once the full catalog is in
- Jordan's: fill `cmsGuideUrl` and host the CMS guide PDF (builder section is written)

**Contact form backend** (done in 8B-1)
- The route is `pages/api/submitContactForm.js` (not `app/api/...`), with Resend and a react-email template. `clientConfig.js` is filled in, inquiry type and required phone are in, and `SubmitContactForm` replaced the placeholder. Resend key and `CLIENT_EMAIL` are Vercel env vars Jordan sets

**Shopify / data**
- Rest of rod catalog loaded: moved to 8C-A. The old CMS has 57 in-stock listings (46 ice, 11 open water) with descriptions and 178 photos, and Chris's Dec 7 change log asks for the in-stock catalog
- Confirm reel metafield Storefront toggles (Bearings, Gear Ratio, Weight, Max Drag)
- Shipping: comparison done, see `open-items.md` item 1. **Decided: Shopify native rates at checkout, C&J keeps Shippo for labels.** Live carrier rates at checkout need Advanced or Grow annual, so they are out on Basic
- Set up shipping rates in Shopify per that decision: real weights on every Custom Rod Build variant and every physical product, a rate that works for one rod and for two, and a mixed cart test (build + reel + apparel). Shipping comes off the Custom Rod Build line only, Build Options is not physical
- Research and set up tax collection (which states, what is taxable, custom builds vs in-stock). Record answers in `how-to-notes.md` **and** in both guides
- Contact Page business info: phone, location, hours once Chris sends them

**Waiting on client** (full detail and the questions to ask are in `open-items.md`)
- Hero image options, more reviews (one per series)
- Seafoam and Titanium Chrome blank photos. Both swatch hexes in Sanity are guesses until these arrive
- Promotions: how granular, and how often. The second answer decides whether Phase 9 gets built at all
- Free shipping threshold: the dollar number, after shipping rates are set
- Upsell A / B quote: priced at $450 / $1,200 / $1,500 for both, not yet sent

**Launch**
- Store transfer, plan selected, real payments on
- Vercel production env vars, DNS
- Confirm `middleware.js` noindex only hits preview hosts
- Full test pass incl. mobile
- Vercel analytics events on builder steps + add-to-cart

## Phase 8D: Product photo cleanup (in-stock rods)

Goal: every photo on the 57 in-stock rods gets a background-removed version on the same square canvas, so rod cards and galleries look consistent. Reels, apparel and builder images are out of scope.

**Changed Dec 18 (8D-1):** no Admin API. Shopify requires Partner ID verification to install a custom app, and Jordan is skipping that. Photos go back in through a CSV import with "Overwrite products with matching handles" instead of staged uploads.

| # | File / step | What |
|---|---|---|
| 1 | `scripts/photos/fetch.mjs` | Manifest (rollback record) from the 8C-A import CSV (55 rods) + Storefront (2 older rods). Downloads originals |
| 2 | `scripts/photos/process.py` | rembg + BiRefNet, thin-part rescue on light backgrounds, trim, 2000px square transparent WebP, edge-flush for close-ups. Mask cache |
| 3 | `scripts/photos/host-sanity.mjs` | Uploads to a throwaway dataset `photo-staging` in `vx4e4v7t`. Cleanup = delete the dataset |
| 4 | `scripts/photos/build-csv.mjs` | Handle, Title, Option1, Image Src / Position / Alt CSV. `--rollback` rebuilds the originals |
| 5 | Shopify import | 1-product test first, then all. Then the 8C-A `check-shopify-rods.mjs --manifest` check |

**Done when:** all 57 rods show the processed photos in the same order on the site, the throwaway dataset is deleted, and the rollback CSV is kept.

## Phase 9: Promotions and the free shipping bar (post-launch)

Read `docs/build/open-items.md` items 2 and 3 first. **Do not start until Chris has answered how often he expects to run promos.** A couple a year means there is nothing to build: Jordan sets up a discount and a one-off popup by hand.

| # | File / step | Purpose |
|---|---|---|
| 9.1 | Shopify admin (Jordan) | Automated collections: Ice Rods (tag `ice`), Open Water Rods (tag `open-water`), one per series only if Chris wants single-series promos. Publish each to the Cj Custom Rods Headless channel |
| 9.2 | CMS: `schemaTypes/promotion.js` | Headline, body, optional image, CTA label and link, start and end dates, active toggle, and a required field naming the matching Shopify discount |
| 9.3 | `data/queries/FETCH_ACTIVE_PROMOTION_QUERY.js` | The one active promo, filtered on dates |
| 9.4 | `components/promotions/PromoPopup.js` | Shown once per visitor per promo (localStorage on the promo id), dismissible, never on checkout |
| 9.5 | CMS: free shipping threshold field | One number on a settings doc. Must match the Shopify free shipping rate's minimum, or the cart lies |
| 9.6 | `components/cart/` free shipping bar | Compares cart subtotal to the threshold. The cart cannot see real shipping rates, so this is a plain comparison |
| 9.7 | Shopify admin (Jordan) | Free shipping rate with a minimum order price condition, sitewide |
| 9.8 | Guides | Both halves of the threshold change together. The Shopify discount is created before the Sanity promo. Into `guide-chris.md` |

**Done when:** an automatic discount on the Ice Rods collection shows up in the cart totals, the popup announces it, and the free shipping bar matches what checkout actually charges.

Use **automatic** discounts, not codes. Automatic ones already flow through `lines[].discountAllocations`, which the cart queries. A code would need `cartDiscountCodesUpdate` and a code field in the cart, neither of which is built.

## Phase 10: Cart upsells (only if sold)

Read `docs/build/open-items.md` item 4. Quoted at $450 for A, $1,200 for B, $1,500 for both. Nothing starts until they buy.

- **A, apparel in the cart drawer:** two or three apparel products, add in one tap. Rides on existing cart plumbing, no new data relationship.
- **B, series reel cross-sell:** needs a product-reference metafield on in-stock rod products **and** the same metafield at variant level on each `Custom Rod Build` variant, since that is where the series lives for a custom build. Cart-side detection has two paths: in-stock rods by product tag, builds by variant SKU or the Series line attribute. Decide what happens when the cart holds rods from more than one series.

---

## Open questions for Chris (builder)

1. Ice length upcharge, or flat?
2. Ice Reaper base price
3. Hole Hog base price: old CMS has $119; mocks show $119 and $119.99. Confirm $119
4. **Blank colors per series:** confirm the Aug changelog lists replace what's live now (table in `docs/build/old-cms-data-map.md`), and that "Pink / Green / Orange / Blue" mean Hot Pink / Neon Green / Neon Orange / Metallic Blue
5. **Grip finish names:** the old CMS only has IDs like `cork-split-7`. Names for all 28 (13 ice, 15 open water). Currently "Cork Split 1, 2, 3" style in Sanity, with old descriptions for three ice cork split grips
6. Seafoam + Titanium Chrome photos
7. Bass Casting, Musky Casting, Musky Spinning: relaunch or keep hidden?
8. Sticker: max characters, and any font or color choice?
9. Notes field on custom builds?
10. Build lead time to show customers
11. Returns policy on custom builds
12. Carry over the old in-stock rod listings into Shopify, or start fresh?
13. Contact page: phone number, location (city, state) and hours to show. Email on file is `candjcustomrods@gmail.com`; the mock's support@ address, 123-456-7890, Waupaca and 8am - 4pm are placeholders

Not builder questions, but outstanding from the Sept 2 meeting and listed in full at the end of `docs/build/open-items.md`: Shippo cost and real shipping costs, the free shipping threshold number, promo granularity, promo frequency, and yes or no on the cart upsells.

## Open questions for Alyssa

Questions 1 to 4 were answered by the Phase 6A decisions (not confirmed by Alyssa, but built and in use):

1. ~~Rod image swap with blank color~~: fixed series photo
2. ~~Mobile layout~~: single-column stacking with a sticky bottom bar (8C-B does the mobile pass)
3. ~~Builder title~~: plain series name
4. ~~Coming-soon card~~: no link
5. Thread color warm / cool / neutral split: still open. Send the prototype file, or the list from it. The 35 / 23 / 5 split in Sanity is a fitted guess

Chris's Dec 7 change log (the "Ice Reaper" and "Carbon Crush" items) answers builder questions 2 and 3 only for the in-stock side. See `open-items.md` item 6.

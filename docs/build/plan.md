# C&J Custom Rods: Finish Plan + Rod Builder Build

**Last updated:** Dec 22, 2026 (L3B done)
**How this runs:** one phase per Claude Code session in VS Code, following `CLAUDE.md` at the repo root: read the docs, give the rundown, work on a phase branch, write a handoff to `docs/build/handoffs/`, update the tracker below.

**Decisions locked Nov 17:**
- **Custom rods check out through the regular Cart API, not draft orders.** Supersedes the draft-order plan in the older reference docs (technical overview, Shopify build reference sections 4 and 7, wireframe builder annotation, Sept 2 consolidated handoff section 7).
- From Phase 2 on, Claude Code edits the repos directly on a branch per phase. Jordan reviews, pushes and merges. Phases 0 and 1 ran in claude.ai with copy and paste.

Design reference for the builder UI: `docs/build/design-notes.md` + `docs/build/design/` (all three of Alyssa's screens).
Old v1 CMS structure and migration mapping: `docs/build/old-cms-data-map.md` (required reading for Phases 3 and 4).
Everything the Sept 2 client meeting left open (shipping, free shipping threshold, promotions, cart upsells): `docs/build/open-items.md` (required reading for Phases L5, 9 and 10).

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
| 8D-alt | Rod photo blend fix: `mix-blend-multiply` on rod cards and the rod gallery instead of background removal (photo cleanup 8D-1/8D-2 parked, 8D-1 branch not merged) | 8C-B2 | Done (Jordan checks in the browser) | `handoffs/phase-08d-alt-blend.md` |
| 8B-3 | Launch: Shopify tax and shipping, reel toggles, launch checklist, analytics events | 8C-B | Superseded by the Launch track (L1A to L5). Items mapped in "Launch track" below | |
| L0 | Launch track planning (this plan section) | 8D-alt | Done | none (planning only, see the Launch track section) |
| L1A | Housekeeping and in-stock tools: CMS deploy check, inStockStatus comingSoon removal, removal contact sheet and delete list (Jordan deletes by hand), inventory audit from a product export CSV, 19-item reconcile | L0 + product export CSV + sanity deploy status | Done in code (Jordan: send Chris the contact sheet, delete after he confirms, set the 2 test-quantity rods to 1, `sanity deploy`, run `in-stock-live --confirm`) | `handoffs/phase-l1a-instock-tools.md` |
| L1B | Stock states: no Coming soon, empty series state, availableForSale only, newest-first sort, sold page, sold rods in the cart | L1A | Done (browser checklist passed Dec 22; Jordan pushes and merges) | `handoffs/phase-l1b-stock-states.md` |
| L2 | Auto-remove on sale: Shopify webhook route with HMAC, cache tags, Flow recipe and webhook docs | L1B | Done (live tests passed Dec 22 on `c-and-j.latzwebdesign.com`: webhooks, Flow, sold, restock, reel and shirt not archived) | `handoffs/phase-l2-auto-remove.md` |
| L3A | Launch prep: site URL, sitemap and robots, metadata and OG, 404, old-site redirects | L2 + old URL list | Done on `phase-l3a-seo-redirects` (not merged). Dynamic-route 404s render in the browser: accepted for launch | `handoffs/phase-l3a-seo-redirects.md` |
| L3B | Cleanup, Lighthouse and accessibility pass, analytics events, final review checklist for Chris | L3A | Done on `phase-l3b-quality-pass` (not merged). Jordan: fill the UPDATE BEFORE SENDING lines in the checklist, do the L5 tax, shipping and weights first | `handoffs/phase-l3b-quality-pass-1.md`, `handoffs/phase-l3b-quality-pass-2.md` |
| L4 | Final review fixes (Chris's notes) | L3B + Chris's notes | Not started | |
| L5 | Launch cutover: production checklist, smoke test, final docs and Chris handoff | L4 | Not started | |
| 9 | Promotions (automated collections + Sanity promo + popup) and the free shipping bar | L5 + client answers | Not started, see `open-items.md` | |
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

Split into three sessions: **8B-1** contact form (done; as built the route stayed in `pages/api/submitContactForm.js` and the email logo is `seoSettings.emailLogo`), **8B-2** docs and guides (done), **8B-3** Shopify research, launch checklist and analytics (**superseded Dec 21 by the Launch track below**; every 8B-3 item is mapped there, so the 8B-3 bullets in this section are history only). Two preview sessions, **8C-A** and **8C-B**, run first (below). `HIDE_EMPTY_STOCK_MESSAGING` stays on until the rod catalog is loaded.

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

## Launch track (L1A to L5)

Planned Dec 21, 2026 from Chris's Dec 19 and 20 replies. Replaces 8B-3. Phases 9 and 10 stay post-launch.

**What changed with Chris's replies**
- Every in-stock rod is one of a kind (quantity always 1). Sold rods come off the site automatically: at 0 inventory `availableForSale` goes false and the site drops the rod (L1B on the next revalidate, L2 within seconds through the webhook). A Shopify Flow also archives it (installed on the transfer store, see L2.4).
- "Coming soon" goes away on the in-stock side. Every series page is always reachable and shows an empty state when it has no rods. Builder Coming soon (`builderStatus`, Ice Reaper) stays until Chris gives a base price.
- Ice Reaper and Walleye Spinning have no in-stock listings yet. Chris will send some.
- Done in the CMS by Chris or Jordan already: builder blanks limited per series, "Panger" changed to "Hog Whip" in the Carbon Crush copy, Eyece Commander series image swapped, Titanium Chrome close-up and Seafoam photo added.
- Reels: Jordan loads them in Shopify.
- Chris's removal list, numbered per series "top, left to right" as the site showed them: Carbon Crush #1, 3, 8, 9, 10, 12, 25, 28. Eyece Commander: all. Hole Hog: all except #3. Hog Whip: all. Open water Panfish #2, #3. Open water Bass #3, #4, #8.

**Findings from the repo (Dec 21)**
- The three CMS schema files (`contactForm.js` inquiryType, `globalCta.js` customCtaBanner, `seoSettings.js` emailLogo) are already committed in `../cms` (`d94f4f2`, Dec 18). Only the deploy needs confirming. `status-2026-12-18.md` is stale on this.
- `HIDE_EMPTY_STOCK_MESSAGING` is already gone from the code.
- The series grid order comes from `getProductsByTagQuery` (`utils/shopify/getProductsByTagQuery.js`): `products(first: 50, query)` with no `sortKey`. Chris's numbering follows that order.
- The cart already queries `merchandise.availableForSale`; nothing uses it yet.
- **No Admin API.** A custom app can't be installed on the client transfer store, so there is no Admin token. Scripts use the Storefront token only. Anything that writes to Shopify (deletes, inventory fixes) Jordan does by hand in Shopify admin or the bulk editor, from lists the scripts produce.

**Shared rules for every L phase**
- One phase per session, per `CLAUDE.md`: rundown first, branch `phase-l1a-instock-tools` (etc.) from `master`, same branch name in `../cms` when touched, handoff `handoffs/phase-l1a-instock-tools.md` (etc.), tracker updated.
- Jordan does every dashboard step (Shopify admin, Flow, Sanity Studio, Vercel) and handles Chris. Code phases list those steps as **Jordan actions** in the handoff and never do them.
- No script writes to Shopify. Scripts that change Sanity default to a dry run and need an explicit `--confirm`. Claude never runs a destructive or writing command: Jordan runs it, or it runs only with his OK in that session.
- Scripts load env with `node --env-file=.env.local` and never print tokens.

**Where the 8B-3 items went**
| 8B-3 item | Goes to |
|---|---|
| Shopify tax and shipping setup, real weights on rods and Custom Rod Build variants | L5 checklist as Jordan actions. Do them before L4 so Chris's review sees real checkout totals (the L3B handoff reminds Jordan) |
| Reel metafield Storefront toggles | L5 Jordan action (Jordan is loading reels) |
| Launch checklist | L5 (`docs/build/launch-checklist.md`) |
| Analytics events (builder steps, add to cart) | L3B |
| `middleware.js` noindex check | L5 |
| Contact page phone, hours, location | L1A reconcile list |
| Send Chris the shipping recommendation | L1A reconcile list (Jordan action) |
| Order handling, fulfillment, tracking docs | L5 Chris handoff |
| 57 vs 55 imported listings | Moot after the L1A contact sheet, which shows the real count |
| `HIDE_EMPTY_STOCK_MESSAGING` | Already removed |

### L1A: Housekeeping and in-stock tools

**Goal:** confirm the CMS is deployed, give Jordan a numbered contact sheet that matches what Chris saw, a delete list he works through by hand, and an inventory audit he fixes in the bulk editor. Storefront token only, no Admin API.

**Needed from Jordan first**
- A Shopify product export CSV (all products, all fields) saved to `scripts/input/products_export.csv`.
- Whether `sanity deploy` has been run since Dec 18.

**Tasks**
| # | File / step | What |
|---|---|---|
| L1A.1 | `../cms/schemaTypes/rodSeries.js` + a patch command in the CMS migration script | Remove `comingSoon` from `inStockStatus` options (live / hidden). Dry-run-first command patches any `inStockStatus: comingSoon` doc (Walleye Spinning, Ice Reaper) to `live`. One `sanity deploy` after (ask first, Jordan runs). `builderStatus` untouched |
| L1A.2 | `scripts/instock/removal-list.json` | Chris's list as data: series slug plus numbers, `all` or `allExcept`. Confirm the slugs for "open water Panfish" and "Bass" with Jordan |
| L1A.3 | `scripts/instock/contact-sheet.mjs` | For each non-hidden series, call the same `getProductsByTagQuery` the series page uses (same query string, same `first`, no extra sort), number 1..n in that order. Writes `scripts/output/contact-sheet.html` (photo, title, handle, number, REMOVE marked in red) and `scripts/output/delete-list.md`: per series, number, product title, handle, and a Shopify admin search link for each (product search by handle or title) so Jordan can delete them by hand after Chris confirms. Numbering reflects the catalog today; if it changed since Chris looked, the photos are the check |
| L1A.4 | `scripts/instock/inventory-audit.mjs` | Reads `scripts/input/products_export.csv` (read only, no API). Rows are grouped by Handle (the export repeats the handle on image rows, so only rows with variant data count). In-stock rods only: Tags include `ice` or `open-water`, builder helpers excluded (tag `builder`, `Custom Rod Build`, `Build Options`). Flags every rod where `Variant Inventory Tracker` isn't `shopify`, `Variant Inventory Qty` isn't 1, or `Variant Inventory Policy` is `continue`. Rods at 0 get their own section (sold or not restocked, never raised by default). Writes `scripts/output/inventory-audit.md` with title, handle and what's wrong, so Jordan can fix them in the bulk editor. Read the real column names from the CSV header before coding |
| L1A.5 | `.gitignore` | `/scripts/input/` is ignored (added in L0, next to `/scripts/output/`). Confirm before saving the export. The export holds the whole catalog and never gets committed |
| L1A.6 | `docs/build/open-items.md` (new item 7) | Reconcile the 19-item "Confirm with Chris" list from `handoffs/phase-08c-b2-preview-push.md` against Chris's Dec 19 and 20 replies: resolved, partly resolved, still open. Include the contact page phone and hours and the shipping recommendation |
| L1A.7 | Housekeeping | List `stash@{0}` (blend-wip) and the unmerged `phase-08d-photo-cleanup` branch for Jordan. Don't drop or delete |

**Files likely touched:** `scripts/instock/*` (new), `.gitignore`, `../cms/schemaTypes/rodSeries.js`, the CMS migration script, `docs/build/open-items.md`, `docs/build/how-to-notes.md`.

**Done when:** the contact sheet opens with photos and the right REMOVE marks, `delete-list.md` matches Chris's list with a working admin link per rod, the audit report is written from the CSV (including the rods-at-0 section), the reconcile list is written, `scripts/input/` is gitignored, and the CMS branch is ready to deploy.

**Jordan actions:** send Chris the contact sheet, delete the rods on `delete-list.md` by hand in Shopify admin after he confirms (permanent), fix the flagged rods in the bulk editor, `sanity deploy`, run the CMS patch command.

**As built:** all seven tasks done on `phase-l1a-instock-tools` in both repos. Contact sheet: 57 rods across 8 visible series, 30 marked to remove, order stable across runs. Audit: 57 rods, 2 flagged (Hole Hog #3 and Panfish Spinning #1 at quantity 4, Jordan's test quantities, he sets them to 1), none at 0. Reconcile in `open-items.md` item 7: 9 resolved, 3 partly, 7 open. The CMS patch command is `in-stock-live` (dry run by default, `--confirm` writes, drafts included). Extra: the `builder-defaults` lead time default now says 4 to 5 weeks, and `in-stock-status` no longer maps Ice Reaper to Coming soon. Details in `handoffs/phase-l1a-instock-tools.md`.

### L1B: Stock states (frontend)

**Goal:** every live series page is always reachable, only available rods show, in a stable newest-first order, sold rods get a friendly sold page, and a sold rod in a cart can't break checkout.

**Needed from Jordan first:** L1A merged, the removals done in Shopify, and the CMS patch run (the frontend will treat a leftover `comingSoon` as live anyway).

**Tasks**
| # | File / step | What |
|---|---|---|
| L1B.1 | `FETCH_SERIES_LANDING_PAGE_QUERY.js`, `FETCH_IN_STOCK_RODS_PAGE_QUERY.js`, `FETCH_ALL_RODSERIES_QUERY.js`, `RodsBySeriesSection.js`, `WaterTypeBadge.js` | Remove the in-stock Coming soon state. Landing query only excludes `hidden`. Every series card links. An empty series shows no price and a "None available right now" badge. Delete the dead `WaterTypeToggle` (it references an undefined `TOGGLE_OPTIONS`). Drop the badge's `comingSoon` prop if nothing else uses it |
| L1B.2 | `app/shop/rods/[slug]/page.js` (+ `SeriesEmptyState.js` if needed) | Empty series: "None available right now, check back soon" plus a custom-build CTA. Reuse `CallToAction` / `customCtaBanner` if it fits |
| L1B.3 | Series grid, `AllRodsSection`, `FeaturedProduct.js` (check) | Only `availableForSale` rods render. Starting price uses available rods only |
| L1B.4 | `utils/shopify/getProductsByTagQuery.js`, `utils/shopify/getProductsByCollection.js` | Fixed newest-first order: `sortKey: CREATED_AT, reverse: true` on the products query, `sortKey: CREATED, reverse: true` on the in-stock rods collection (reels and apparel keep their order unless Jordan says otherwise). Chris's numbering is no longer needed after the L1A removals |
| L1B.5 | `app/shop/rods/[slug]/not-found.js` + the page | Sold page. Copy: "This rod has sold or is no longer available" (unknown handles land here too), link to In-Stock Rods, CTA to build a custom rod. `notFound()` when the slug is neither a series nor a product, or the product has `availableForSale: false` (the gap before Flow archives it, or the normal state while Flow isn't installed). 404 status, `robots: { index: false }`. The site-wide `app/not-found.js` stays for everything else |
| L1B.6 | `CartLineItem.js`, `CartDrawer.js`, `lib/cart/cartHelpers.js` | A line whose `merchandise.availableForSale` is false, or that comes back without merchandise, shows "No longer available" with only a remove button. Checkout is disabled with a short note until it is removed. Check how Shopify returns an archived product's line and handle both shapes. Build lines untouched |
| L1B.7 | `docs/build/guide-chris.md` | How sold rods leave the site, and that new rods show first |
| L1B.8 | Checks | `npm run lint`, `npm run build`, browser check list for Jordan |

**Done when:** a series with no rods shows the empty state, unavailable rods are in no grid, grids are newest first, a made-up or archived rod handle shows the sold page with a 404 status, and a cart holding a sold rod flags it and blocks checkout until it is removed.

**As built:** all eight tasks on `phase-l1b-stock-states` (frontend only). Rod grids filter availability in the Shopify query, sort newest first with `reverse: true` (without it both sort keys are oldest first, checked on real data), and fetch up to 250 (`ROD_LIST_OPTIONS`; the old 50 was cutting the All Rods grid at 50 of 57). Reels and apparel unchanged. The empty state links to the series builder only when its `builderStatus` is live. Sold page checked on a production build: 404, one `noindex`, and a Shopify error gives a 500, not the sold page. Cart refetches on open and before checkout. Extras: `WaterTypeBadge.js` deleted, `shopifyFetch` throws on non-OK status, home featured product falls back to the newest available rod, read-only `cart-line-check.mjs`. Every dynamic-route 404 renders on the client (`__next_error__`), which predates L1B; carried to L3A. After Jordan's browser test: the sold cart line is more visible (alert color token, badge, top notice, subtotal hidden while a sold line is in the cart), the sold page got section spacing, and the cart refresh has a 5 second timeout that never blocks checkout. Real sold-line shape: Shopify keeps the line with full data and `availableForSale: false`, even after archiving. Details in `handoffs/phase-l1b-stock-states.md`.

### L2: Auto-remove on sale

**Goal:** when a rod sells, it leaves every page within seconds instead of on the next revalidate.

**Needed from Jordan first:** nothing to build. To test on a preview, Vercel deployment protection may block Shopify's calls: give a bypass, or test on an unprotected branch alias.

**Tasks**
| # | File / step | What |
|---|---|---|
| L2.1 | `utils/shopify/shopifyFetch.js` + the three catalog helpers | Add a `tags` option. `getProductsByTagQuery`, `getProductsByCollection` and `getProductByHandle` tag `shopify-catalog`. Cart and builder calls stay `no-store` |
| L2.2 | `app/api/shopify-webhook/route.js` | Node runtime. Raw body via `req.text()`, HMAC-SHA256 base64 against `X-Shopify-Hmac-Sha256` with `crypto.timingSafeEqual`, 401 on mismatch. On `products/update`, `products/delete` and `inventory_levels/update`: `revalidateTag('shopify-catalog')`, `revalidatePath('/shop/rods', 'layout')` and `revalidatePath('/')`. Whole-catalog invalidation on purpose: inventory payloads carry no handle and the catalog is small. Return 200 fast |
| L2.3 | Env var | `SHOPIFY_WEBHOOK_SECRET`, local and Vercel (Jordan sets) |
| L2.4 | Flow recipe (docs, Jordan builds it) | **Flow may not install on the client transfer store.** If it can't, the Flow setup moves to right after the store transfer in L5. Until then sold rods still drop off the site through `availableForSale` (L1B) and this webhook (`inventory_levels/update` fires at 0); they just aren't archived in Shopify. First read the real tags, product types and collections of the two helper products (`Custom Rod Build`, `Build Options`), reels and apparel, so the exclusions match Shopify. Then write it out exactly. **Trigger:** "Product variant inventory quantity changed". Inventory hitting 0 only, never "order paid". **Condition (all must be true):** variant inventory quantity is 0 or less; product tags include `ice` or `open-water`; product tags do not include `builder`; product is not `Custom Rod Build` or `Build Options` (by ID or title); product is not a reel or apparel (by product type or collection). **Action:** "Archive product". Archiving a helper product would break builder checkout, which is why the exclusions are explicit even though the helpers are untracked |
| L2.5 | `docs/build/guide-jordan.md`, `docs/build/how-to-notes.md`, handoff | The Flow recipe above. The three webhooks to add in Shopify admin (Settings > Notifications > Webhooks, JSON, URL `https://<domain>/api/shopify-webhook`) and where the signing secret is shown. Tests: (1) set a rod to 0, it drops off within seconds (and Flow archives it, if installed); restore it (unarchive, set Active, re-check the Headless channel publish). (2) Set a reel and an apparel item to 0: they are **not** archived. Set them back. (3) A helper product is never touched |

**Done when:** a signed test payload triggers the revalidation, a bad signature gets 401, the build passes, and the docs give Jordan every click, including the Flow and its reel and apparel no-archive test (run now if Flow installs, else in L5).

**As built:** branch `phase-l2-auto-remove`. `shopifyFetch` tags every cached read `shopify-catalog` by default (`SHOPIFY_CATALOG_TAG`), so the three catalog helpers and the builder's cached prices need no edits. The route checks the HMAC, then on any valid event (topic ignored on purpose) runs `revalidateTag('shopify-catalog')` and `revalidatePath('/', 'layout')`: every page, not only `/shop/rods` and `/`. **One refresh per event:** a delayed second pass in `after()` was built and dropped, because Next 15.5 skips a repeat refresh of the same tag inside one request (logged, cleared nothing; tested). Fallback in the handoff if live restocks lag. Next is 15.5.23, so single-argument `revalidateTag` is right. `scripts/webhook-test.mjs` sends one signed and three bad requests, with an optional `VERCEL_PROTECTION_BYPASS`. Webhooks go to `https://c-and-j.latzwebdesign.com/api/shopify-webhook` (Production). **Flow changed from the recipe above:** trigger "Product variant out of stock" (tracked products only, 1+ to 0), action "Update product status" to Archived (there is no "Archive product" action), conditions on status ACTIVE, `totalInventory` <= 0, tags `ice`/`open-water`, no `builder` tag, the two helper IDs, and not in the `reels` or `apparel` collections; product type is not used (2 rods and all reels and apparel have none). Flow installed on the transfer store, so its build and the no-archive tests happen now. Full recipe, setup order, live tests and cutover: `guide-jordan.md` section 9. Details in `handoffs/phase-l2-auto-remove.md`. **Live (Dec 22):** four webhooks on API version 2026-10, all test notifications accepted; Flow on with all 7 conditions; sold rod left quickly and was archived, restock came back quickly (no fallback needed), reel and shirt at 0 not archived, helpers untouched and a custom build reaches checkout.

### L3A: Launch prep, SEO and redirects

**Goal:** the site is right for the real domain, and old candjcustomrods.com URLs land somewhere useful.

**Needed from Jordan first:** the old URL list (old `sitemap.xml` or a Search Console export) saved to `docs/build/launch/old-urls.txt` (one URL per line, or the raw export). The production domain.

**Tasks**
| # | File / step | What |
|---|---|---|
| L3A.1 | `app/layout.js`, `utils/seo/buildPageMetadata.js`, grep for hardcoded domains | `NEXT_PUBLIC_SITE_URL` everywhere, `metadataBase` set, no `latzwebdesign.com` fallback. Pick one source between the env var and Sanity `seoSettings.siteUrl` |
| L3A.2 | `app/sitemap.js` + `app/robots.js` (or `next-sitemap.config.js`) | Sitemap lists series, available in-stock rods, reels and apparel, and sold rods drop out. Preferred: replace `next-sitemap` with Next's built-in files (ask before uninstalling the package, drop `postbuild`). Fallback: `additionalPaths` in `next-sitemap.config.js` |
| L3A.3 | Metadata and OG | Every route has a title, description and OG image. Product pages use the Shopify image. The rods `[slug]` metadata is only a title today |
| L3A.4 | `app/not-found.js` | Restyle the site-wide 404 to match the site. Also (from L1B): `notFound()` in the dynamic routes (`/shop/rods/[slug]`, reels, apparel, builder) returns a 404 whose body is rendered on the client (`<html id="__next_error__">`). Find out why (Next 15.5 streaming, `draftMode()` in `fetchContent`, or the layout) and get the sold page and other 404s server-rendered if it's cheap. Status and `noindex` are already right |
| L3A.5 | `data/redirects/oldSiteRedirects.js` + `next.config.js` `redirects()` | 301s from old series, product and page URLs to the best new match (old slugs in `old-cms-data-map.md`). Old rod URLs with no listing go to their series page |
| L3A.6 | `docs/build/launch/redirect-map.md` | Every mapping, plus every old URL with no match |

**Done when:** the build and `/sitemap.xml` use the real domain, the sitemap holds the dynamic routes, and every old URL in the list redirects or is in the no-match list.

**As built:** all tasks on `phase-l3a-seo-redirects` (frontend only, two sessions). Site URL is the code constant `SITE_URL` (`utils/seo/siteDefaults.js`), no `NEXT_PUBLIC_SITE_URL`; Sanity `seoSettings.siteUrl` isn't read. Middleware noindexes every host except `candjcustomrods.com`. `next-sitemap` replaced by Next's `app/sitemap.js` and `app/robots.js`. Every route has a title, description, canonical and OG image; the home title runs the Sanity title through the template (`isRoot`), so the brand shows once. Organization JSON-LD: name "C & J Custom Rods", alternateName "C and J Custom Rods" and "C&J Custom Rods" (code constants). Site 404 restyled. Dynamic-route 404s (sold page, unknown reel, apparel, builder) still render in the browser: Next 15.5 behavior, status and noindex correct, **accepted for launch** (recheck after a Next upgrade). Redirects in `data/redirects/oldSiteRedirects.mjs` (308, one hop), guarded by a first-segment allowlist that fails the build. Old ice and open water pages go to `/shop/rods` and `/shop/custom`: no ice-only or open-water-only pages. Old-site text saved to `docs/build/launch/old-seo-baseline.md` with a gap list. Map and tests: `docs/build/launch/redirect-map.md`.

### L3B: Cleanup, quality pass, review checklist

**Goal:** no dev leftovers, a clean Lighthouse and accessibility pass on the key pages, analytics on the builder, and a checklist Chris can follow.

**Needed from Jordan first:** OK to run Lighthouse via `npx` (no install) against `npm run build && npm start`.

**Tasks**
| # | File / step | What |
|---|---|---|
| L3B.1 | Dead code and flags | `data/set-up/SanitySetup.js`, `data/set-up/SEOSetup.js`, unused `ButtonLink` kits, `SKIP_BLEND_FOR_WHITE_BLANKS` (keep or inline, ask), stray TODOs, unused imports. Lint clean, including the old `ApparelProductDetail.js` warning |
| L3B.2 | Lighthouse and accessibility | Home, a series page, a product page, the builder, the cart drawer. Fix contrast, labels, alt text, focus states, heading order, image sizes. Before and after scores in the handoff |
| L3B.3 | Analytics events (from 8B-3) | Builder step completed, build added to cart, in-stock add to cart, checkout click. `track()` from `@vercel/analytics`, same naming style as the nav events |
| L3B.4 | `docs/build/final-review-checklist.md` | Plain-language checklist for Chris covering every page and flow: home, In-Stock Rods, each series, a product, the sold page, reels, apparel, builder (ice and open water), cart, checkout with a test order, contact form, about, reviews, mobile. One checkbox per thing to look at, a notes line each |
| L3B.6 | `app/error.js` (from L1B) | Branded error page with a retry button (`reset()`), matching the site. Shopify failures now return Next's plain 500 (on purpose: an outage must never show the sold page). After adding it: curl a made-up `/shop/rods/` handle against `npm run build && npm start` and confirm it still returns a real 404 with the sold page, and that a forced Shopify failure (bogus Storefront token, as in the L1B handoff) returns 500 with the new page |
| L3B.7 | `utils/shopify/shopifyFetch.js` timeout (from L1B) | A sensible timeout on server-side Shopify calls (around 8 to 10 seconds, `AbortSignal.timeout`), so a hung request fails into the error page instead of running to the function limit. A timeout must throw, never read as "no product". Check it doesn't break the `next: { revalidate }` data cache (test a cached catalog read before and after). Cart calls are covered on the client already (5 second refresh timeout, L1B) |
| L3B.5 | Handoff reminder | Jordan does the L5 Shopify tax, shipping and weight setup before sending the checklist, so checkout totals are real |

**Done when:** lint and build are clean, scores are recorded, events fire in dev, the checklist is ready to send, the branded error page shows on a forced Shopify failure while the sold page still returns 404, and server Shopify calls time out.

**As built:** all tasks on `phase-l3b-quality-pass` (two sessions, frontend only). 8s Shopify timeout, `app/error.js` and `app/global-error.js`, cart failures inline with a re-read, dead code removed. Four `track()` events (see `architecture.md`, Cart). Checklist at `docs/build/final-review-checklist.md`. Accessibility 86 to 89 before, 95 to 98 after; heading order and brand-color contrast left for Jordan (design). Details and scores in the session 2 handoff.

### L4: Final review fixes

**Goal:** buffer phase for Chris's final review notes.

**Needed from Jordan first:** Chris's notes, pasted at the start of the session.

**Tasks:** sort the notes into code fixes, content changes in Studio or Shopify (Jordan actions) and questions. Confirm the list with Jordan, fix in order, commit per group. If the list won't fit one session, stop at a clean point and continue in L4b.

**Done when:** every note is fixed, handed to Jordan as an action, or recorded as open.

### L5: Launch cutover

**Goal:** go live and prove it works.

**Needed from Jordan first:** launch date, DNS access for the domain, store transfer status.

**Tasks**
| # | File / step | What |
|---|---|---|
| L5.1 | `docs/build/launch-checklist.md` | Every item marked **Jordan** or **Claude**: Vercel production env vars (Shopify Storefront token, `SHOPIFY_WEBHOOK_SECRET`, Sanity, Resend, `CLIENT_EMAIL`); domain and DNS; Shopify webhooks: all four repointed to the main production domain (the one that doesn't redirect) **before** `c-and-j.latzwebdesign.com` is redirected or removed, then `scripts/webhook-test.mjs` against it (`guide-jordan.md` section 9, Cutover); after the transfer: Flow still installed and On, webhooks still listed, the signing secret still equals `SHOPIFY_WEBHOOK_SECRET`; Bogus Gateway off and real payments on; store transfer and plan; tax and shipping set up and tested (`open-items.md` item 1); real product weights; reel metafield Storefront toggles; contact form from-address off the Latz Web Design domain; `curl -I https://candjcustomrods.com` shows no `X-Robots-Tag` (middleware noindexes every other host); old URLs redirect on the live domain (spot-check `docs/build/launch/redirect-map.md`); Shopify webhooks on the apex `https://candjcustomrods.com`, not www; Sanity CORS for the domain; sitemap submitted in Search Console |
| L5.2 | Post-launch smoke test | Real order for an in-stock rod and a custom build, refund both. The sold rod drops off (webhook, and Flow archives it). Contact form arrives. A sample of redirects. Sitemap and robots on the real domain |
| L5.3 | Final docs | `guide-chris.md`: adding an in-stock rod (quantity 1, tracked, continue selling off, tags, Headless channel), what happens when one sells, tax and shipping as Jordan set them, order handling. `guide-jordan.md`, `architecture.md`. A handoff for Chris |

**Done when:** the checklist is complete, the smoke test passes on production, and the guides are final.

---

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

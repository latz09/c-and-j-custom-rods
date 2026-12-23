# How-to notes (raw material for the guides)

Running notes for the how-to guide on how the whole system works. Phase 8B-2 turned these into `guide-jordan.md` (technical) and `guide-chris.md` (plain language, no code). **Anything added here after 8B-2 (including the tax and shipping answers from 8B-3) must also be copied into those guides.** Every phase adds to this file whenever something needs explaining to Jordan or Chris. Tag each note **[Jordan]**, **[Chris]** or **[Both]** so the split is easy later.

---

## Shopify: the builder helper products

### What they are and why they exist [Both]
Custom rods check out through the normal Shopify cart, the same as a reel or a shirt. Shopify needs a real product with a real price to charge for, and a custom rod has thousands of possible combinations. So two hidden helper products carry the money:

- **Custom Rod Build**: the base price of the rod. One variant per series.
- **Build Options**: the add-ons total (application, grip, accent thread, sticker). One variant per $5 step.

When a customer adds a build, the website adds one Custom Rod Build line and one Build Options line to the cart. The price the customer pays comes from these products in Shopify, not from the website. The website never sends a price. The full spec (blank, threads, grip, length, sticker text) travels with the order as line item properties, so it shows on the order in Shopify admin.

### How they are set up [Both]
**Custom Rod Build**
- One variant per series. Price = that series' base price.
- The variant **SKU must equal the series slug exactly**: `hole-hog`, `hog-whip`, `panfish-carbon` (Carbon Crush uses `panfish-carbon`), `eyece-commander`, `bass-spinning`, `walleye-spinning`, `panfish-spinning`. Ice Reaper (`ice-reaper`) is not there yet.

**Build Options**
- Variants from $5 to $90 in $5 steps (18 variants). Not physical (no shipping on this line).

**Both products**
- Inventory tracking off.
- Tax on.
- Tag: `builder`.
- In no collection.
- Published only to the **Cj Custom Rods Headless** sales channel.

### How Chris changes a base price [Chris]
In Shopify admin, open **Custom Rod Build**, find the series' variant and edit its price. Save. The "Starting at" price on the website and the price charged at checkout both follow within about a minute. Do not touch the SKU.

Add-on prices (grips, accent, sticker, application upcharges) are not in Shopify. They are in Sanity (Builder Page pricing rules and each series' applications). Those totals must be a multiple of $5 and at most $90, or the website refuses the build. See below.

### How to add a new series to the builder [Both]
1. **Shopify:** add a variant to Custom Rod Build. Price = base price. SKU = the series slug exactly.
2. **Sanity:** the series doc (`rodSeries`) needs its Rod Builder fields filled in (blank colors, applications for open water, card blurb, image) and `builderStatus` set. Use `live` to show it, `comingSoon` for a card with no link.
3. Check the series page at `/shop/custom/<slug>` and add a build to the cart.

A series set to `live` in Sanity with no matching SKU in Shopify shows no "Starting at" price and cannot be added to the cart.

### How to bring Ice Reaper live [Both]
1. Decide the base price.
2. Shopify: add a variant to Custom Rod Build with price = base price and SKU `ice-reaper`.
3. Sanity: on the Ice Reaper series doc, fill in its blank colors and card blurb, then switch `builderStatus` from `comingSoon` to `live`.

### What breaks if someone edits them wrong [Both]
| Edit | What happens |
|---|---|
| SKU changed, mistyped or removed on a Custom Rod Build variant | That series loses its "Starting at" price and its builds cannot be added to the cart |
| Series slug in Sanity changed without changing the SKU (or the reverse) | Same as above. They must match exactly |
| Inventory tracking turned on | Builds can sell out and stop being added. Leave it off |
| A product unpublished from the Headless channel | The website gets nothing back for it. Prices vanish and the add to cart fails. Both must stay published |
| A Build Options amount deleted | Any build whose add-ons total is that amount fails. All 18 amounts from $5 to $90 are needed |
| A Build Options variant priced differently from its amount | The customer is charged the wrong add-on total. Variant price must be the amount |
| Either product deleted | Every custom build fails. Recreating it gives new IDs, and the handles must stay `custom-rod-build` and `build-options` |
| Product handle changed | The website cannot find it. Keep the handles as they are |

### They must never be shown or collected [Both]
Never put either product in a collection, and never publish them to the Online Store or any other channel. They are not products for sale on their own. If one shows up on the storefront, a customer could buy a bare base price or add-on amount with no spec.

### Notes for Jordan [Jordan]
- The code reads the products by handle (`custom-rod-build`, `build-options`) in `utils/shopify/getBuilderProducts.js`. Base variants are matched by SKU, option variants by price.
- Checked against live Shopify on Nov 20, 2026: both products came back, 7 base variants, 18 option variants, all available. Base prices at that time: Hole Hog $119, Hog Whip $119, Carbon Crush $124.99, Eyece Commander $129.99, Bass Spinning $229.99, Walleye Spinning $234.99, Panfish Spinning $219.99.
- Deviation from the plan: Build Options is not physical (plan said requires shipping on both). Shipping is charged on the base line.

---

## Research still needed: tax, shipping and the rest of the Shopify side [Both]
Jordan and Chris need to research and set up how Shopify handles these for C&J before launch. Not done yet, and the guide should cover each once answered:
- **Tax:** how to turn on and configure tax collection (which states or regions, tax rates, what counts as taxable). Tax is on for the helper products, but the store-level tax settings are not set up for real selling yet.
- **Shipping:** how shipping rates get calculated at checkout (flat rate, weight based, carrier calculated, free over a threshold). Custom rods and in-stock rods likely need different rules. The Shippo vs. Shopify native comparison is still owed (also in Phase 8).
- **Build Options and shipping:** Build Options is not physical, so shipping must come entirely from the Custom Rod Build line. Check shipping rates look right for a build, and decide the package weight on each Custom Rod Build variant.
- **Mixed carts:** how a cart with a custom rod plus a reel or apparel is taxed and shipped.
- **Payments and going live:** the store transfer, payment provider, and moving off Bogus Gateway.
- **Order handling:** how Chris reads the build specs on an order, and how orders get fulfilled and tracked.
- **Lead time and returns:** what to tell customers about build time and returns on custom rods (open questions 10 and 11).

Phase 8 turns the answers into steps in the guides.

---

## How a custom build looks in the cart and on the order (Phase 7)

### What the customer sees [Chris]
In the cart a custom rod shows as one item, "Custom <series>", with its specs listed (length or application, blank color, thread colors, grip, sticker text) and one price. The quantity buttons and Remove change the whole build. Behind the scenes it is two Shopify lines (the base price and the add-ons), but the customer never sees them separately.

### What Chris sees on an order [Chris]
In Shopify admin, an order with a custom rod has a Custom Rod Build line carrying the base price and a Build Options line carrying the add-ons total (no Build Options line if there were no add-ons). Both lines list the same specs under their properties: Series, Length or Application, Blank Color, Primary Thread, Accent Thread, Grip, Sticker Text. Use either line to build the rod. The Build Options line is only there for the money.

### How it works [Jordan]
- `addBuildToCart` in `app/actions/builder.js` is a server action. The browser sends only its picks. The server fetches the Sanity catalog, the pricing rules and the Shopify helper products fresh, validates, prices, then adds both lines with the same `_buildId` (a random id, hidden because it starts with an underscore).
- The cart drawer groups lines by `_buildId` (`groupCartLines`) and renders `CartBuildItem` for each group. Quantity and remove go through `updateCartLinesAction`, so both lines always move together.
- Shared cart cookie and add-or-create logic is in `lib/cart/cartServer.js`.
- If Shopify returns no base price for a series, the builder hides the total and disables Add to cart rather than showing the add-ons alone.
- A client could still call the plain add-to-cart action with a bare Custom Rod Build variant and no specs. They would pay its base price, so it is a data problem, not a price problem, but a guard is easy if it ever matters.

---

## For Chris: trying the preview (Phase 8A) [Chris]

Jordan will send you a link to a preview of the new site. It is a work in progress, so here is what to try and what is not done yet. Nothing you do on it is real: no card is charged and no rod is built.

### What is ready to try
- **Shop:** In-Stock Rods, Reels and Apparel. Open products, pick sizes or colors, add to cart.
- **Cart:** the cart button in the top bar opens the cart. Change quantities, remove items, check the subtotal.
- **Custom Build:** pick ice or open water, pick a series, then build a rod (blank, threads, grip, sticker). The total updates as you pick. Add it to the cart and it shows as one item with all its choices listed.
- **Checkout:** press Checkout in the cart. It is a test checkout, so use the **Bogus Gateway**. Card number **1** (just the digit 1), any name, any future expiry date, any 3 digit security code. That completes a fake order. Try it with a custom rod, an in-stock rod, a reel and a shirt in the same cart.

### What is not done yet (on purpose)
- **Contact form:** the Contact page has a "form coming soon" card. The email address is listed in the business info beside it.
- **Ice Reaper:** shows as Coming Soon in the builder until the price and photos are final.
- **In-stock rods:** only a few rods are loaded so far. Open water in-stock series are empty and hidden for now.
- **Real payments, shipping rates and tax:** not set up. Totals at checkout may not match what you will charge.
- **Contact details:** the phone number on the Contact page is a placeholder until you send the real one. Page text and the privacy policy are still first drafts.
- **Final domain:** this is a temporary address and is hidden from Google.

### If you see a password page
The test store is locked while it is being built, so you may land on a page asking for a password, most likely when you press Checkout. It is not part of the final site and customers will never see it. Enter the store password Jordan sends you, press Enter, and you will be taken on to checkout. The browser remembers it for a while, so you should only see it once. If it keeps coming back, tell Jordan.

### What helps most
Tell Jordan anything that looks wrong, confusing or unfinished, on a phone and on a computer. A screenshot with a note on what you expected is perfect.

### Notes for Jordan on the above [Jordan]
- The password page behavior is written from general Shopify behavior, not tested. Confirm where it actually appears (storefront password vs. checkout) and fix that section, and send Chris the real password, before the link goes out.
- Bogus Gateway card "1" is Shopify's documented test card for the Bogus Gateway.

---

## Builder data in Sanity (Phase 4)

### Where everything lives [Both]
The builder's options are all in Sanity Studio, in the **Rod Builder** folder:
- **Blank Colors** (14): name, swatch color and the blank photo.
- **Thread Colors** (63): name, code, swatch color and which dropdown it appears in (warm, cool or neutral).
- **Grips** (28, 13 ice and 15 open water): material, style, finish name and photo.
- **Builder Page**: page copy and the **Pricing Rules** tab (ice lengths, grip prices, accent price, sticker price).

Each series (**Rod Series**) has its own Rod Builder tab: which blank colors it offers, its card blurb, its image and, for open water, its applications. Base prices are not in Sanity. They are on the Custom Rod Build product in Shopify.

### A series has two visibility settings, and they are separate [Both]
- **Builder Status** (Rod Builder tab): controls the custom rod builder. Live shows it and lets people build. Coming soon shows a card with no link. Hidden removes it from the builder.
- **In-Stock Rods Status** (main fields): controls the In-Stock Rods pages only. Live shows the series card and its page. Coming soon shows a card with no link. Hidden removes the card and the series page stops working (shows "not found").

Use them independently. A series can be live in the builder and hidden from in-stock, which is how Bass Casting, Musky Casting and Musky Spinning are set up right now (hidden in both until they relaunch). Ice Reaper is Coming soon in both. If In-Stock Rods Status is left empty, the series counts as live.

### How Chris changes grip names, blank colors and thread colors [Chris]
- **Grip names:** open Rod Builder, Grips, pick a grip and edit **Finish Name**. This is the name that shows in the build summary and on the order. For now the names are "Cork Split 1", "Cork Split 2" and so on. Three ice cork split grips use the old short descriptions as names ("Light and dark brown" and similar).
- **Blank swatch colors:** edit **Swatch Hex** on the blank color. Most were picked automatically from the photo, so a swatch can look slightly off. Seafoam and Titanium Chrome have no photo yet, so their colors are guesses. Upload a photo and fix the color when you have them.
- **Thread dropdown groups:** edit **Picker Group** on each thread color (warm, cool or neutral). These were assigned automatically from the color, so a few may look wrong, such as Concrete and Rain Cloud in cool, or Neon Green and Spring Green in warm. Change any that don't look right.
- **Card blurbs:** every live series has a short blurb drafted from the old descriptions. Edit them on the series' Rod Builder tab. Ice Reaper's is a placeholder.

### What was guessed in the migration [Both]
- Thread groups (warm, cool, neutral): fitted to the expected 35 / 23 / 5 split from the colors alone, not from a real list.
- Seafoam and Titanium Chrome swatch colors: no photos.
- Which blank colors each series offers: taken from the August changelog lists, not what was live on the old site. Chris still has to confirm.
- Hog Whip, Ice Reaper and Carbon Crush's "Pink, Green, Orange, Blue" are assumed to mean Hot Pink, Neon Green, Neon Orange and Metallic Blue.

### Old site data migration [Jordan]
- Script: `scripts/migrate-builder-data.mjs` in the CMS repo. Commands: `generate`, `patch-series`, `pricing`, `create-series`, `blurbs`, `in-stock-status`. Most take `--dry-run`. Needs Node 22.12 or newer and `SANITY_WRITE_TOKEN` in `cms/.env.local`.
- It only ever reads the types it migrates. The old export holds customer orders and contact submissions and none of that was imported.
- **Do not re-run `generate` plus the dataset import after Chris starts editing in Studio.** The import uses fixed IDs and `--replace`, so it overwrites any edits to those 105 documents. The other commands only set specific fields, but `patch-series` overwrites each series' builder status, blank list, applications and image, so don't re-run that either.
- Backup taken before any write: `cj-export/backups/vx4e4v7t-production-pre-phase4-2026-11-18.tar.gz`. Restore with `sanity datasets import`.
- The old export extracted for the migration is in `cj-export/extracted-full/`, outside both repos.
- Carbon Crush is still `panfish-carbon` as the slug. The slug has to match the Shopify product tag and the Custom Rod Build SKU, so rename only the display name.
- The three hidden series have `order` 101 to 103. The other series have no order value, so their card order is arbitrary until order is set on each series in Studio.
- Grip upcharges are in Pricing Rules by water type, material and style, not on each grip. EVA straight is $0 (included).

---

## Contact form (Phase 8B-1)

### Where contact info comes from [Both]
- **Contact page** (Studio, Contact Page, Business Info tab): email, phone, location and hours shown on /contact. Empty fields are hidden.
- **SEO Settings** (Studio): its own phone, email and address, used for search engine data and the contact form emails. Keep it in step with the contact page.

### How the form works [Jordan]
- The form posts to pages/api/submitContactForm.js, which emails CLIENT_EMAIL through Resend (Reply-To is the person who filled it in) and saves the submission in Sanity as a Contact Form document.
- Fields, labels and email copy are in utils/email-configuration/client-config/clientConfig.js. Adding a field there adds it to the form, the email and the Sanity write. Add it to schemaTypes/contactForm.js too or Sanity drops it.
- The email logo is the Email Logo image on SEO Settings. With none set, the email header shows the business name as text.
- Auto-response to the customer is off (features.autoResponseEmail). It is a paid add-on.
- Emails send from forms@mail.latzwebdesign.com. Change it in the route if C&J gets its own sending domain.

### Seeing form submissions [Chris]
Every message is emailed to the business address and also saved in Studio under Contact Form.

---

## In-stock catalog load (Phase 8C-A)

### How in-stock card prices work [Both]
- A series card's "Starting at" is the lowest variant price among that series' in-stock products in Shopify. There is no price typed into Sanity. To change it, change the product price in Shopify. A series with no products shows no price.
- The Custom Rod Build base price (builder cards) is separate. In-stock and builder prices for the same series can differ, so change both if Chris wants them to match.

### Loading rods in bulk [Jordan]
- `scripts/build-instock-import.mjs` makes a draft-only Shopify CSV from the old listings. `scripts/check-shopify-rods.mjs` audits what is live and verifies an import. Steps are in `handoffs/phase-08c-a-preview-push.md`.
- A CSV import with the overwrite box ticked replaces any product with the same handle. Leave it unticked.
- A CSV cannot publish to the Headless channel. Do that in the admin afterwards, then run the verify check.
- Run the import before the old Sanity project is deleted: product photos load from its CDN.

### Renaming a series [Jordan]
- Change the display name in Sanity (Rod Series, Series Name) only. The Series Tag and the Custom Rod Build SKU keep the old slug. Carbon Crush is `panfish-carbon`. `rename-series` in the CMS migration script does it from the command line.

## Builder defaults and empty series (Phase 8C-B1)

### Series cards on In-Stock Rods [Both]
- Replaced in L1B, see "Stock states" below. Every live series card links; an empty one says "None available right now".

### Lead time, returns and sticker length [Chris]
- In Studio, Shop, Custom Rod Builder: Builder Copy has the lead time note and the returns note (both show under the builder options). Pricing Rules has the sticker max characters (default 20). Publish after editing.
- The Returns Note field appears in Studio only after `sanity deploy` [Jordan].
- `builder-defaults` in the CMS migration script writes these three to Sanity. It overwrites them, so run it only once.

## Rod photo blend (Phase 8D-alt)

### Why white photo backgrounds don't show as boxes [Jordan]
Rod images on the in-stock cards (`RodCard`) and the rod product gallery (`ProductGallery`, main image and thumbnails) use `mix-blend-mode: multiply`, so white photo backgrounds take on the gradient behind them. Settings live in `components/sections/in-stock-rods/rodImageBlend.js`. Things that break it if edited:
- **The gradient boxes need `bg-light` under the gradient.** The gradient's middle stop is transparent, and the desktop gallery sits in a sticky wrapper (its own stacking context), so without an opaque color the photo shows a lighter box.
- **In the gallery the blend sits on the `motion.div`, not the `<img>`.** Framer's opacity and drag transform make that div a stacking context, which would cut a blend on the img off from the gradient.
- **Never multiply on a dark background.** Glow images (alt text containing "glow") get the dark background and no blend. Add "glow" to the alt text of any new glow photo.
- `ProductGallery` is shared with apparel. Blend is off unless `blend` is passed (only `RodProductDetail` passes it). Reels and builder images are not blended.
- The home page featured product (`FeaturedProduct`) blends too. Its gradient goes dark at the bottom, so the bottom of the photo darkens a little.
- Both series cards blend too: the builder's `SeriesCard` and the local `SeriesCard` in `RodsBySeriesSection`.
- White blanks blend too (checked Dec 18). `SKIP_BLEND_FOR_WHITE_BLANKS` turns that off.

### Editing photos in Shopify [Chris]
Use "Color background" with white, never transparent. Shopify stores the edit as a JPG and a transparent JPG turns black. Already in `guide-chris.md`, Product photos.

## In-stock tools and the end of in-stock Coming soon (Phase L1A)

### In-Stock Rods Status is now Live or Hidden [Both]
- Coming soon is gone from In-Stock Rods Status in Studio (after `sanity deploy`). A live series with no rods will show a "none available right now" state instead (built in L1B). Until L1B merges, the site still shows the old Coming soon card for an empty series.
- Builder Status still has Coming soon. Ice Reaper stays Coming soon in the builder until Chris sends its base price.
- `node scripts/migrate-builder-data.mjs in-stock-live` (CMS repo) lists every series still on Coming soon. It writes nothing unless you add `--confirm`. It also catches drafts, because publishing an old draft would bring Coming soon back. [Jordan]

### Contact sheet and delete list [Jordan]
- `node --env-file=.env.local scripts/instock/contact-sheet.mjs` (read only) numbers each series' rods in the exact order the series page shows them and marks the rods on `scripts/instock/removal-list.json`. Writes `scripts/output/contact-sheet.html` (for Chris) and `scripts/output/delete-list.md` (admin link per rod).
- The numbers are only true for the catalog on the day it runs. Shopify returns the series grid in its own default order (no sort), so adding or deleting rods shifts them. Rerun it before using an old sheet. After L1B the grid is newest first and this numbering is no longer needed.
- Deleting in Shopify is permanent. Only delete after Chris confirms the sheet.

### Inventory audit [Jordan]
- `node scripts/instock/inventory-audit.mjs` reads `scripts/input/products_export.csv` (Shopify admin > Products > Export, all products, all fields). No API. Writes `scripts/output/inventory-audit.md`: rods that are not tracked, not quantity 1, or set to keep selling at 0, plus rods at 0.
- `scripts/input/` and `scripts/output/` are gitignored. The export is the whole catalog: never commit it.
- Run the contact sheet first so the audit can mark rods that are about to be deleted.

### One of a kind rods [Both]
- Every in-stock rod should be: inventory tracked, quantity 1, "Continue selling when out of stock" off. That is what makes a sold rod hit 0 and drop off the site. A rod left at a higher quantity keeps selling.

## Stock states (Phase L1B)

### What a sold rod does on the site [Both]
- At 0 inventory Shopify sets `availableForSale` false. Every rod grid asks Shopify for available rods only, so a sold rod leaves the series page, In-Stock Rods and the home page featured slot on the next refresh: up to about 70 seconds (Shopify data is cached 60 seconds, pages 10). L2's webhook will make it near instant.
- Its own page shows the sold page ("This rod has sold or is no longer available") with a 404 status and `noindex`. Unknown handles get the same page.
- Setting it back to 1 brings it back on the same timing. Nothing is deleted on the site side.
- A Shopify outage or error shows the error page (500), never the sold page, so a rod that is for sale is never shown as sold. [Jordan]

### Empty series [Both]
- A live series with no available rods still links from In-Stock Rods ("None available right now" badge, no price). Its page shows "None available right now, check back soon" and a build button.
- The build button goes to that series' builder only when its Builder Status is Live. Otherwise (Ice Reaper today) it goes to the main builder page. A leftover In-Stock `comingSoon` is treated as live.

### Order of rods [Both]
- Every rod grid is newest first (Shopify created date). Reels and apparel keep Shopify's collection order.
- Rod grids fetch up to 250 per call (the Storefront max). Before L1B the All Rods grid stopped at 50 of 57. If a series or the in-stock collection ever passes 250, the server log warns "grid is cut off". [Jordan]

### Home page featured product [Both]
- If the rod picked in Studio (Home, Featured Product) is sold or gone, the home page features the newest available in-stock rod instead. The eyebrow text from Studio stays, so keep it generic ("Featured rod", not a rod name). If no rod is available at all, the section is left out.

### Sold rods in the cart [Both]
- The cart refetches from Shopify each time it opens and again when Checkout is pressed. A sold rod line shows "No longer available" with only Remove, and Checkout is disabled with a note until it is removed. Custom build lines are never flagged (the helper products are untracked). If Shopify doesn't answer within 5 seconds, or errors, Checkout goes ahead with the cart on screen: Shopify checkout itself won't sell a sold-out rod, so a slow or failed check never traps a customer. [Both]
- `node --env-file=.env.local scripts/instock/cart-line-check.mjs "<cart id>"` (read only) prints what Shopify returns for each line. The cart id is the `cj_cart_id` cookie. [Jordan]
- What Shopify returns for a sold rod's line (checked Dec 22): the line stays in the cart with full product data, `availableForSale: false` and `quantityAvailable: 0`, even after the product is archived. That flag is what the drawer reads. The subtotal is hidden while such a line is in the cart. [Jordan]

### (Updated in L2) Timing [Both]
- Since L2 the webhook clears the cache on every Shopify product or inventory change, so a sold rod leaves within seconds. The 70 second figure above is now the fallback if a webhook is missed.

### All dynamic 404s render on the client [Jordan] (accepted for launch, see L3A below)
- Any `notFound()` from a dynamic route (`/shop/rods/[slug]`, reels, apparel, builder) returns 404 with `<html id="__next_error__">`: the body is filled in by JavaScript, not in the server HTML. Status and `noindex` are correct. Plain unknown URLs (no route) render on the server. Not caused by L1B; for L3A's 404 work.

## Auto-remove on sale (Phase L2)

### What happens when a rod sells [Both]
- Shopify sets the rod to 0 and tells the website right away (a webhook). The rod leaves its series page, All Rods and the home page featured slot within about 15 seconds. Its own page becomes the sold page.
- A Shopify automation (Flow, "Archive sold in-stock rods") also archives it, so it leaves the active product list in Shopify. Only rods: anything tagged `ice` or `open-water`, never the two builder helpers, reels or apparel.
- The site doesn't rely on Flow to hide a sold rod. If Flow is off, the rod still leaves the site; it just stays Active at 0 in Shopify.

### Putting a rod back up [Both]
- Canceling or refunding an order does **not** bring the rod back, even if the refund restocks it. By hand: open the rod, set Status to Active, quantity 1, check Headless under Sales channels, Save. It's back on the site within about a minute.

### How the webhook works [Jordan]
- `app/api/shopify-webhook/route.js`. Four Shopify admin webhooks (Inventory level update, Product update, Product creation, Product deletion) post to it. It checks Shopify's signature against `SHOPIFY_WEBHOOK_SECRET` and rejects anything unsigned or wrong with 401.
- It ignores the topic: any valid event clears all Shopify data (`shopify-catalog` tag) and every page. An inventory event names an inventory item, not a rod, and without the Admin API we can't look the rod up. The catalog is small, so clearing everything is cheap.
- One refresh per event. A delayed second refresh was built and dropped: Next 15.5 ignores a repeat refresh of the same tag inside one request (it logged but cleared nothing, tested). If restocks are slow in the live test, the fallback is in the L2 handoff.
- Test any time: `node --env-file=.env.local scripts/webhook-test.mjs [base URL]` (add `VERCEL_PROTECTION_BYPASS=...` for a protected preview). The signed request really clears the cache; harmless on the live site.
- Setup, Flow recipe, live tests and the cutover steps: `guide-jordan.md` section 9.

### Cutover [Jordan]
- Repoint all four webhooks to the main production domain (the one that doesn't redirect) **before** `c-and-j.latzwebdesign.com` is redirected or removed. Shopify doesn't follow redirects.
- After the store transfer, check Flow is still on and the webhook secret hasn't changed.

## Launch SEO and redirects (Phase L3A)

### Site address [Jordan]
- The site's public address is one code constant: `SITE_URL` in `utils/seo/siteDefaults.js` (`https://candjcustomrods.com`). Canonicals, `og:url`, JSON-LD, the sitemap and robots all build from it. No env var, on purpose: a wrong env var would break every canonical.
- Sanity `seoSettings` > Site URL is **not read** by the site. Changing it does nothing.
- The brand names in the Google business data (Organization JSON-LD) are code constants in the same file: "C & J Custom Rods", plus "C and J Custom Rods" and "C&J Custom Rods" as alternate names.

### Which hosts get indexed [Jordan]
- `middleware.js` sends `X-Robots-Tag: noindex, nofollow` on every host except `candjcustomrods.com`: localhost, previews, `*.vercel.app`, `c-and-j.latzwebdesign.com`, and www until Vercel redirects it. Nothing to switch off at launch.
- Check after launch: `curl -I https://candjcustomrods.com` must show no `X-Robots-Tag`.

### Sitemap [Both]
- `/sitemap.xml` updates itself: series that are live, builder series that are live, rods for sale, reels and apparel. A sold rod drops out within seconds (the Shopify webhook). Hidden or Coming Soon series stay out. Nothing to maintain in Sanity.

### Page titles and descriptions [Chris]
- Each page's title and description come from its SEO fields in Sanity. If the title is empty, the site uses a built-in title (for example "In-Stock Rods"), and " | C & J Custom Rods" is added automatically: don't type the brand name into page titles.
- The default description (Sanity SEO Settings) shows on pages with no description of their own, like the 404 page.
- Rod, reel and apparel pages take their title, description and image from Shopify. Series pages take them from the series in Sanity.

### Old site links [Both]
- Old candjcustomrods.com links (old series pages, old rod pages, Who We Are, Feedback, Get in Touch) forward to the matching new page. Old rod pages go to their series page. The full list is `docs/build/launch/redirect-map.md`.
- [Jordan] Rules live in `data/redirects/oldSiteRedirects.mjs`. The build fails on purpose if a rule starts with anything other than `shop-rods`, `who-we-are`, `feedback` or `get-in-touch`, so a redirect can never catch a live page or the Shopify webhook. To add a rule for another old path, add its first segment to `ALLOWED_FIRST_SEGMENTS`.

### Sold page and other 404s [Jordan]
- Dynamic 404s (a sold rod, an unknown reel, apparel or builder page) render in the browser, not in the server HTML. Status 404 and noindex are correct. Accepted for launch: a Next 15.5 behavior. Recheck after a Next upgrade. Unknown plain URLs (`/anything`) render on the server.
- A for-sale rod should never show the sold page because of a Shopify problem: an error, timeout or throttled answer throws and shows the error page. Only a clean Shopify answer with no product shows the sold page. If you test locally after archiving and restoring a rod, delete `.next` first: an old cached "sold" answer can show once.

## L3B: errors, cart failures, analytics, review checklist

### When Shopify or Sanity is down [Both]
- A page that can't load shows "Something went wrong" with a Try again button. Shopify calls give up after 8 seconds. A sold rod's page still shows the sold page only when Shopify answers cleanly with no product, never during an outage.
- If the whole site layout can't load (Sanity down), a plain "Something went wrong" page shows with no menu. Try again reloads it once Sanity is back.

### Cart messages [Both]
- If an add to cart times out, the customer sees "Could not add to cart. Please open your cart to check before trying again." (or the build version). The add may still have gone through, so the cart re-reads itself after 1.5 seconds and again when opened. Nothing is retried automatically.
- If a customer adds the same custom build twice, they get two builds in the cart. That's on purpose (a second identical rod is a real order); they can remove one in the cart.
- Quantity changes and removals that fail say "Could not update your cart. Please try again." Trying again is safe.

### Analytics events [Jordan]
- Four custom events: builder step completed, build added, in-stock rod added, checkout click. Names and properties are in `architecture.md` (Cart). They show in Vercel, Analytics, Events, but **only on Pro**. On Hobby they're sent and dropped. Check them after the move to Pro.
- Never add a property with customer-typed text (sticker text, contact form) to an event.
- Locally, `npm run dev` logs every event to the browser console (`[Vercel Web Analytics] [event] ...`). The Vercel analytics script 404s on localhost; that's expected.

### Final review checklist [Jordan]
- `docs/build/final-review-checklist.md`. Fill every UPDATE BEFORE SENDING line (preview link, shipping and tax, store password, Ice Reaper builder status), then delete the note at the top before sending to Chris.
- The Shopify store password is on, so checkout stops at a password page. It can't be turned off on a client transfer store before the transfer, so Chris needs the password: fill it in on the checklist before sending (never in the repo). Check the test payment gateway (card number 1) is on.

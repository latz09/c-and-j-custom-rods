# C&J Custom Rods: Technical Guide (Jordan)

How the system fits together and how to operate it. For the full code map see `architecture.md`. For plain-language steps for Chris see `guide-chris.md`.

## 1. The system in one minute

- **Sanity** holds all copy, SEO, series and the builder catalog (blanks, threads, grips, applications, pricing rules).
- **Shopify** holds in-stock products, base prices, add-on amounts, carts and checkout.
- **Next.js on Vercel** reads both and renders. Pages revalidate every 10 seconds (Sanity) and 60 seconds (Shopify catalog). Cart and builder calls are never cached.

Where each thing is edited:

| Thing | Where |
|---|---|
| Page copy, SEO, contact info | Sanity Studio |
| Series visibility, card blurbs, blank lists, applications | Sanity, Rod Series |
| Blank, thread and grip names and swatches | Sanity, Rod Builder folder |
| Grip, accent, sticker prices, ice lengths | Sanity, Builder Page, Pricing Rules |
| Base price of a custom rod | Shopify, product Custom Rod Build, variant price |
| In-stock rod, reel and apparel products | Shopify |

## 2. How custom rods get paid for

Two hidden Shopify products carry the money.

**Custom Rod Build** (handle `custom-rod-build`): one variant per series. Price = base price. **SKU = series slug exactly.** SKUs today: `hole-hog`, `hog-whip`, `panfish-carbon` (Carbon Crush), `eyece-commander`, `bass-spinning`, `walleye-spinning`, `panfish-spinning`. `ice-reaper` is not added yet.

**Build Options** (handle `build-options`): 18 variants, $5 to $90 in $5 steps. Not physical (no shipping on this line). Matched by price, so the variant price must equal its amount.

Both products: inventory tracking off, tax on, tag `builder`, in no collection, published only to the **Cj Custom Rods Headless** channel.

When a customer adds a build, `addBuildToCart` (`app/actions/builder.js`) validates every pick against Sanity, computes the add-on total from the pricing rules, and adds two cart lines (base, then options if the add-on total is above $0) sharing a hidden `_buildId` and the same specs as line item properties. The browser sends only its picks. The price is always the Shopify variant price.

Add-on total rules: the sum of application upcharge (open water), grip upcharge, accent ($10 today) and sticker ($10 today) must be a multiple of $5 and at most $90. If a Pricing Rules edit breaks that, builds with that total fail validation and users see "This combination cannot be ordered yet" or a validation message.

## 3. Common operations

### Add a series to the builder
1. Shopify: add a variant to Custom Rod Build. Price = base price. SKU = series slug.
2. Sanity: fill the series' Rod Builder tab (blank colors, applications for open water, card blurb, image). Set `builderStatus` to `live` (full) or `comingSoon` (card, no link).
3. Check `/shop/custom/<slug>` and add a build to the cart.

A `live` series with no matching SKU shows no "Starting at" and cannot be added to the cart.

### Bring Ice Reaper live
1. Get the base price from Chris (open question 2).
2. Shopify: add a variant with that price and SKU `ice-reaper`.
3. Sanity: fill blank colors and card blurb, set `builderStatus` to `live`. Also set `inStockStatus` when the in-stock series should show.

### Change a base price
Edit the variant price in Custom Rod Build. Both "Starting at" and the charge follow within about a minute.

### Series visibility
Two separate fields on `rodSeries`:
- `builderStatus` (Rod Builder tab): the builder.
- `inStockStatus` (main fields): the In-Stock Rods pages. Hidden removes the card and the series page returns 404. Empty counts as live.
- `inStockStatus` options are Live and Hidden only since L1A (Coming soon removed; an empty live series gets an empty state from L1B). `builderStatus` keeps Coming soon.

Bass Casting, Musky Casting and Musky Spinning are hidden in both until relaunched (open question 7). They exist to hold their 21 applications.

### Add a contact form field
Add it to `clientConfig.formFields` in `utils/email-configuration/client-config/clientConfig.js` (form, email and Sanity write follow), then add it to `schemaTypes/contactForm.js` in the CMS repo or Sanity drops it. Run `sanity deploy` afterward.

### Change the email logo or business name in emails
Studio, SEO Settings: Email Logo and Site Name. No logo means the header shows the name as text.

## 4. What breaks if edited wrong

| Edit | Result |
|---|---|
| SKU on a Custom Rod Build variant changed, mistyped or removed | That series loses "Starting at" and cannot be added to the cart |
| Series slug changed in Sanity without the SKU (or reverse) | Same. They must match exactly. Series slug also must match the Shopify product tag for in-stock rods |
| Inventory tracking turned on for a helper product | Builds can sell out and stop being added |
| Helper product unpublished from the Headless channel | Prices vanish and add to cart fails (Storefront returns `null`) |
| A Build Options amount deleted | Any build with that add-on total fails. All 18 amounts are needed |
| A Build Options variant priced differently from its amount | Customer is charged the wrong add-on total |
| Either helper product deleted | Every custom build fails. Handles must stay `custom-rod-build` and `build-options` |
| Product handle changed | The site cannot find it |
| A helper product put in a collection or published to another channel | It becomes buyable on its own. Never do this |
| Pricing rules edited so add-ons are not multiples of $5 or exceed $90 | Builds fail validation |
| `builder` tag removed from a helper product, or a helper tagged `ice` / `open-water` | Weakens the Flow's helper exclusions (the ID conditions still hold). Archiving a helper breaks every custom build |
| A new rod added without an `ice` or `open-water` tag | It never shows in a rod grid, and Flow won't archive it when it sells |
| Shopify webhook secret and `SHOPIFY_WEBHOOK_SECRET` differ | Every webhook gets 401; sold rods drop off on the 60 second cache instead of within seconds |
| Webhook URL on a host that redirects | Shopify doesn't follow it; same as above |

## 5. Sanity data and the migration

- Catalog: 63 threads, 14 blanks, 28 grips (13 ice, 15 open water), 42 applications across 6 open water series.
- Migration script: `scripts/migrate-builder-data.mjs` in the CMS repo. Commands: `generate`, `patch-series`, `pricing`, `create-series`, `blurbs`, `in-stock-status`. Most take `--dry-run`. Needs Node 22.12+ and `SANITY_WRITE_TOKEN` in `cms/.env.local`.
- **Do not re-run `generate` plus the dataset import after Chris starts editing.** The import uses fixed IDs and `--replace`, so it overwrites edits to those 105 docs. `patch-series` overwrites each series' builder status, blank list, applications and image, so do not re-run it either.
- Backup taken before any write: `cj-export/backups/vx4e4v7t-production-pre-phase4-2026-11-18.tar.gz`. Restore with `sanity datasets import`.
- The old export is extracted at `cj-export/extracted-full/`. It holds customer orders and contact submissions, none of which were imported. Never import it whole.
- Grip upcharges are by water type, material and style in Pricing Rules, not on each grip. EVA straight is $0.
- Series have no `order` value except the three hidden ones (101 to 103), so card order is arbitrary until set in Studio.
- Carbon Crush keeps the slug `panfish-carbon`. Rename the display name only.
- Guessed in migration: thread picker groups (fitted to 35 / 23 / 5), Seafoam and Titanium Chrome hex values, blank lists per series (from the August changelog), "Pink / Green / Orange / Blue" read as Hot Pink / Neon Green / Neon Orange / Metallic Blue.

## 6. Checks

- `npm run lint` and `npm run build` before any merge.
- `node scripts/check-builder.mjs`: logic checks against the live dataset (30 of 30 at Phase 5). It reads Sanity, so it needs the env file.
- Shopify check from Nov 20, 2026: both helper products returned, 7 base variants, 18 option variants, all available. Base prices then: Hole Hog $119, Hog Whip $119, Carbon Crush $124.99, Eyece Commander $129.99, Bass Spinning $229.99, Walleye Spinning $234.99, Panfish Spinning $219.99.
- In-stock tools (L1A, details in `how-to-notes.md`): `node --env-file=.env.local scripts/instock/contact-sheet.mjs` (numbered contact sheet and delete list, read only) and `node scripts/instock/inventory-audit.mjs` (reads the product export CSV in `scripts/input/`). Output goes to `scripts/output/`, both folders gitignored.
- Order properties on an order: Series, Length or Application, Blank Color, Primary Thread, Accent Thread, Grip, Sticker Text, hidden `_buildId`. Both lines carry them.

## 7. Contact form

Posts to `pages/api/submitContactForm.js`: emails `CLIENT_EMAIL` through Resend (Reply-To = submitter) and saves a Contact Form doc in Sanity. Auto-response is off (`features.autoResponseEmail`, a paid add-on). From-address `forms@mail.latzwebdesign.com` is a Latz Web Design domain, so revisit at launch.

Contact info lives in two places that must stay in step: Contact Page, Business Info tab (shown on `/contact`; empty fields are hidden) and SEO Settings (structured data and emails).

## 8. Deploys and environments

- Branch per phase, merge to `master` (frontend) and `main` (CMS). Vercel builds a preview per branch.
- `middleware.js` adds noindex on `*.vercel.app` and `*.latzwebdesign.com`. A custom domain is indexable. Confirm this on the launch checklist.
- CMS schema changes need `sanity deploy` from the CMS repo (Jordan). The Studio CMS guide button reads `cmsGuideUrl=""` in `cms/sanity.config.jsx`. Set it once the CMS guide has a home.
- Env var names are in `architecture.md` section 9.

## 9. Sold rods: webhook and Flow (L2)

Two separate pieces, and either one alone keeps a sold rod off the site:
- **Webhook** (code, `app/api/shopify-webhook/route.js`): Shopify calls it on any product or inventory change. It clears the Shopify cache and every page, so a sold rod leaves the grids, its page and the featured slot within seconds, and a restocked rod comes back. Without it the same happens on the 60 second cache.
- **Flow** (Shopify admin, no code): archives a rod when it sells, so Chris's active product list stays clean. The site doesn't need it to hide a sold rod.

Setup values:
- Webhook URL: `https://c-and-j.latzwebdesign.com/api/shopify-webhook` (Vercel Production, Standard Protection; Shopify needs no bypass on that domain).
- `SHOPIFY_WEBHOOK_SECRET` in `.env.local` and Vercel (Preview and Production), equal to the secret shown on Shopify's Webhooks page.
- The store has one location. Flow is installed on the transfer store.

### Setup, in this order
1. **Local.** `npm run build`, then `npm start`. In a second terminal: `node --env-file=.env.local scripts/webhook-test.mjs`. Expect four PASS lines: 200 for the signed request, 401 for wrong secret, changed body and no signature. The `npm start` terminal shows one `[shopify-webhook] cleared shopify-catalog and all pages` line.
2. **Branch preview.** Push the branch and wait for the Vercel preview. Previews sit behind Standard Protection, so the script needs a bypass: Vercel > Project > Settings > Deployment Protection > Protection Bypass for Automation > create a secret. Then, in Git Bash:
   `VERCEL_PROTECTION_BYPASS=<bypass secret> node --env-file=.env.local scripts/webhook-test.mjs https://<branch-preview-url>`
   Four PASS lines. A 500 on the signed request means `SHOPIFY_WEBHOOK_SECRET` isn't in Vercel's Preview environment. Log line: Vercel > the deployment > Logs, search `shopify-webhook`.
3. **Merge and deploy.** Merge into `master`. When the production deploy is live: `node --env-file=.env.local scripts/webhook-test.mjs https://c-and-j.latzwebdesign.com` (no bypass). Four PASS lines.
4. **Create the webhooks.** Shopify admin > Settings > Notifications > Webhooks (bottom of the page) > Create webhook. Four times, one per event:
   | Event | Format | URL | Webhook API version |
   |---|---|---|---|
   | Inventory level update | JSON | `https://c-and-j.latzwebdesign.com/api/shopify-webhook` | the newest listed |
   | Product update | JSON | same | same |
   | Product creation | JSON | same | same |
   | Product deletion | JSON | same | same |
   The page says "Your webhooks will be signed with ..." under the list. That value must equal `SHOPIFY_WEBHOOK_SECRET`. On each webhook, use **Send test notification** and check Vercel production logs for a `cleared shopify-catalog` line with that topic. A `401` in the logs means the secrets don't match.
5. **Build the Flow** (recipe below).
6. **Run the live tests** (below).

### Flow recipe: "Archive sold in-stock rods"
Shopify admin > Apps > Flow > Create workflow.

**Trigger:** Product variant out of stock. It fires when a variant goes from 1 or more to 0 or less, only on products with inventory tracking on. The two helper products are untracked, so they never fire it.

**Condition:** one Check if block, all of these joined with **AND**. Pick each field from the field picker; paths are as the picker shows them, starting at `productVariant / product`. If `totalInventory` or `status` isn't offered under that name, stop and check with Claude rather than substituting another field.
| # | Field | Operator | Value | Why |
|---|---|---|---|---|
| 1 | `productVariant / product / status` | is equal to | `ACTIVE` (Active) | Never re-runs on an already archived product; no loop |
| 2 | `productVariant / product / totalInventory` | less than or equal to | `0` | Whole product at 0 across all locations and variants |
| 3 | `productVariant / product / tags` | **At least one of**: tag is equal to `ice` **OR** tag is equal to `open-water` | | Rods only. Reels, apparel and the helpers have neither tag |
| 4 | `productVariant / product / tags` | **None of**: tag is equal to `builder` | | Never the helpers. Use "None of ... is equal to", not "is not equal to" (Flow's docs: the second form is wrong for lists) |
| 5 | `productVariant / product / id` | is not equal to | `gid://shopify/Product/15494679330868` | Custom Rod Build |
| 6 | `productVariant / product / id` | is not equal to | `gid://shopify/Product/15494708985908` | Build Options |
| 7 | `productVariant / product / collections` | **None of**: handle is equal to `reels` **OR** handle is equal to `apparel` | | Belt and braces for reels and apparel |

**Then (true):** Update product status, status **Archived**.
**Otherwise (false):** nothing.

Turn the workflow on. Runs: Apps > Flow > the workflow > Recent runs (kept 14 days); a run shows which branch it took.

Checked against Shopify data on Dec 22: helpers are tagged `builder`, no type, no collection. Reels (5) and apparel (3) have no tags and no type, in the `reels` and `apparel` collections. Every rod has `ice` or `open-water`. Product type is not used because 2 rods and all reels and apparel have none.

### Live tests (after setup steps 1 to 5)
Test rod: **32" Neon Orange Carbon Crush, Olive Drab Green Thread** (`32-neon-orange-carbon-crush-olive-drab-green-thread-custom-cork-desert-tan-eva-mix-split-grip`, Carbon Crush, tag `ice`). Not Hole Hog #3: Chris is keeping it. Have Vercel production logs open, filtered to `shopify-webhook`.

1. **Before.** Open the Carbon Crush grid (`/shop/rods/panfish-carbon`), All Rods (`/shop/rods`), the rod's page and the home page. The rod is in both grids. Note whether the home page's featured product is this rod.
2. **Sold.** Shopify > Products > the rod > quantity 1 to 0 > Save. Start a timer.
   - Vercel logs: `cleared shopify-catalog and all pages (topic: inventory_levels/update)` within a few seconds.
   - Within about 15 seconds, one refresh each: the rod is gone from the Carbon Crush grid and All Rods. Its page shows the sold page, 404 in DevTools > Network.
   - Home page: if the rod was featured, another available rod is featured now. If it wasn't, just check the home page still shows an available rod.
   - Flow: Recent runs shows a run that took the true branch, and the rod's status is Archived. A second log line (`products/update`) follows from the archive.
3. **Restock.** On the rod: Unarchive (Shopify may set it to Draft), set Status to **Active**, quantity **1**, Save. Start a timer at Save. Refresh the Carbon Crush grid every 5 seconds and **record how many seconds** until the rod shows. Up to about 70 seconds is acceptable. Then check All Rods, its page loads, and it can be added to the cart (remove it after). Check Sales channels still has **Headless** ticked.
4. **Reel at 0.** Pick one reel, note its quantity, set it to 0, Save. After a minute: still **Active**, not archived. Flow Recent runs shows the false branch, or no run at all if that reel isn't inventory tracked. Set the quantity back to what it was.
5. **Shirt at 0.** Pick the Cotton T-Shirt, note every size's quantity, set **every** size to 0 (one size alone leaves stock on the product and doesn't test the tag rules), Save. After a minute: still Active, not archived, Flow false branch or no run. Put every size back.
6. **Helpers.** Custom Rod Build and Build Options are still Active, still untracked, and never show in Flow's Recent runs. Add a custom build to the cart and go to checkout (don't pay).
7. **End state.** The test rod is Active, quantity 1, Headless ticked, and on the site.

Write down for the handoff: the restock time from step 3, and the Flow branch for steps 2, 4 and 5.

**If restock is slow every time** (consistently near 60 to 70 seconds, while the sold step is fast): Shopify's search is lagging the inventory change. The fallback is a delayed second refresh sent as a separate signed request from the route to itself (details in `handoffs/phase-l2-auto-remove.md`). Not built; only if the timing matters.

### Canceled or refunded orders
Flow does not bring a rod back. If an order is canceled or refunded, the rod stays archived even if the refund restocks it to 1. By hand: open the rod, set Status **Active**, quantity **1**, check **Headless** under Sales channels, Save. The webhook puts it back on the site.

### Cutover (L5)
Do this **before** `c-and-j.latzwebdesign.com` is redirected or removed:
1. Main production domain: `https://candjcustomrods.com` (no www, decided in L3A). In Vercel, www redirects to it.
2. Shopify > Settings > Notifications > Webhooks: edit all four webhooks to `https://candjcustomrods.com/api/shopify-webhook` (never www). Shopify doesn't follow redirects, so a redirecting host would drop every event.
3. `node --env-file=.env.local scripts/webhook-test.mjs https://<main domain>`: four PASS lines. A redirect shows as a FAIL with the address it went to.
4. Send test notification on one webhook, and check the production logs.
5. Only then redirect or remove `c-and-j.latzwebdesign.com`.
6. SEO checks on the live domain: `curl -I https://candjcustomrods.com` has no `X-Robots-Tag`; `https://candjcustomrods.com/sitemap.xml` loads; spot-check a few old URLs from `docs/build/launch/redirect-map.md` (one 308, then the new page). Submit the sitemap in Search Console.

After the store transfer: check Flow is still installed and the workflow is **On**, the four webhooks are still listed, and the secret on the Webhooks page still equals `SHOPIFY_WEBHOOK_SECRET` in Vercel. If it changed, update Vercel and redeploy.

## 10. Known issues and to-dos

- Cart: a client could call the plain `addToCartAction` with a bare Custom Rod Build variant and no specs. They would pay its base price. A data problem, not a price problem. Add a guard if it matters.
- `ContactFormPlaceholder.js` is unused.
- Preview password: the Chris preview notes describe the Shopify password page from general behavior, not tested. Confirm where it appears and send Chris the password before sending a link.
- `HIDE_EMPTY_STOCK_MESSAGING` stays on until the rod catalog is loaded.
- Tax, shipping, payments and going live are Phase 8B-3 (see `how-to-notes.md`, "Research still needed").
- SEO settings `siteUrl`, privacy policy text and reviews page text are first drafts (8A loose ends).

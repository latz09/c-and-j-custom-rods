# Phase 8C-B2 Handoff: Preview push, copy + mobile pass

**Date:** 2026-12-18
**Status:** Done. Hero skipped on purpose (Jordan handles it separately).
**Next:** 8B-3 (launch: tax, shipping, reel toggles, checklist, analytics)
**Checks:** `npm run lint` passes (the one old `ApparelProductDetail.js` warning). `npm run build` passes.

## Confirm with Chris (merged from 8C-A, 8C-B1, 8C-B2, deduplicated)
**Prices and stock**
1. We set "starting at" to the lowest in-stock rod in each series, using the old listing prices (Eyece $129.99, Carbon Crush $124.99, Hog Whip $119.99). Are any in-stock rods meant to cost more than the starting price?
2. We set Hole Hog to $119.99 for the listings and the builder base. Correct?
3. We set the Hog Whip builder base to $119.99 (was $119). Correct?
4. We carried Bass Spinning ($234.99 / $239.99) and Panfish Spinning ($229.99) over at the old listing prices, above the builder base. Correct?
5. We set all 57 old in-stock listings as in stock, with their old counts and photos (up to 6). Are they all still for sale? (Only 55 were imported, see Known issues.)
6. We kept the old long product titles (for example `28" Metallic Blue Carbon Crush, Neon Pink Thread, Custom Cork Split Grip`). Correct, or does he want shorter names?
7. We renamed "Panfish Carbon" to "Carbon Crush" inside the old descriptions too. Does the wording read right?

**Series status**
8. We set Walleye Spinning to Coming soon on the in-stock page (no old listings). Correct?
9. We set Ice Reaper to Coming soon in both the builder and the in-stock page, with no price shown. Correct? What builder base price when it goes live (starting price $119.99 is on file)?
10. We set Bass Casting, Musky Casting and Musky Spinning to hidden. Correct?

**Builder**
11. We set ice rod lengths to a flat price (no upcharge for longer rods). Correct?
12. We set the blank color choices per series as they are now. Correct?
13. We set the grip names as they are now (Cork Split 1, 2, 3 style). Correct, or does he have real names?
14. We set Seafoam and Titanium Chrome swatches to a close color guess until he sends photos. Correct?
15. We set the sticker to a 20 character limit with no font choice. Correct?
16. We set no notes field on custom builds. Correct?
17. **Builder says custom rods ship in 4 to 5 weeks. Correct?** (Live value: "Most custom builds ship in 4 to 5 weeks." The 8C-B1 handoff said 2 to 3 weeks, superseded.)
18. We set the returns text to "Custom builds are made to order and are final sale. Contact us with any issues." Correct?

**Contact page (new this session)**
19. The contact page shows hours "8am - 4pm M-F" and location "Stevens Point, WI". Correct? We still need his real phone number.

## Jordan, not Chris
- Weights are blank on the imported rods. Real weights are needed for shipping (8B-3).
- Blank color text on imported rods is kept as written in the old titles (Gunmetal, Glow in the Dark), not matched to the builder's color names.
- The first paragraph of each imported description is also the short description, so it shows twice on the product page.
- Verify 5 imported rods' `rod_length` and other metafields on the product page.

## 1. Placeholder and "coming soon" copy
I read every page doc in the live Sanity dataset (public read) and searched the frontend for lorem, TODO, placeholder and "coming soon" text.

| Where | What | Action |
|---|---|---|
| Sanity `contactPage.businessInfo.phone` | **`123-456-7890`**, a client would notice. Shows on the contact page and is a live `tel:` link | **Jordan: clear the field in Studio now, or enter the real number.** I did not invent one. The field hides itself when empty |
| `components/sections/contact/ContactFormPlaceholder.js` | "Form coming soon." Dead file, nothing imported it | Deleted |
| Sanity `globalCta.tripleCtaBanner.body[0]` | "Choose from a custom built rod or shop or in-stock rods, today." (typo) | **Jordan, Studio:** "Choose a custom-built rod or shop our in-stock rods today." |
| Sanity `customBuilderPage.builderCopy.returnsNote` | Missing the final period | **Jordan, Studio:** add the period |
| Sanity `globalCta.customCtaBanner.body[0]` / `productCtaBanner.body[0]` | Trailing space, harmless. Not changed | None |
| Series cards "Coming soon", builder "Coming Soon!" | Deliberate status labels, not placeholders | None |

Everything else read as real copy (About, Apparel, Reels, Home, Reviews, nav, CTAs, testimonials). The code-side fallbacks (contact headline and subheadline) are real sentences. No Sanity writes were made, since those need Jordan's OK. Shopify product descriptions for reels and apparel were not read (no Shopify calls): worth a scroll on the preview for stray "lorem" or empty descriptions.

## 2. Mobile sweep
Method: headless Chrome emulating a phone at 390px and 320px wide, loading each page from `npm run dev` and measuring every element for horizontal overflow, plus screenshots at 390 and a 360px view of the contact page and the empty cart drawer.

Pages: home, `/shop/rods`, a rod page, `/shop/reels`, a reel page, `/shop/apparel`, an apparel page, `/shop/custom` (landing), `/shop/custom/hole-hog` (builder), contact, about, reviews, cart drawer (empty state).

Result: **no layout breaks found, no code changes needed.**
- Zero overflowing elements at 390 and 320 on every page except About, where the 13-photo gallery is an intentional horizontal scroller.
- Builder at 390: summary card, option groups, sticker field, lead time and returns notes all fit.
- Cart drawer is `w-[93%]` and the line items use `min-w-0`, so long build specs wrap. I did not add items to the cart, so the with-items state was checked by reading `CartDrawer.js` and `CartBuildItem.js`, not in the browser. Add a build on your phone to confirm.
- Not tested on a real device or Safari. Headless Chrome emulation only.
- The home hero looks mostly empty in my tall screenshot only because it is sized in `svh` (the screenshot window was made taller than a phone). It is the hero you are handling separately.

## Repo state
- Frontend: branch `phase-08c-preview-push-b2` from `master` at `5547647`. The only code change is deleting `ContactFormPlaceholder.js`. Final hash: see git log (not pushed).
- CMS repo: untouched.

## Known issues
- 57 vs 55: the manifest has 57 rods, Jordan imported 55. Not looked at.
- Phone number still owed (confirm item 19).
- `next-sitemap` falls back to `https://www.latzwebdesign.com` when `NEXT_PUBLIC_SITE_URL` is unset (it is unset locally). Make sure the Vercel env var is set to the real domain before launch (8B-3 checklist).

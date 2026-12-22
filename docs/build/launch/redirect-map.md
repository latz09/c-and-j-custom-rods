# Old site redirect map

**Built:** Dec 22, 2026 (Phase L3A). **Code:** `data/redirects/oldSiteRedirects.mjs`, loaded by `redirects()` in `next.config.mjs`.
**Type:** all permanent (308, the Next equivalent of 301). Every target is a real page: one hop, then 200.
**Old URL list:** `old-urls.txt`. **Old page text before cutover:** `old-seo-baseline.md`.

## Guard
The build fails if any rule's source doesn't start with one of these first path segments: `shop-rods`, `who-we-are`, `feedback`, `get-in-touch`. An allowlist on purpose: a rule like `/:path*` or anything under `/api` (the Shopify webhook, which doesn't follow redirects) can't ship. Adding a rule for a new old-site segment means adding it to `ALLOWED_FIRST_SEGMENTS` too.

## Rules, in match order (first match wins)
| # | Old path | New path |
|---|---|---|
| 1 | `/who-we-are` | `/about` |
| 2 | `/feedback` | `/reviews` |
| 3 | `/get-in-touch` | `/contact` |
| 4 | `/shop-rods/custom-rods` | `/shop/custom` |
| 5 | `/shop-rods/custom-rods/{ice-rods\|open-water-rods}` | `/shop/custom` |
| 6 | `/shop-rods/in-stock-rods` | `/shop/rods` |
| 7 | `/shop-rods/in-stock-rods/{ice-rods\|open-water-rods}` | `/shop/rods` |
| 8 | `/shop-rods/in-stock-rods/{water}/{series}` | `/shop/rods/{series}` |
| 9 | `/shop-rods/in-stock-rods/{water}/{series}/{rod}` | `/shop/rods/{series}` |
| 10 | `/shop-rods/in-stock-rods/ice-rods/panger` | `/shop/rods/hog-whip` |
| 11 | `/shop-rods/in-stock-rods/ice-rods/panger/{rod}` | `/shop/rods/hog-whip` |
| 12 | `/shop-rods/custom-rods/{anything}` | `/shop/custom` |
| 13 | `/shop-rods/{anything}` | `/shop/rods` |

`{series}` in rules 8 and 9 is one of: `hole-hog`, `hog-whip`, `eyece-commander`, `panfish-carbon` (now titled Carbon Crush, same slug), `panfish-spinning`, `bass-spinning`, `walleye-spinning`.

Old rod pages go to their series page, not the rod: old rod slugs (e.g. `features-a-custom-cork-handle-with-seafoam-thread-wraps`) don't match Shopify handles, and most of those rods are sold.

## Same path, no rule
| Path | Why |
|---|---|
| `/` | Home on both sites |
| `/legal/privacy-policy` | Same route on both sites |

## Old URLs with no matching new page (caught by the fallbacks)
| Old | Goes to | Note |
|---|---|---|
| `/shop-rods/in-stock-rods/open-water-rods/bass-casting` (+ rods) | `/shop/rods` | Retired series |
| `/shop-rods/in-stock-rods/open-water-rods/musky-casting` (+ rods) | `/shop/rods` | Retired series |
| `/shop-rods/in-stock-rods/open-water-rods/musky-spinning` (+ rods) | `/shop/rods` | Retired series |
| `/shop-rods/custom-rods/...` anything deeper | `/shop/custom` | Old custom pages had no deeper routes found; safety net |
| `/shop-rods/...` anything else | `/shop/rods` | Unknown series or pages |
| The old ice-only and open-water-only landing pages | `/shop/rods` and `/shop/custom` | No ice-only or open-water-only pages on the new site (Jordan's decision) |

## Test results (local production build, `Host: candjcustomrods.com`, Dec 22, 2026)
Status = first response, then hops and final status following redirects.

| Old path | Status | Target | Hops | Final |
|---|---|---|---|---|
| `/` | 200 | (none) | 0 | 200 |
| `/who-we-are` | 308 | `/about` | 1 | 200 |
| `/feedback` | 308 | `/reviews` | 1 | 200 |
| `/get-in-touch` | 308 | `/contact` | 1 | 200 |
| `/legal/privacy-policy` | 200 | (none) | 0 | 200 |
| `/shop-rods/custom-rods` | 308 | `/shop/custom` | 1 | 200 |
| `/shop-rods/custom-rods/ice-rods` | 308 | `/shop/custom` | 1 | 200 |
| `/shop-rods/custom-rods/open-water-rods` | 308 | `/shop/custom` | 1 | 200 |
| `/shop-rods/in-stock-rods` | 308 | `/shop/rods` | 1 | 200 |
| `/shop-rods/in-stock-rods/ice-rods` | 308 | `/shop/rods` | 1 | 200 |
| `/shop-rods/in-stock-rods/open-water-rods` | 308 | `/shop/rods` | 1 | 200 |
| `.../ice-rods/hole-hog` | 308 | `/shop/rods/hole-hog` | 1 | 200 |
| `.../ice-rods/hog-whip` | 308 | `/shop/rods/hog-whip` | 1 | 200 |
| `.../ice-rods/eyece-commander` | 308 | `/shop/rods/eyece-commander` | 1 | 200 |
| `.../ice-rods/panfish-carbon` | 308 | `/shop/rods/panfish-carbon` | 1 | 200 |
| `.../open-water-rods/panfish-spinning` | 308 | `/shop/rods/panfish-spinning` | 1 | 200 |
| `.../open-water-rods/bass-spinning` | 308 | `/shop/rods/bass-spinning` | 1 | 200 |
| `.../open-water-rods/walleye-spinning` | 308 | `/shop/rods/walleye-spinning` | 1 | 200 |
| `.../bass-spinning/features-a-custom-cork-handle-with-seafoam-thread-wraps` (Seafoam rod) | 308 | `/shop/rods/bass-spinning` | 1 | 200 |
| `.../ice-rods/panger` | 308 | `/shop/rods/hog-whip` | 1 | 200 |
| `.../ice-rods/panger/32-gold-panger-pink-thread` (made-up Panger rod) | 308 | `/shop/rods/hog-whip` | 1 | 200 |
| `.../open-water-rods/musky-casting` | 308 | `/shop/rods` | 1 | 200 |
| `.../ice-rods/made-up-series/some-rod` | 308 | `/shop/rods` | 1 | 200 |
| `/shop-rods/custom-rods/ice-rods/made-up-build` | 308 | `/shop/custom` | 1 | 200 |

`/api/shopify-webhook` (POST, unsigned, with and without the real host): 401, no `Location`, no `X-Robots-Tag`.

## Known extra hops (accepted)
- `www.candjcustomrods.com/...`: Vercel sends www to the apex first, then Next redirects. Two hops.
- A trailing slash (`/who-we-are/`): Next strips the slash first, then redirects. Two hops.

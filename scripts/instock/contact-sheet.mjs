// Phase L1A: READ-ONLY contact sheet and delete list for Chris's in-stock removals.
// Writes nothing to Shopify or Sanity.
//
//   node --env-file=.env.local scripts/instock/contact-sheet.mjs
//
// For every series that is not hidden in Sanity, it runs the same Storefront call the series page
// runs (utils/shopify/getProductsByTagQuery.js: same query string, first: 50, no sortKey) and numbers
// the rods 1..n in the order Shopify returns them, which is the order the site shows. Then it marks
// the rods on scripts/instock/removal-list.json.
// Since L1B the site sorts newest first and hides sold rods. This script keeps the pre-L1B call
// on purpose: Chris's Dec 20 numbers refer to that order.
//
// Output (scripts/output is gitignored):
//   scripts/output/contact-sheet.html   photo, number, title, handle, REMOVE in red. For Chris to check.
//   scripts/output/delete-list.md       per series: number, title, handle, admin links. Jordan deletes
//                                       these by hand in Shopify admin once Chris confirms.
//
// The numbering is the catalog as it is today. If rods were added or removed since Chris looked, the
// numbers shift: the photos are the check.
//
// Admin links use the store handle from SHOPIFY_STORE_DOMAIN (<handle>.myshopify.com). If the admin
// URL uses a different handle, pass --store <handle>.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '../..')
const OUT_DIR = path.join(ROOT, 'scripts/output')
const REMOVAL_FILE = path.join(HERE, 'removal-list.json')

const domain = process.env.SHOPIFY_STORE_DOMAIN
const token = process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN
const sanityProject = process.env.SANITY_PROJECT_ID || process.env.NEXT_PUBLIC_SANITY_PROJECT_ID
const sanityDataset = process.env.NEXT_PUBLIC_SANITY_DATASET || 'production'
const sanityToken = process.env.SANITY_API_TOKEN

if (!domain || !token || !sanityProject) {
	console.error('Missing Shopify or Sanity env. Run with: node --env-file=.env.local scripts/instock/contact-sheet.mjs')
	process.exit(1)
}

const argv = process.argv.slice(2)
const storeArg = argv.includes('--store') ? argv[argv.indexOf('--store') + 1] : null
const storeHandle = storeArg || domain.replace(/\.myshopify\.com$/, '')
if (!storeArg && storeHandle === domain) {
	console.warn('SHOPIFY_STORE_DOMAIN is not a myshopify.com domain. Admin links may be wrong: pass --store <handle>.')
}

// The pre-L1B series call (query string, first: 50, no sortKey), the order Chris numbered from.
const PRODUCTS_BY_QUERY = `
  query GetProductsByQuery($query: String!, $first: Int!) {
    products(first: $first, query: $query) {
      edges {
        node {
          id
          title
          handle
          tags
          featuredImage { url altText }
          priceRange { minVariantPrice { amount currencyCode } }
          availableForSale
        }
      }
    }
  }
`
const FIRST = 50

// Same filter as FETCH_ALL_RODSERIES_QUERY (published docs only).
const SERIES_QUERY = `*[_type == "rodSeries" && inStockStatus != "hidden"] | order(order asc) { name, slug, applicationType, inStockStatus }`

async function shopify(query, variables) {
	const res = await fetch(`https://${domain}/api/2026-07/graphql.json`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json', 'Shopify-Storefront-Private-Token': token },
		body: JSON.stringify({ query, variables }),
	})
	const json = await res.json()
	if (json.errors) throw new Error('Shopify GraphQL errors: ' + JSON.stringify(json.errors))
	return json.data
}

async function sanity(query) {
	const url = `https://${sanityProject}.api.sanity.io/v2022-03-07/data/query/${sanityDataset}?query=${encodeURIComponent(query)}&perspective=published`
	const res = await fetch(url, { headers: sanityToken ? { Authorization: `Bearer ${sanityToken}` } : {} })
	if (!res.ok) throw new Error(`Sanity query failed: ${res.status}`)
	return (await res.json()).result
}

function removeNumbers(rule, count) {
	if (!rule) return new Set()
	const all = Array.from({ length: count }, (_, i) => i + 1)
	if (rule.remove === 'all') return new Set(all)
	if (Array.isArray(rule.keepOnly)) return new Set(all.filter((n) => !rule.keepOnly.includes(n)))
	return new Set(rule.remove || [])
}

const numericId = (gid) => gid.split('/').pop()
const adminProductUrl = (p) => `https://admin.shopify.com/store/${storeHandle}/products/${numericId(p.id)}`
const adminSearchUrl = (p) => `https://admin.shopify.com/store/${storeHandle}/products?query=${encodeURIComponent(p.handle)}`
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const money = (p) => `$${Number(p.priceRange.minVariantPrice.amount).toFixed(2)}`
const thumb = (url) => (url ? url + (url.includes('?') ? '&' : '?') + 'width=480' : '')

// ---------- fetch ----------

const removal = JSON.parse(fs.readFileSync(REMOVAL_FILE, 'utf8')).series
const seriesList = await sanity(SERIES_QUERY)
const warnings = []
const sections = []

for (const s of seriesList) {
	const query = `tag:'${s.applicationType}' AND tag:'${s.slug}'`
	const data = await shopify(PRODUCTS_BY_QUERY, { query, first: FIRST })
	const products = data.products.edges.map((e) => e.node)
	if (products.length === FIRST) warnings.push(`${s.slug}: exactly ${FIRST} products returned, the site (and this list) may be cut off.`)

	const rule = removal[s.slug]
	const remove = removeNumbers(rule, products.length)
	for (const n of remove) {
		if (n > products.length) warnings.push(`${s.slug}: removal #${n} but the series only has ${products.length} rods. The catalog changed since Chris looked: check the photos.`)
	}
	if (rule?.keepOnly) {
		for (const n of rule.keepOnly) {
			if (n > products.length) warnings.push(`${s.slug}: keep #${n} but the series only has ${products.length} rods.`)
		}
	}

	sections.push({
		series: s,
		rule,
		products: products.map((p, i) => ({ ...p, n: i + 1, remove: remove.has(i + 1) })),
	})
}

for (const slug of Object.keys(removal)) {
	if (!sections.some((x) => x.series.slug === slug)) warnings.push(`${slug} is on the removal list but is not a visible series in Sanity.`)
}

// ---------- contact-sheet.html ----------

const totalRemove = sections.reduce((t, x) => t + x.products.filter((p) => p.remove).length, 0)
const totalRods = sections.reduce((t, x) => t + x.products.length, 0)
const today = new Date().toISOString().slice(0, 10)

const ruleText = (rule) => {
	if (!rule) return 'Nothing to remove'
	if (rule.remove === 'all') return 'Remove all'
	if (rule.keepOnly) return `Remove all except #${rule.keepOnly.join(', #')}`
	return `Remove #${rule.remove.join(', #')}`
}

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>In-stock rods to remove: check list (${today})</title>
<style>
  body { font-family: system-ui, sans-serif; margin: 24px; color: #1f2933; background: #fff; }
  h1 { margin: 0 0 4px; font-size: 24px; }
  .intro { max-width: 760px; line-height: 1.5; color: #52606d; }
  .summary { margin: 16px 0 8px; font-weight: 600; }
  .warn { background: #fff4e5; border: 1px solid #f0b357; padding: 8px 12px; margin: 12px 0; max-width: 760px; }
  h2 { margin: 36px 0 4px; font-size: 20px; border-bottom: 2px solid #1f2933; padding-bottom: 4px; }
  .rule { color: #52606d; margin-bottom: 12px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px; }
  .card { border: 2px solid #d9e2ec; border-radius: 6px; padding: 8px; position: relative; break-inside: avoid; }
  .card.remove { border-color: #c81e1e; background: #fdf2f2; }
  .num { position: absolute; top: 6px; left: 6px; background: #1f2933; color: #fff; font-weight: 700; padding: 2px 8px; border-radius: 4px; font-size: 18px; }
  .card.remove .num { background: #c81e1e; }
  .tag { position: absolute; top: 6px; right: 6px; font-weight: 700; font-size: 13px; padding: 2px 6px; border-radius: 4px; }
  .tag.remove { background: #c81e1e; color: #fff; }
  .tag.keep { background: #e3f8e9; color: #1e7b3a; }
  .img { aspect-ratio: 1 / 1; background: #f5f7fa; display: flex; align-items: center; justify-content: center; margin-top: 30px; }
  .img img { max-width: 100%; max-height: 100%; object-fit: contain; }
  .title { font-size: 14px; font-weight: 600; margin-top: 6px; }
  .meta { font-size: 12px; color: #7b8794; word-break: break-all; }
  .sold { color: #c81e1e; font-weight: 600; }
  @media print { body { margin: 8mm; } h2 { break-after: avoid; } }
</style>
</head>
<body>
<h1>In-stock rods to remove</h1>
<p class="intro">Every rod listed on the site today, numbered per series the way the series page shows them: top row first, left to right. The rods in <strong style="color:#c81e1e">red</strong> are the ones from your list that will come off the site. Please check the photos: if a red one is a rod you still have, or a rod you want gone isn't red, tell us the number.</p>
<p class="summary">${totalRemove} of ${totalRods} rods marked to remove. Pulled ${today}.</p>
${warnings.map((w) => `<p class="warn">${esc(w)}</p>`).join('\n')}
${sections
	.map(
		({ series, rule, products }) => `
<h2>${esc(series.name)} <span style="font-weight:400;color:#7b8794">(${series.applicationType === 'ice' ? 'Ice' : 'Open water'}, ${products.length} rods)</span></h2>
<div class="rule">${esc(ruleText(rule))}</div>
${products.length === 0 ? '<p class="meta">No rods listed in this series.</p>' : ''}
<div class="grid">
${products
	.map(
		(p) => `  <div class="card${p.remove ? ' remove' : ''}">
    <span class="num">#${p.n}</span>
    <span class="tag ${p.remove ? 'remove' : 'keep'}">${p.remove ? 'REMOVE' : 'KEEP'}</span>
    <div class="img">${p.featuredImage ? `<img src="${esc(thumb(p.featuredImage.url))}" alt="${esc(p.featuredImage.altText || p.title)}" loading="lazy">` : 'No photo'}</div>
    <div class="title">${esc(p.title)}</div>
    <div class="meta">${money(p)}${p.availableForSale ? '' : ' <span class="sold">(sold out)</span>'}</div>
    <div class="meta">${esc(p.handle)}</div>
  </div>`,
	)
	.join('\n')}
</div>`,
	)
	.join('\n')}
</body>
</html>
`

// ---------- delete-list.md ----------

const md = [
	`# In-stock delete list (${today})`,
	'',
	`From Chris's Dec 20 removal list (\`scripts/instock/removal-list.json\`), numbered against the catalog on ${today}. ${totalRemove} rods.`,
	'',
	'**Do not delete anything until Chris has confirmed the contact sheet.** Deleting a product in Shopify is permanent. Open each "Product" link, check the photo matches the contact sheet, then More actions > Delete product. If a product link 404s, use the "Search" link.',
	'',
	...(warnings.length ? ['## Warnings', '', ...warnings.map((w) => `- ${w}`), ''] : []),
	...sections
		.filter((x) => x.products.some((p) => p.remove))
		.flatMap(({ series, rule, products }) => [
			`## ${series.name} (\`${series.slug}\`): ${ruleText(rule)}`,
			'',
			'| Done | # | Title | Handle | Admin |',
			'|---|---|---|---|---|',
			...products
				.filter((p) => p.remove)
				.map((p) => `| [ ] | ${p.n} | ${p.title.replace(/\|/g, '/')} | \`${p.handle}\` | [Product](${adminProductUrl(p)}) · [Search](${adminSearchUrl(p)}) |`),
			'',
		]),
].join('\n')

fs.mkdirSync(OUT_DIR, { recursive: true })
fs.writeFileSync(path.join(OUT_DIR, 'contact-sheet.html'), html)
fs.writeFileSync(path.join(OUT_DIR, 'delete-list.md'), md)

for (const { series, rule, products } of sections) {
	const r = products.filter((p) => p.remove).map((p) => p.n)
	console.log(`${series.slug.padEnd(18)} ${String(products.length).padStart(3)} rods  ${rule ? `remove ${r.length}: ${r.join(', ')}` : '-'}`)
}
console.log(`\n${totalRemove} of ${totalRods} rods marked. Wrote scripts/output/contact-sheet.html and scripts/output/delete-list.md`)
for (const w of warnings) console.warn('WARNING:', w)

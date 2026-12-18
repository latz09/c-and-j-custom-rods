// Phase 8C-A: READ-ONLY Storefront check of the in-stock rod catalog and the Custom Rod Build prices.
// Writes nothing to Shopify or Sanity. Jordan runs it (it needs the Storefront token in .env.local;
// Claude never opens that file):
//
//   node --env-file=.env.local scripts/check-shopify-rods.mjs                 audit what is live now
//   node --env-file=.env.local scripts/check-shopify-rods.mjs --manifest <manifest.json>
//                                                                           check an import landed right
//
// Audit mode prints, per series: in-stock products, min price, the Custom Rod Build base price, and
// Chris's Dec 7 starting price, then one example product in full (options, metafields, collections,
// weight) so the import file can be matched to it. It writes shopify-rods-audit.json (full product
// list) next to the manifest or into ./scripts/output (gitignored) for build-instock-import.mjs --existing.
//
// Only products published to the Headless channel are visible here. A product that is missing from
// the output but present in Shopify admin is not published to that channel.

import fs from 'node:fs'
import path from 'node:path'

const domain = process.env.SHOPIFY_STORE_DOMAIN
const token = process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN
if (!domain || !token) {
  console.error('Missing SHOPIFY_STORE_DOMAIN or SHOPIFY_STOREFRONT_ACCESS_TOKEN. Run with: node --env-file=.env.local scripts/check-shopify-rods.mjs')
  process.exit(1)
}

const CHRIS_STARTING = { 'eyece-commander': 129.99, 'panfish-carbon': 124.99, 'hog-whip': 119.99, 'ice-reaper': 119.99 }
const METAFIELD_KEYS = ['rod_length', 'power', 'action', 'line_weight', 'lure_weight', 'short_description', 'grip_description', 'thread_color', 'accent_thread_color', 'blank']

async function gql(query, variables) {
  const res = await fetch(`https://${domain}/api/2026-07/graphql.json`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Shopify-Storefront-Private-Token': token },
    body: JSON.stringify({ query, variables }),
    cache: 'no-store',
  })
  const json = await res.json()
  if (json.errors) throw new Error(JSON.stringify(json.errors))
  return json.data
}

const PRODUCT_FIELDS = `
  id title handle vendor productType tags availableForSale totalInventory
  options { name values }
  collections(first: 10) { edges { node { handle } } }
  images(first: 1) { edges { node { url } } }
  metafields(identifiers: [${METAFIELD_KEYS.map((k) => `{ namespace: "custom", key: "${k}" }`).join(', ')}]) { key value }
  variants(first: 10) { edges { node { id sku title price { amount } availableForSale quantityAvailable weight weightUnit requiresShipping } } }
`

async function allProducts(queryString) {
  const out = []
  let after = null
  for (;;) {
    const data = await gql(
      `query($q: String!, $after: String) { products(first: 100, query: $q, after: $after) { pageInfo { hasNextPage endCursor } edges { node { ${PRODUCT_FIELDS} } } } }`,
      { q: queryString, after },
    )
    out.push(...data.products.edges.map((e) => e.node))
    if (!data.products.pageInfo.hasNextPage) return out
    after = data.products.pageInfo.endCursor
  }
}

const flat = (p) => {
  const v = p.variants.edges.map((e) => e.node)
  return {
    handle: p.handle,
    title: p.title,
    vendor: p.vendor,
    productType: p.productType,
    tags: p.tags,
    options: p.options.map((o) => `${o.name}: ${o.values.join(' | ')}`),
    collections: p.collections.edges.map((e) => e.node.handle),
    images: p.images.edges.length,
    metafields: Object.fromEntries(p.metafields.filter(Boolean).map((m) => [m.key, m.value])),
    totalInventory: p.totalInventory,
    availableForSale: p.availableForSale,
    variants: v.map((x) => ({ sku: x.sku, title: x.title, price: Number(x.price.amount), qty: x.quantityAvailable, weight: x.weight, unit: x.weightUnit, ships: x.requiresShipping })),
    price: Math.min(...v.map((x) => Number(x.price.amount))),
  }
}

const money = (n) => (n == null || !isFinite(n) ? 'n/a' : `$${Number(n).toFixed(2)}`)

// ---------- Custom Rod Build base prices ----------
const builder = await gql(`{ product(handle: "custom-rod-build") { variants(first: 50) { edges { node { sku price { amount } } } } } }`)
const base = {}
for (const e of builder.product?.variants.edges ?? []) base[e.node.sku] = Number(e.node.price.amount)
if (!builder.product) console.log('WARNING: custom-rod-build came back null (unpublished from the Headless channel?)')

const mode = process.argv.includes('--manifest') ? 'manifest' : 'audit'

if (mode === 'audit') {
  const products = (await allProducts('tag:ice OR tag:open-water')).map(flat)
  const series = {}
  for (const p of products) {
    const tag = p.tags.find((t) => t !== 'ice' && t !== 'open-water') || '(no series tag)'
    ;(series[tag] = series[tag] || []).push(p)
  }
  console.log(`\n${products.length} in-stock rod products visible to the Storefront API (tag ice or open-water)\n`)
  const allSlugs = new Set([...Object.keys(series), ...Object.keys(base), ...Object.keys(CHRIS_STARTING)])
  console.log('series'.padEnd(20), 'products'.padEnd(9), 'min in-stock'.padEnd(13), 'build base'.padEnd(11), 'Chris Dec 7'.padEnd(12), 'notes')
  for (const slug of [...allSlugs].sort()) {
    const list = series[slug] || []
    const min = list.length ? Math.min(...list.map((p) => p.price)) : null
    const notes = []
    if (!list.length) notes.push('no in-stock products')
    if (CHRIS_STARTING[slug] != null && min != null && min !== CHRIS_STARTING[slug]) notes.push('in-stock min differs from Chris')
    if (base[slug] != null && min != null && base[slug] !== min) notes.push('build base differs from in-stock min')
    if (base[slug] == null) notes.push('no Custom Rod Build variant')
    console.log(slug.padEnd(20), String(list.length).padEnd(9), money(min).padEnd(13), money(base[slug]).padEnd(11), money(CHRIS_STARTING[slug]).padEnd(12), notes.join('; '))
  }
  console.log('\nExisting products (title | price | tags | collections):')
  for (const p of products) console.log(`- ${p.title} | ${money(p.price)} | ${p.tags.join(',')} | ${p.collections.join(',') || 'no collection'}`)
  if (products[0]) {
    console.log('\nOne product in full, so the import can be matched to it:')
    console.log(JSON.stringify(products[0], null, 2))
  }
  const outDir = path.resolve('scripts/output')
  fs.mkdirSync(outDir, { recursive: true })
  const file = path.join(outDir, 'shopify-rods-audit.json')
  fs.writeFileSync(file, JSON.stringify({ products, base }, null, 2))
  console.log(`\nWrote ${file}`)
} else {
  const manifestPath = process.argv[process.argv.indexOf('--manifest') + 1]
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
  let problems = 0
  const bad = (m) => { problems++; console.log(`PROBLEM  ${m}`) }
  const live = new Map((await allProducts('tag:ice OR tag:open-water')).map(flat).map((p) => [p.handle, p]))
  const bySeries = {}
  for (const m of manifest) {
    const p = live.get(m.handle)
    if (!p) { bad(`${m.handle}: not visible to the Storefront API (still draft, or not published to the Headless channel)`); continue }
    ;(bySeries[m.series] = bySeries[m.series] || []).push(p)
    if (p.price !== m.price) bad(`${m.handle}: price ${money(p.price)}, expected ${money(m.price)}`)
    if (!p.tags.includes(m.water) || !p.tags.includes(m.series)) bad(`${m.handle}: tags ${p.tags.join(',')}, expected ${m.water} and ${m.series}`)
    if (!p.images) bad(`${m.handle}: no image`)
    if (!p.metafields.rod_length) bad(`${m.handle}: rod_length metafield empty (Storefront access toggle off, or not set)`)
    if (!p.availableForSale) bad(`${m.handle}: not available for sale (inventory ${p.totalInventory})`)
  }
  console.log(`\n${manifest.filter((m) => live.has(m.handle)).length} of ${manifest.length} manifest products visible. ${problems} problems.`)
  console.log('\nPer series (min price shown on the card):')
  for (const [s, list] of Object.entries(bySeries)) console.log(`- ${s}: ${list.length} products, min ${money(Math.min(...list.map((p) => p.price)))}`)
}

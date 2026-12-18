// Phase 8D: build the photo manifest and download the original rod photos. READ-ONLY on Shopify.
//
//   node --env-file=.env.local scripts/photos/fetch.mjs [--csv <path>] [--no-download] [--out <name.json>]
//
// --out writes the manifest under another name (for the after-import check, so the original
// manifest.json, the rollback record, is never overwritten). Default manifest.json.
//
// Sources:
// - The 55 imported rods: Image Src / Image Position / Image Alt Text rows of the 8C-A import CSV
//   (old Sanity CDN originals, full resolution).
// - Rods tagged ice or open-water that are NOT in the CSV (the 2 older rods): their current images
//   from the Storefront API (Headless channel token).
//
// Writes scripts/photos/output/manifest.json (gitignored). This is the rollback record: for every
// image it keeps the handle, position, alt text, the source URL and the URL Shopify serves today.
// Originals land in scripts/photos/output/originals/<handle>/<position>.<ext>.

import fs from 'node:fs'
import path from 'node:path'

const DEFAULT_CSV = 'C:/LatzWebDesign/INFO/Clients/Active/2026/c-and-j/cj-export/instock-import/shopify-rods-import.csv'
const OUT = path.resolve('scripts/photos/output')
const args = process.argv.slice(2)
const csvPath = args.includes('--csv') ? args[args.indexOf('--csv') + 1] : DEFAULT_CSV
const download = !args.includes('--no-download')
const outName = args.includes('--out') ? args[args.indexOf('--out') + 1] : 'manifest.json'

const domain = process.env.SHOPIFY_STORE_DOMAIN
const token = process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN
if (!domain || !token) {
  console.error('Missing SHOPIFY_STORE_DOMAIN or SHOPIFY_STOREFRONT_ACCESS_TOKEN. Run with: node --env-file=.env.local scripts/photos/fetch.mjs')
  process.exit(1)
}

// Minimal RFC 4180 parser (quoted fields, doubled quotes, newlines inside quotes).
export function parseCsv(text) {
  text = text.replace(/^\uFEFF/, '')
  const rows = []
  let row = [], field = '', quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++ } else quoted = false
      } else field += c
    } else if (c === '"') quoted = true
    else if (c === ',') { row.push(field); field = '' }
    else if (c === '\n') { row.push(field.replace(/\r$/, '')); rows.push(row); row = []; field = '' }
    else field += c
  }
  if (field || row.length) { row.push(field); rows.push(row) }
  const [header, ...body] = rows
  return body.filter((r) => r.length > 1).map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? ''])))
}

async function gql(query, variables) {
  const res = await fetch(`https://${domain}/api/2026-07/graphql.json`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Shopify-Storefront-Private-Token': token },
    body: JSON.stringify({ query, variables }),
  })
  const json = await res.json()
  if (json.errors) throw new Error(JSON.stringify(json.errors))
  return json.data
}

async function shopifyRods() {
  const products = []
  let after = null
  do {
    const data = await gql(
      `query($after: String) { products(first: 100, after: $after, query: "tag:ice OR tag:open-water") {
        pageInfo { hasNextPage endCursor }
        nodes { handle title tags collections(first: 10) { nodes { handle } }
          images(first: 20) { nodes { url altText width height } } } } }`,
      { after },
    )
    products.push(...data.products.nodes)
    after = data.products.pageInfo.hasNextPage ? data.products.pageInfo.endCursor : null
  } while (after)
  return products
}

// 1. CSV rows, grouped by handle
const csvRows = parseCsv(fs.readFileSync(csvPath, 'utf8'))
const csvByHandle = new Map()
let lastTags = new Map()
for (const r of csvRows) {
  if (r.Tags) lastTags.set(r.Handle, r.Tags)
  if (!r['Image Src']) continue
  if (!csvByHandle.has(r.Handle)) csvByHandle.set(r.Handle, [])
  csvByHandle.get(r.Handle).push({ position: Number(r['Image Position']), alt: r['Image Alt Text'], sourceUrl: r['Image Src'] })
}

// 2. Shopify (what is live today)
const live = await shopifyRods()
const liveByHandle = new Map(live.map((p) => [p.handle, p]))

const manifest = []
for (const p of live) {
  const tags = p.tags.map((t) => t.toLowerCase())
  const fromCsv = csvByHandle.get(p.handle)
  const shopifyImages = p.images.nodes
  const images = (fromCsv ?? shopifyImages.map((img, i) => ({ position: i + 1, alt: img.altText ?? '', sourceUrl: img.url })))
    .sort((a, b) => a.position - b.position)
    .map((img, i) => ({ ...img, shopifyUrl: shopifyImages[i]?.url ?? null, shopifyAlt: shopifyImages[i]?.altText ?? null }))
  manifest.push({
    handle: p.handle,
    title: p.title,
    source: fromCsv ? 'csv' : 'shopify',
    water: tags.includes('ice') ? 'ice' : tags.includes('open-water') ? 'open-water' : null,
    tags: p.tags,
    collections: p.collections.nodes.map((c) => c.handle),
    shopifyImageCount: shopifyImages.length,
    images,
  })
}

const missingFromShopify = [...csvByHandle.keys()].filter((h) => !liveByHandle.has(h))
const countMismatch = manifest.filter((m) => m.source === 'csv' && m.images.length !== m.shopifyImageCount)

fs.mkdirSync(OUT, { recursive: true })
fs.writeFileSync(path.join(OUT, outName), JSON.stringify(manifest, null, 2))

console.log(`Rods tagged ice/open-water on the Storefront: ${live.length}`)
console.log(`  from CSV: ${manifest.filter((m) => m.source === 'csv').length}, from Shopify only: ${manifest.filter((m) => m.source === 'shopify').map((m) => m.handle).join(', ') || 'none'}`)
console.log(`  images: ${manifest.reduce((n, m) => n + m.images.length, 0)}`)
if (missingFromShopify.length) console.log(`CSV handles not visible on the Storefront: ${missingFromShopify.join(', ')}`)
if (countMismatch.length) console.log(`CSV vs Shopify image count differs: ${countMismatch.map((m) => `${m.handle} (${m.images.length} vs ${m.shopifyImageCount})`).join(', ')}`)

// 3. Download originals
if (download) {
  let n = 0
  for (const m of manifest) {
    const dir = path.join(OUT, 'originals', m.handle)
    fs.mkdirSync(dir, { recursive: true })
    for (const img of m.images) {
      const ext = (new URL(img.sourceUrl).pathname.match(/\.(jpe?g|png|webp)$/i)?.[1] ?? 'jpg').toLowerCase()
      const file = path.join(dir, `${img.position}.${ext}`)
      img.file = path.relative(OUT, file).replaceAll('\\', '/')
      if (fs.existsSync(file)) continue
      const res = await fetch(img.sourceUrl)
      if (!res.ok) { console.error(`FAILED ${res.status} ${m.handle} #${img.position} ${img.sourceUrl}`); continue }
      fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()))
      n++
    }
  }
  fs.writeFileSync(path.join(OUT, outName), JSON.stringify(manifest, null, 2))
  console.log(`Downloaded ${n} new originals to ${path.join(OUT, 'originals')}`)
}

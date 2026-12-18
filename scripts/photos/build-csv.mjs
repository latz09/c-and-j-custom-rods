// Phase 8D: build the Shopify product CSV that swaps rod photos, for
// Products > Import > "Overwrite products with matching handles". READ-ONLY on Shopify (Storefront reads).
//
//   node --env-file=.env.local scripts/photos/build-csv.mjs --handle <h>     1-product test file
//   node --env-file=.env.local scripts/photos/build-csv.mjs                  every rod in hosted.json
//   node --env-file=.env.local scripts/photos/build-csv.mjs --rollback [--handle <h>]
//                                                                            original photos back
//
// Columns: Handle, Title, Option1 Name, Option1 Value, Image Src, Image Position, Image Alt Text.
// - Title: Shopify lists it as required when updating. Copied unchanged from the live product.
// - Option1 Name / Value: copied unchanged. Shopify's docs say leaving them out can delete and recreate
//   the variant (new variant id, which would break carts and the import's inventory).
// - Everything else is left out, so Shopify keeps it (only included columns are overwritten).
// - Image order = manifest position, so position 1 (featured image) comes first.
// Products with more than one variant are skipped with a warning (none expected for in-stock rods).
//
// Output: scripts/photos/output/reimport[-rollback][-<handle>].csv

import fs from 'node:fs'
import path from 'node:path'

const OUT = path.resolve('scripts/photos/output')
const args = process.argv.slice(2)
const rollback = args.includes('--rollback')
const onlyHandles = args.flatMap((a, i) => (a === '--handle' ? [args[i + 1]] : []))

const domain = process.env.SHOPIFY_STORE_DOMAIN
const token = process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN
if (!domain || !token) {
  console.error('Missing SHOPIFY_STORE_DOMAIN or SHOPIFY_STOREFRONT_ACCESS_TOKEN. Run with node --env-file=.env.local')
  process.exit(1)
}

async function product(handle) {
  const res = await fetch(`https://${domain}/api/2026-07/graphql.json`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Shopify-Storefront-Private-Token': token },
    body: JSON.stringify({
      query: `query($h: String!) { product(handle: $h) { title variants(first: 5) { nodes { selectedOptions { name value } } } } }`,
      variables: { h: handle },
    }),
  })
  const json = await res.json()
  if (json.errors) throw new Error(JSON.stringify(json.errors))
  return json.data.product
}

const esc = (v) => (/[",\n\r]/.test(String(v ?? '')) ? `"${String(v).replaceAll('"', '""')}"` : String(v ?? ''))

const manifest = JSON.parse(fs.readFileSync(path.join(OUT, 'manifest.json'), 'utf8'))
const hostedPath = path.join(OUT, 'hosted.json')
const hosted = fs.existsSync(hostedPath) ? JSON.parse(fs.readFileSync(hostedPath, 'utf8')) : {}

const header = ['Handle', 'Title', 'Option1 Name', 'Option1 Value', 'Image Src', 'Image Position', 'Image Alt Text']
const lines = [header.join(',')]
const skipped = []
let productCount = 0, imageCount = 0

for (const m of manifest) {
  if (onlyHandles.length && !onlyHandles.includes(m.handle)) continue

  const urls = m.images.map((img) => {
    if (rollback) {
      // Imported rods: the old Sanity CDN original. The 2 older rods: their originals must be hosted too
      // (host-sanity.mjs --originals), since their Shopify CDN URLs may be gone after the overwrite.
      return m.source === 'csv' ? img.sourceUrl : hosted[`orig:${m.handle}/${img.position}`]?.url
    }
    return hosted[`${m.handle}/${img.position}`]?.url
  })
  if (urls.some((u) => !u)) { skipped.push(`${m.handle} (not every image is hosted)`); continue }

  const p = await product(m.handle)
  if (!p) { skipped.push(`${m.handle} (not visible on the Storefront)`); continue }
  if (p.variants.nodes.length !== 1) { skipped.push(`${m.handle} (${p.variants.nodes.length} variants)`); continue }
  const opt = p.variants.nodes[0].selectedOptions[0] ?? { name: 'Title', value: 'Default Title' }

  m.images.forEach((img, i) => {
    const first = i === 0
    lines.push([
      m.handle,
      first ? p.title : '',
      first ? opt.name : '',
      first ? opt.value : '',
      urls[i],
      img.position,
      img.alt || m.title,
    ].map(esc).join(','))
    imageCount++
  })
  productCount++
}

const suffix = `${rollback ? '-rollback' : ''}${onlyHandles.length === 1 ? `-${onlyHandles[0]}` : ''}`
const file = path.join(OUT, `reimport${suffix}.csv`)
fs.writeFileSync(file, lines.join('\n') + '\n')
console.log(`${productCount} products, ${imageCount} image rows -> ${file}`)
if (skipped.length) console.log(`Skipped:\n  ${skipped.join('\n  ')}`)

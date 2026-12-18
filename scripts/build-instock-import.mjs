// Phase 8C-A: builds a Shopify product CSV from the old v1 in-stock rod listings.
// Reads ONLY the `icerods`, `openWaterRods`, `iceRodSeries` and `openWaterRodSeries` docs from the
// old export. Never touches Shopify, never writes to Sanity, never logs anything else from the
// export (it also holds customer orders and contact submissions).
//
// Run from the repo root:
//   node scripts/build-instock-import.mjs [--export-dir <dir>] [--out <dir>] [--existing <audit.json>]
//
// Writes into --out (default: cj-export/instock-import/, outside both repos):
//   shopify-rods-import.csv   the file to import (every product is a DRAFT)
//   import-report.md          series mapping, price conflicts, unparsed titles, photo counts
//   manifest.json             handle / series / price per product, read by check-shopify-rods.mjs
//
// --existing takes the JSON written by scripts/check-shopify-rods.mjs. When given, any handle that
// already exists in Shopify is renamed with a "-2" suffix, because a CSV import overwrites a product
// with the same handle.

import fs from 'node:fs'
import path from 'node:path'

// ---------- Settings: confirm these against the audit output before importing ----------

const DEFAULT_EXPORT_PARENT = 'C:/LatzWebDesign/INFO/Clients/Active/2026/c-and-j/cj-export/extracted-full'
const DEFAULT_OUT = 'C:/LatzWebDesign/INFO/Clients/Active/2026/c-and-j/cj-export/instock-import'
const OLD_PROJECT_ID = 'xov8qqkx' // old Sanity project, image CDN only (read-only, public)

const VENDOR = 'C&J Custom Rods'
const PRODUCT_TYPE = { ice: 'Ice Rod', 'open-water': 'Open Water Rod' }
const SKU_PREFIX = 'IS' // in-stock SKUs look like IS-HH-01. Never equal to a series slug (those are Custom Rod Build SKUs)
const STATUS = 'draft' // never change this to active in the file. Review in Shopify, then publish
const METAFIELD_NS = 'custom'
// Header label (text before the parenthesis) is only a label, Shopify matches on namespace.key.
const METAFIELDS = [
  ['rod_length', 'Rod Length'],
  ['power', 'Power'],
  ['action', 'Action'],
  ['line_weight', 'Line Weight'],
  ['lure_weight', 'Lure Weight'],
  ['short_description', 'Short Description'],
  ['grip_description', 'Grip Description'],
  ['thread_color', 'Thread Color'],
  ['blank', 'Blank'],
]

// Old series slug -> current series. Carbon Crush keeps the slug `panfish-carbon` (it must match the
// Shopify product tag and the Custom Rod Build SKU), only the display name changed.
const SERIES = {
  'hole-hog': { name: 'Hole Hog', oldName: 'Hole Hog', water: 'ice', abbr: 'HH' },
  'hog-whip': { name: 'Hog Whip', oldName: 'Hog Whip', water: 'ice', abbr: 'HW' },
  'eyece-commander': { name: 'Eyece Commander', oldName: 'Eyece Commander', water: 'ice', abbr: 'EC' },
  'panfish-carbon': { name: 'Carbon Crush', oldName: 'Panfish Carbon', water: 'ice', abbr: 'CC' },
  'bass-spinning': { name: 'Bass Spinning', oldName: 'Bass Spinning', water: 'open-water', abbr: 'BS' },
  'panfish-spinning': { name: 'Panfish Spinning', oldName: 'Panfish Spinning', water: 'open-water', abbr: 'PS' },
  'walleye-spinning': { name: 'Walleye Spinning', oldName: 'Walleye Spinning', water: 'open-water', abbr: 'WS' },
  // No listings in the old CMS, but keep them so a mapping gap shows up in the report:
  'bass-casting': { name: 'Bass Castings', oldName: 'Bass Casting', water: 'open-water', abbr: 'BC', hidden: true },
  'musky-casting': { name: 'Musky Casting', oldName: 'Musky Casting', water: 'open-water', abbr: 'MC', hidden: true },
  'musky-spinning': { name: 'Musky Spinning', oldName: 'Musky Spinning', water: 'open-water', abbr: 'MS', hidden: true },
}

// Chris's Dec 7 "starting at" prices for in-stock ice rods.
const CHRIS_STARTING = { 'eyece-commander': 129.99, 'panfish-carbon': 124.99, 'hog-whip': 119.99, 'ice-reaper': 119.99 }
// Custom Rod Build base prices as last recorded (Nov 20, 2026). check-shopify-rods.mjs shows the live ones.
const BUILDER_BASE = {
  'hole-hog': 119, 'hog-whip': 119, 'panfish-carbon': 124.99, 'eyece-commander': 129.99,
  'bass-spinning': 229.99, 'walleye-spinning': 234.99, 'panfish-spinning': 219.99,
}
const LIVE_SERIES_NEEDING_STOCK = ['hole-hog', 'hog-whip', 'eyece-commander', 'panfish-carbon', 'bass-spinning', 'panfish-spinning', 'walleye-spinning']

const BLANK_COLORS = [
  'Glow in the Dark', 'Metallic Gun Metal', 'Metallic Purple', 'Metallic Green', 'Metallic Blue', 'Metallic Red',
  'Chartreuse Yellow', 'Neon Orange', 'Neon Green', 'Hot Pink', 'Gunmetal', 'Glow', 'White', 'Black',
]
const POWERS = ['Ultra Light', 'Medium Light', 'Medium Heavy', 'Light', 'Medium', 'Heavy']

// ---------- args ----------

const args = {}
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i]
  if (a === '--export-dir') args.exportDir = process.argv[++i]
  else if (a === '--out') args.out = process.argv[++i]
  else if (a === '--existing') args.existing = process.argv[++i]
}

function findExportDir() {
  if (args.exportDir) return path.resolve(args.exportDir)
  const hit = fs.readdirSync(DEFAULT_EXPORT_PARENT).filter((n) => n.startsWith('production-export-')).sort().pop()
  if (!hit) throw new Error(`No production-export-* folder in ${DEFAULT_EXPORT_PARENT}`)
  return path.join(DEFAULT_EXPORT_PARENT, hit)
}

// ---------- read the old export (wanted types only) ----------

const exportDir = findExportDir()
const WANTED = /"_type":"(icerods|openWaterRods|iceRodSeries|openWaterRodSeries)"/
const docs = fs
  .readFileSync(path.join(exportDir, 'data.ndjson'), 'utf8')
  .split('\n')
  .filter((l) => l && WANTED.test(l))
  .map((l) => JSON.parse(l))

const oldSeries = {}
for (const d of docs) {
  if (d._type === 'iceRodSeries' || d._type === 'openWaterRodSeries') oldSeries[d._id] = d.slug?.current
}
const listings = docs.filter((d) => d._type === 'icerods' || d._type === 'openWaterRods')

// ---------- parsing ----------

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

function paragraphsHtml(text) {
  return String(text || '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${p.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>')}</p>`)
}

function matchBlank(text) {
  for (const c of BLANK_COLORS) {
    if (new RegExp(`^${escapeRe(c)}(\\s|$)`, 'i').test(text)) return c
  }
  return null
}

/** Pulls spec fields out of the old title. Anything it cannot read stays '' and is reported. */
function parseTitle(title, series) {
  const out = { rod_length: '', power: '', action: '', blank: '', thread_color: '', grip_description: '' }
  const parts = title.split(', ').map((p) => p.trim())
  const head = parts[0] || ''
  const lenMatch = head.match(/^(\d+"|\d+'\d+")\s+(.*)$/)
  if (lenMatch) {
    out.rod_length = lenMatch[1]
    let rest = lenMatch[2]
    if (series.water === 'ice') {
      rest = rest.replace(new RegExp(`\\s*${escapeRe(series.oldName)}$`, 'i'), '').trim()
      out.blank = rest
    } else {
      rest = rest.replace(/\s+(Bass Spinning|Panfish Spinning|Panfish Rod|Walleye Spinning|Walleye Rod)$/i, '').trim()
      const color = matchBlank(rest)
      if (color) {
        out.blank = color
        const pa = rest.slice(color.length).trim()
        if (pa.includes('/')) {
          const [p, a] = pa.split('/').map((s) => s.trim())
          out.power = p
          out.action = a
        } else {
          const power = POWERS.find((p) => pa.toLowerCase().startsWith(p.toLowerCase()))
          if (power) {
            out.power = power
            out.action = pa.slice(power.length).trim()
          }
        }
      }
    }
  }
  const thread = parts.find((p) => /\bthreads?$/i.test(p))
  if (thread) out.thread_color = thread.replace(/\s+threads?$/i, '').trim()
  const grip = parts.find((p) => /\b(grip|handle)\b/i.test(p))
  if (grip) out.grip_description = grip.replace(/^custom\s+/i, '').trim()
  return out
}

function parseLineAndLure(desc) {
  const lure = String(desc).match(/(\d+\/\d+|\d+(?:\.\d+)?)\s*[–-]\s*(\d+\/\d+|\d+(?:\.\d+)?)\s*oz/i)
  const line = String(desc).match(/(\d+)\s*[–-]\s*(\d+)\s*(?:lb|pound)/i)
  return {
    lure_weight: lure ? `${lure[1]} - ${lure[2]} oz` : '',
    line_weight: line ? `${line[1]} - ${line[2]} lb` : '',
  }
}

// ---------- build products ----------

const products = []
const problems = []
const used = new Set()
let existingHandles = new Set()
if (args.existing) {
  const audit = JSON.parse(fs.readFileSync(args.existing, 'utf8'))
  existingHandles = new Set((audit.products || []).map((p) => p.handle))
}

const seq = {}
for (const d of listings) {
  const oldSlug = oldSeries[d.series?._ref]
  const series = SERIES[oldSlug]
  if (!series) {
    problems.push(`UNMAPPED series for "${d.title}" (series ref ${d.series?._ref}, slug ${oldSlug})`)
    continue
  }
  const rename = (s) => String(s).replace(new RegExp(escapeRe(series.oldName), 'gi'), series.name)
  const title = series.oldName !== series.name ? rename(d.title) : d.title
  // Handle comes from the cleaned title, not the old slug (some old slugs were pasted from a
  // description sentence and do not describe the rod).
  let handle = title.toLowerCase().replace(/["']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  const base = handle
  let n = 2
  while (used.has(handle) || existingHandles.has(handle)) handle = `${base}-${n++}`
  used.add(handle)

  const specs = parseTitle(d.title, series)
  const missing = Object.entries(specs)
    .filter(([k, v]) => !v && !(series.water === 'ice' && (k === 'power' || k === 'action')))
    .map(([k]) => k)
  if (missing.length) problems.push(`Could not read ${missing.join(', ')} from: ${d.title}`)

  const paras = paragraphsHtml(rename(d.description))
  const plainFirst = rename(String(d.description || '').split(/\n\s*\n/)[0] || '').trim()
  const extra = series.water === 'open-water' ? parseLineAndLure(d.description) : { lure_weight: '', line_weight: '' }

  seq[oldSlug] = (seq[oldSlug] || 0) + 1
  const images = (d.images || [])
    .map((i) => String(i._sanityAsset || '').replace(/^image@file:\/\/\.\/images\//, ''))
    .filter(Boolean)
    .map((f) => `https://cdn.sanity.io/images/${OLD_PROJECT_ID}/production/${f}`)

  products.push({
    handle,
    title,
    oldTitle: d.title,
    seriesSlug: oldSlug,
    series,
    water: series.water,
    price: Number(d.price),
    qty: Number(d.stock) || 0,
    available: d.available !== false,
    sku: `${SKU_PREFIX}-${series.abbr}-${String(seq[oldSlug]).padStart(2, '0')}`,
    bodyHtml: paras.join(''),
    metafields: { ...specs, ...extra, short_description: plainFirst },
    images,
  })
}

// ---------- CSV ----------

const HEADERS = [
  'Handle', 'Title', 'Body (HTML)', 'Vendor', 'Type', 'Tags', 'Published', 'Status',
  'Option1 Name', 'Option1 Value', 'Variant SKU', 'Variant Grams', 'Variant Inventory Tracker',
  'Variant Inventory Qty', 'Variant Inventory Policy', 'Variant Fulfillment Service', 'Variant Price',
  'Variant Requires Shipping', 'Variant Taxable', 'Image Src', 'Image Position', 'Image Alt Text',
  ...METAFIELDS.map(([k, label]) => `${label} (product.metafields.${METAFIELD_NS}.${k})`),
]
const csvCell = (v) => {
  const s = v == null ? '' : String(v)
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}
const rows = [HEADERS.map(csvCell).join(',')]
for (const p of products) {
  const first = {
    Handle: p.handle,
    Title: p.title,
    'Body (HTML)': p.bodyHtml,
    Vendor: VENDOR,
    Type: PRODUCT_TYPE[p.water],
    Tags: [p.water, p.seriesSlug].join(', '),
    Published: 'FALSE',
    Status: STATUS,
    'Option1 Name': 'Title',
    'Option1 Value': 'Default Title',
    'Variant SKU': p.sku,
    'Variant Grams': '', // real weights are a Phase 8B-3 shipping task
    'Variant Inventory Tracker': 'shopify',
    'Variant Inventory Qty': p.qty,
    'Variant Inventory Policy': 'deny',
    'Variant Fulfillment Service': 'manual',
    'Variant Price': p.price.toFixed(2),
    'Variant Requires Shipping': 'TRUE',
    'Variant Taxable': 'TRUE',
    'Image Src': p.images[0] || '',
    'Image Position': p.images[0] ? 1 : '',
    'Image Alt Text': p.images[0] ? p.title : '',
  }
  METAFIELDS.forEach(([k, label]) => {
    first[`${label} (product.metafields.${METAFIELD_NS}.${k})`] = p.metafields[k] || ''
  })
  rows.push(HEADERS.map((h) => csvCell(first[h])).join(','))
  p.images.slice(1).forEach((src, i) => {
    const r = { Handle: p.handle, 'Image Src': src, 'Image Position': i + 2, 'Image Alt Text': p.title }
    rows.push(HEADERS.map((h) => csvCell(r[h])).join(','))
  })
}

// ---------- report ----------

const money = (n) => (n == null ? 'n/a' : `$${Number(n).toFixed(2)}`)
const bySeries = {}
for (const p of products) (bySeries[p.seriesSlug] = bySeries[p.seriesSlug] || []).push(p)

const lines = []
lines.push('# In-stock import report', '', `Source: ${path.basename(exportDir)}. ${listings.length} listings read, ${products.length} products built, ${products.reduce((n, p) => n + p.images.length, 0)} photos.`, '')
lines.push('## Series mapping, stock and prices', '')
lines.push('| Series (current name) | Old slug / tag | Products | Photos | Import prices | Chris Dec 7 starting price | Custom Rod Build base (Nov 20) | Flags |', '|---|---|---|---|---|---|---|---|')
for (const [slug, s] of Object.entries(SERIES)) {
  const list = bySeries[slug] || []
  const prices = [...new Set(list.map((p) => p.price))].sort((a, b) => a - b)
  const min = prices[0]
  const flags = []
  if (!list.length && !s.hidden) flags.push('NO STOCK')
  if (CHRIS_STARTING[slug] != null && min != null && min !== CHRIS_STARTING[slug]) flags.push(`min ${money(min)} differs from Chris ${money(CHRIS_STARTING[slug])}`)
  if (BUILDER_BASE[slug] != null && min != null && min !== BUILDER_BASE[slug]) flags.push(`build base ${money(BUILDER_BASE[slug])} vs stock ${money(min)}`)
  if (s.oldName !== s.name && !s.hidden) flags.push(`renamed from ${s.oldName}`)
  lines.push(`| ${s.name} | ${slug} | ${list.length} | ${list.reduce((n, p) => n + p.images.length, 0)} | ${prices.map(money).join(', ') || 'n/a'} | ${money(CHRIS_STARTING[slug])} | ${money(BUILDER_BASE[slug])} | ${flags.join('; ') || 'ok'} |`)
}
lines.push(`| Ice Reaper | ice-reaper | 0 | 0 | n/a | ${money(CHRIS_STARTING['ice-reaper'])} | none (no variant yet) | New series, coming soon until products exist |`, '')
const empty = LIVE_SERIES_NEEDING_STOCK.filter((s) => !(bySeries[s] || []).length)
lines.push('## Live series still empty after this import', '', empty.length ? empty.map((s) => `- ${SERIES[s].name} (${s})`).join('\n') : 'None.', '')
lines.push('## Problems', '', problems.length ? problems.map((p) => `- ${p}`).join('\n') : 'None.', '')
const unavailable = products.filter((p) => !p.available || p.qty === 0)
lines.push('## Listings that were unavailable or had 0 stock in the old CMS', '', unavailable.length ? unavailable.map((p) => `- ${p.title} (available ${p.available}, stock ${p.qty})`).join('\n') : 'None.', '')
lines.push('## Renamed handles (collided with an existing Shopify product)', '', products.filter((p) => /-\d+$/.test(p.handle) && existingHandles.size).map((p) => `- ${p.handle}`).join('\n') || 'None (or --existing not given).', '')
lines.push('## Product list', '', '| Handle | Series | Price | Qty | Parsed length / blank / thread / grip |', '|---|---|---|---|---|')
for (const p of products) {
  const m = p.metafields
  lines.push(`| ${p.handle} | ${p.series.name} | ${money(p.price)} | ${p.qty} | ${m.rod_length} / ${m.blank} / ${m.thread_color} / ${m.grip_description} |`)
}

const outDir = path.resolve(args.out || DEFAULT_OUT)
fs.mkdirSync(outDir, { recursive: true })
fs.writeFileSync(path.join(outDir, 'shopify-rods-import.csv'), '\uFEFF' + rows.join('\r\n') + '\r\n')
fs.writeFileSync(path.join(outDir, 'import-report.md'), lines.join('\n') + '\n')
fs.writeFileSync(
  path.join(outDir, 'manifest.json'),
  JSON.stringify(products.map((p) => ({ handle: p.handle, title: p.title, series: p.seriesSlug, water: p.water, price: p.price, qty: p.qty, images: p.images.length })), null, 2),
)

console.log(`Built ${products.length} products (${rows.length - 1} CSV rows) into ${outDir}`)
console.log(`Problems: ${problems.length}. Empty live series: ${empty.join(', ') || 'none'}`)

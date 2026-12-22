// Phase L1A: inventory audit of in-stock rods from a Shopify product export CSV. No API calls.
//
//   node scripts/instock/inventory-audit.mjs [--csv <path>]
//
// Input:  scripts/input/products_export.csv (Shopify admin > Products > Export, all products, all
//         fields). Gitignored, never commit it.
// Output: scripts/output/inventory-audit.md (gitignored).
//
// Every in-stock rod is one of a kind, so each rod variant should be:
//   Variant Inventory Tracker = shopify   (Shopify tracks it, so it hits 0 when sold)
//   Variant Inventory Qty     = 1
//   Variant Inventory Policy  = deny      (continue = keeps selling at 0)
// Rods at 0 are listed in their own section (sold, or never restocked). They are not raised.
//
// In-stock rods = Tags include `ice` or `open-water`, minus the builder helpers (tag `builder`,
// title `Custom Rod Build` or `Build Options`). The export repeats the Handle on extra image rows;
// only rows with variant data (a Variant Price) count as variants. Product-level columns (Title, Tags,
// Status) are only on a product's first row.
//
// If scripts/output/delete-list.md exists (from contact-sheet.mjs), rods on it are marked "on the
// delete list" so they can be skipped.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '../..')
const argv = process.argv.slice(2)
const CSV = argv.includes('--csv') ? path.resolve(argv[argv.indexOf('--csv') + 1]) : path.join(ROOT, 'scripts/input/products_export.csv')
const OUT = path.join(ROOT, 'scripts/output/inventory-audit.md')
const DELETE_LIST = path.join(ROOT, 'scripts/output/delete-list.md')

const HELPER_TITLES = new Set(['Custom Rod Build', 'Build Options'])

// RFC 4180 CSV: quoted fields, doubled quotes, newlines inside quotes.
function parseCsv(text) {
	const rows = []
	let row = []
	let field = ''
	let quoted = false
	for (let i = 0; i < text.length; i++) {
		const c = text[i]
		if (quoted) {
			if (c === '"') {
				if (text[i + 1] === '"') {
					field += '"'
					i++
				} else quoted = false
			} else field += c
		} else if (c === '"') quoted = true
		else if (c === ',') {
			row.push(field)
			field = ''
		} else if (c === '\n') {
			row.push(field)
			rows.push(row)
			row = []
			field = ''
		} else if (c !== '\r') field += c
	}
	if (field || row.length) {
		row.push(field)
		rows.push(row)
	}
	return rows
}

if (!fs.existsSync(CSV)) {
	console.error(`No export at ${CSV}. Save the Shopify product export there, or pass --csv <path>.`)
	process.exit(1)
}

const [header, ...data] = parseCsv(fs.readFileSync(CSV, 'utf8').replace(/^\uFEFF/, ''))
const col = (name) => {
	const i = header.indexOf(name)
	if (i === -1) throw new Error(`Column "${name}" not in the CSV header. Export with all fields.`)
	return i
}
const C = {
	handle: col('Handle'),
	title: col('Title'),
	tags: col('Tags'),
	status: col('Status'),
	price: col('Variant Price'),
	sku: col('Variant SKU'),
	option1: col('Option1 Value'),
	tracker: col('Variant Inventory Tracker'),
	qty: col('Variant Inventory Qty'),
	policy: col('Variant Inventory Policy'),
}

// ---------- group rows by handle ----------

const products = new Map()
for (const r of data) {
	const handle = r[C.handle]
	if (!handle) continue
	if (!products.has(handle)) products.set(handle, { handle, title: '', tags: [], status: '', variants: [] })
	const p = products.get(handle)
	if (r[C.title]) p.title = r[C.title]
	if (r[C.tags]) p.tags = r[C.tags].split(',').map((t) => t.trim()).filter(Boolean)
	if (r[C.status]) p.status = r[C.status]
	if (r[C.price] !== '') {
		p.variants.push({
			option: r[C.option1],
			sku: r[C.sku],
			tracker: r[C.tracker],
			qty: r[C.qty] === '' ? null : Number(r[C.qty]),
			policy: r[C.policy],
		})
	}
}

const isRod = (p) =>
	(p.tags.includes('ice') || p.tags.includes('open-water')) && !p.tags.includes('builder') && !HELPER_TITLES.has(p.title)
const rods = [...products.values()].filter(isRod)

const onDeleteList = new Set()
if (fs.existsSync(DELETE_LIST)) {
	for (const m of fs.readFileSync(DELETE_LIST, 'utf8').matchAll(/^\| \[.\] \| \d+ \| .*? \| `([^`]+)`/gm)) onDeleteList.add(m[1])
}

const series = (p) => p.tags.find((t) => t !== 'ice' && t !== 'open-water') || '(no series tag)'

// ---------- audit ----------

const flagged = []
const atZero = []
const noVariant = []
const multiVariant = []

for (const p of rods) {
	if (!p.variants.length) {
		noVariant.push(p)
		continue
	}
	if (p.variants.length > 1) multiVariant.push(p)
	const problems = []
	let zero = false
	for (const v of p.variants) {
		const label = p.variants.length > 1 ? `variant "${v.option}": ` : ''
		if (v.tracker !== 'shopify') problems.push(`${label}inventory not tracked (tracker is "${v.tracker || 'blank'}", should be shopify)`)
		if (v.policy === 'continue') problems.push(`${label}keeps selling at 0 (policy is continue, should be deny)`)
		if (v.tracker === 'shopify') {
			if (v.qty === 0) zero = true
			else if (v.qty !== 1) problems.push(`${label}quantity is ${v.qty ?? 'blank'}, should be 1`)
		}
	}
	if (problems.length) flagged.push({ p, problems })
	if (zero) atZero.push(p)
}

// ---------- report ----------

const bySeries = (a, b) => series(a.p ?? a).localeCompare(series(b.p ?? b)) || (a.p ?? a).title.localeCompare((b.p ?? b).title)
flagged.sort(bySeries)
atZero.sort(bySeries)

const del = (p) => (onDeleteList.has(p.handle) ? ' **(on the delete list: skip)**' : '')
const statusNote = (p) => (p.status && p.status !== 'active' ? ` (status: ${p.status})` : '')
const today = new Date().toISOString().slice(0, 10)
const csvName = path.relative(ROOT, CSV).replace(/\\/g, '/')
const toFix = flagged.filter(({ p }) => !onDeleteList.has(p.handle)).length

const lines = [
	`# In-stock rod inventory audit (${today})`,
	'',
	`From \`${csvName}\`. ${products.size} products in the export, ${rods.length} in-stock rods (tag \`ice\` or \`open-water\`, builder helpers excluded).`,
	onDeleteList.size ? `Rods on \`scripts/output/delete-list.md\` (${onDeleteList.size}) are marked; fix them only if Chris keeps them.` : 'No delete list found, so no rods are marked for deletion.',
	'',
	'Every rod should be: inventory tracked by Shopify, quantity 1, "Continue selling when out of stock" off. Fix in Shopify admin > Products > select the rods > Bulk edit (columns: Inventory tracked, Available, Continue selling when out of stock).',
	'',
	`## Needs fixing (${flagged.length}, ${toFix} not on the delete list)`,
	'',
	...(flagged.length
		? ['| Series | Title | Handle | What is wrong |', '|---|---|---|---|', ...flagged.map(({ p, problems }) => `| ${series(p)} | ${p.title.replace(/\|/g, '/')}${statusNote(p)}${del(p)} | \`${p.handle}\` | ${problems.join('; ')} |`)]
		: ['None. Every rod is tracked, quantity 1, and stops selling at 0.']),
	'',
	`## At 0 (${atZero.length})`,
	'',
	'Sold, or not restocked. Not raised by default: once L1B is live these drop off the site on their own. Only set one back to 1 if Chris still has that rod.',
	'',
	...(atZero.length
		? ['| Series | Title | Handle |', '|---|---|---|', ...atZero.map((p) => `| ${series(p)} | ${p.title.replace(/\|/g, '/')}${statusNote(p)}${del(p)} | \`${p.handle}\` |`)]
		: ['None.']),
	'',
]
if (multiVariant.length || noVariant.length) {
	lines.push('## Odd ones', '')
	for (const p of multiVariant) lines.push(`- \`${p.handle}\`: ${p.variants.length} variants. A one-of-a-kind rod should have one.${del(p)}`)
	for (const p of noVariant) lines.push(`- \`${p.handle}\`: no variant rows in the export.${del(p)}`)
	lines.push('')
}

fs.mkdirSync(path.dirname(OUT), { recursive: true })
fs.writeFileSync(OUT, lines.join('\n'))
console.log(`${rods.length} rods audited: ${flagged.length} need fixing (${toFix} not on the delete list), ${atZero.length} at 0, ${multiVariant.length} with more than one variant. Wrote scripts/output/inventory-audit.md`)

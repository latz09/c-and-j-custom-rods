// Phase 8D: put the processed photos at public URLs Shopify can download during a CSV import.
//
// Target: a THROWAWAY dataset in the new Sanity project (vx4e4v7t), not `production`. Sanity's asset CDN
// (cdn.sanity.io) is public, outside the Vercel preview password, and Shopify already downloaded from it
// in the 8C-A import. Cleanup is deleting the whole dataset afterwards.
//
// Jordan runs (writes to Sanity, so never run without his OK):
//   cd ../cms && npx sanity dataset create photo-staging --visibility public     (once)
//   node --env-file=.env.local scripts/photos/host-sanity.mjs                      dry run: lists what would upload
//   node --env-file=.env.local scripts/photos/host-sanity.mjs --go [--handle <h>]  upload
//   node --env-file=.env.local scripts/photos/host-sanity.mjs --go --originals     also host the ORIGINALS of the
//                                     2 rods not in the import CSV (their rollback copy; keys "orig:<handle>/<pos>")
//   cd ../cms && npx sanity dataset delete photo-staging                          cleanup, after the import is verified
//
// Needs SANITY_PHOTO_TOKEN in .env.local: an Editor token for project vx4e4v7t (sanity.io/manage > API > Tokens).
// Writes scripts/photos/output/hosted.json: { "<handle>/<position>": { url, assetId } }. Re-runs skip
// entries already in hosted.json.

import fs from 'node:fs'
import path from 'node:path'
import { createClient } from '@sanity/client'

const PROJECT_ID = 'vx4e4v7t'
const OUT = path.resolve('scripts/photos/output')
const args = process.argv.slice(2)
const go = args.includes('--go')
const dataset = args.includes('--dataset') ? args[args.indexOf('--dataset') + 1] : 'photo-staging'
const onlyHandles = args.flatMap((a, i) => (a === '--handle' ? [args[i + 1]] : []))
const originals = args.includes('--originals')

if (dataset === 'production') {
  console.error('Refusing to upload into production. Use the throwaway dataset (default photo-staging).')
  process.exit(1)
}

const manifest = JSON.parse(fs.readFileSync(path.join(OUT, 'manifest.json'), 'utf8'))
const hostedPath = path.join(OUT, 'hosted.json')
const hosted = fs.existsSync(hostedPath) ? JSON.parse(fs.readFileSync(hostedPath, 'utf8')) : {}

const jobs = []
const missing = []
for (const m of manifest) {
  if (onlyHandles.length && !onlyHandles.includes(m.handle)) continue
  for (const img of m.images) {
    const key = `${m.handle}/${img.position}`
    const file = path.join(OUT, 'processed', m.handle, `${img.position}.webp`)
    if (!fs.existsSync(file)) { missing.push(key); continue }
    if (hosted[key]) continue
    jobs.push({ key, file, filename: `${m.handle}-${img.position}.webp`, type: 'image/webp' })
  }
  if (originals && m.source === 'shopify') {
    for (const img of m.images) {
      const key = `orig:${m.handle}/${img.position}`
      if (hosted[key]) continue
      const ext = path.extname(img.file).slice(1)
      jobs.push({ key, file: path.join(OUT, img.file), filename: `orig-${m.handle}-${img.position}.${ext}`, type: ext === 'png' ? 'image/png' : 'image/jpeg' })
    }
  }
}

console.log(`Dataset: ${PROJECT_ID}/${dataset}. To upload: ${jobs.length}. Already hosted: ${Object.keys(hosted).length}. Not processed yet: ${missing.length}`)
if (missing.length) console.log(`  not processed: ${missing.slice(0, 10).join(', ')}${missing.length > 10 ? ' ...' : ''}`)
if (!go) {
  console.log('Dry run. Add --go to upload.')
  process.exit(0)
}

const token = process.env.SANITY_PHOTO_TOKEN
if (!token) {
  console.error('Missing SANITY_PHOTO_TOKEN in .env.local')
  process.exit(1)
}
const client = createClient({ projectId: PROJECT_ID, dataset, token, apiVersion: '2025-01-01', useCdn: false })

for (const [i, j] of jobs.entries()) {
  const asset = await client.assets.upload('image', fs.createReadStream(j.file), { filename: j.filename, contentType: j.type })
  hosted[j.key] = { url: asset.url, assetId: asset._id }
  fs.writeFileSync(hostedPath, JSON.stringify(hosted, null, 2))
  console.log(`[${i + 1}/${jobs.length}] ${j.key} -> ${asset.url}`)
}

// Confirm every URL is publicly downloadable without a token (what Shopify will do).
let bad = 0
for (const [key, h] of Object.entries(hosted)) {
  if (onlyHandles.length && !onlyHandles.some((x) => key.startsWith(`${x}/`))) continue
  const res = await fetch(h.url, { method: 'HEAD' })
  if (!res.ok) { bad++; console.error(`NOT PUBLIC ${res.status} ${key} ${h.url}`) }
}
console.log(bad ? `${bad} URLs failed the public check.` : 'All hosted URLs are publicly reachable.')

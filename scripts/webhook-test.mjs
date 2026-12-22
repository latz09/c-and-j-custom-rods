// Tests app/api/shopify-webhook: one correctly signed request (expect 200) and three bad ones
// (expect 401). Never prints the secret.
//
// Usage:
//   node --env-file=.env.local scripts/webhook-test.mjs                      (http://localhost:3000)
//   node --env-file=.env.local scripts/webhook-test.mjs https://<preview-url>
//
// Env:
//   SHOPIFY_WEBHOOK_SECRET   required, the same value the site runs with
//   VERCEL_PROTECTION_BYPASS optional, Vercel's "Protection Bypass for Automation" secret, only for
//                            a preview behind Deployment Protection. Sent as the
//                            x-vercel-protection-bypass header.
//
// The signed request really clears the cache, the same as a Shopify event. Safe to run on the
// live site: the next visit to each page just rebuilds it.

import crypto from 'node:crypto'

const base = (process.argv[2] || 'http://localhost:3000').replace(/\/$/, '')
const url = `${base}/api/shopify-webhook`
const secret = process.env.SHOPIFY_WEBHOOK_SECRET
const bypass = process.env.VERCEL_PROTECTION_BYPASS

if (!secret) {
  console.error('SHOPIFY_WEBHOOK_SECRET is not set. Run with --env-file=.env.local or set it first.')
  process.exit(1)
}

// Shaped like a real inventory_levels/update payload.
const body = JSON.stringify({
  inventory_item_id: 1,
  location_id: 1,
  available: 0,
  updated_at: new Date().toISOString(),
  test: 'scripts/webhook-test.mjs',
})
const sign = (raw, key) => crypto.createHmac('sha256', key).update(raw, 'utf8').digest('base64')

const cases = [
  { name: 'signed with the secret', expect: 200, body, hmac: sign(body, secret) },
  { name: 'signed with a wrong secret', expect: 401, body, hmac: sign(body, `${secret}-wrong`) },
  { name: 'body changed after signing', expect: 401, body: body.replace('"available":0', '"available":1'), hmac: sign(body, secret) },
  { name: 'no signature header', expect: 401, body, hmac: null },
]

console.log(`POST ${url}${bypass ? ' (with protection bypass)' : ''}\n`)
let failed = 0

for (const c of cases) {
  const headers = {
    'Content-Type': 'application/json',
    'X-Shopify-Topic': 'inventory_levels/update',
    'X-Shopify-Shop-Domain': 'webhook-test.local',
    ...(c.hmac && { 'X-Shopify-Hmac-Sha256': c.hmac }),
    ...(bypass && { 'x-vercel-protection-bypass': bypass }),
  }
  try {
    const res = await fetch(url, { method: 'POST', headers, body: c.body, redirect: 'manual' })
    const ok = res.status === c.expect
    if (!ok) failed++
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${String(res.status).padEnd(3)} (expect ${c.expect})  ${c.name}`)
    if (!ok && res.status >= 300 && res.status < 400) {
      console.log(`      redirected to ${res.headers.get('location')}: use the final URL (www or not)`)
    }
    if (!ok && res.status === 401 && c.expect === 200) {
      console.log('      the site is running with a different secret, or Vercel protection blocked it')
    }
  } catch (error) {
    failed++
    console.log(`FAIL  ---  ${c.name}: ${error.message}`)
  }
}

console.log(failed ? `\n${failed} failed` : '\nAll passed. The site log shows one "cleared shopify-catalog" line.')
process.exit(failed ? 1 : 0)

// Shopify webhook: clears the Shopify data cache and every page when a product or its inventory
// changes, so a sold rod leaves the site within seconds and a restocked rod comes back.
//
// Webhooks (Shopify admin > Settings > Notifications > Webhooks, JSON):
//   Inventory level update, Product update, Product creation, Product deletion.
// The topic is not checked on purpose: any correctly signed request refreshes everything. An
// inventory payload names an inventory item, not a product handle, and without the Admin API we
// can't map one to the other. The catalog is small, so a full refresh is cheap.
//
// Security: HMAC-SHA256 of the raw body with SHOPIFY_WEBHOOK_SECRET, base64, compared to the
// X-Shopify-Hmac-Sha256 header in constant time. Bad or missing signature: 401. Missing secret:
// 500. Nothing is refreshed unless the signature checks out.
//
// One refresh per webhook, no delayed second pass. Next 15.5 skips a repeat refresh of the same
// tag inside one request, so a second revalidateTag in after() logs but clears nothing (tested in
// L2). A sold rod is covered anyway: grids drop availableForSale false after the fetch and the rod
// page checks it directly. If Shopify's search lags on a restock, the 60 second revalidate in
// shopifyFetch catches it. Fallback if live tests show lag: handoffs/phase-l2-auto-remove.md.

import crypto from 'node:crypto'
import { revalidatePath, revalidateTag } from 'next/cache'
import { SHOPIFY_CATALOG_TAG } from '@/utils/shopify/shopifyFetch'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function isValidSignature(rawBody, header, secret) {
  if (!header) return false
  const expected = Buffer.from(
    crypto.createHmac('sha256', secret).update(rawBody, 'utf8').digest('base64'),
  )
  const received = Buffer.from(header)
  return expected.length === received.length && crypto.timingSafeEqual(expected, received)
}

// Shopify data cache (60 s) plus every page (10 s revalidate): grids, series pages, product
// pages, the home page's featured product, reels, apparel and builder prices.
function refreshCatalog(topic) {
  revalidateTag(SHOPIFY_CATALOG_TAG)
  revalidatePath('/', 'layout')
  console.log(`[shopify-webhook] cleared ${SHOPIFY_CATALOG_TAG} and all pages (topic: ${topic})`)
}

export async function POST(req) {
  const secret = process.env.SHOPIFY_WEBHOOK_SECRET
  if (!secret) {
    console.error('[shopify-webhook] SHOPIFY_WEBHOOK_SECRET is not set, request rejected')
    return new Response('Webhook not configured', { status: 500 })
  }

  const rawBody = await req.text()
  if (!isValidSignature(rawBody, req.headers.get('x-shopify-hmac-sha256'), secret)) {
    console.warn('[shopify-webhook] invalid or missing signature, rejected')
    return new Response('Invalid signature', { status: 401 })
  }

  const topic = req.headers.get('x-shopify-topic') || 'unknown'
  refreshCatalog(topic)
  return new Response('OK', { status: 200 })
}

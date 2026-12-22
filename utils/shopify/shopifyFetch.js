const domain = process.env.SHOPIFY_STORE_DOMAIN
const token = process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN
const apiVersion = '2026-07'

// Every cached Shopify read carries this tag. The webhook route (app/api/shopify-webhook) clears
// it when Shopify reports a product or inventory change, so a sold or restocked rod shows within
// seconds instead of after the 60 second revalidate.
export const SHOPIFY_CATALOG_TAG = 'shopify-catalog'

// Every server-side Shopify call gives up after this long and throws, so a hung request shows
// the error page (pages) or an inline cart message (cart actions) instead of running to the
// function limit. A timeout is a failure like any other: it never reads as "no product" or
// "no cart", and a failed fetch is never stored in the data cache.
// Note: when Next refreshes a stale cached read in the background it drops the signal, so that
// background refresh has no timeout. The customer is served the cached copy meanwhile.
export const SHOPIFY_TIMEOUT_MS = 8000

/**
 * Storefront API request.
 *
 * Caching:
 * - Default: cached, revalidates every 60s (catalog reads).
 * - `revalidate: n`: cached, revalidates every n seconds.
 * - `cache: 'no-store'`: never cached. Use for every cart read and mutation.
 * - `tags`: cache tags for cached reads. Default [SHOPIFY_CATALOG_TAG], so every catalog read
 *   (grids, series pages, product pages, featured product, builder base prices) is cleared by the
 *   webhook. Ignored with `no-store`.
 */
export async function shopifyFetch({
  query,
  variables,
  cache,
  revalidate = 60,
  tags = [SHOPIFY_CATALOG_TAG],
}) {
  const timeoutMs = SHOPIFY_TIMEOUT_MS
  const cacheOptions =
    cache === 'no-store' ? { cache: 'no-store' } : { next: { revalidate, tags } }

  try {
    const res = await fetch(`https://${domain}/api/${apiVersion}/graphql.json`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Shopify-Storefront-Private-Token': token,
      },
      body: JSON.stringify({ query, variables }),
      // A new signal per call: a shared one would already be spent after its first timeout.
      signal: AbortSignal.timeout(timeoutMs),
      ...cacheOptions,
    })

    // A non-OK status must throw, never read as "no product": the rod page shows the sold page
    // only for a clean answer with no product (see app/shop/rods/[slug]/page.js).
    if (!res.ok) throw new Error(`Shopify API responded ${res.status}`)

    const json = await res.json()

    if (json.errors) {
      console.error('Shopify GraphQL errors:', JSON.stringify(json.errors, null, 2))
      throw new Error('Shopify API request failed')
    }

    return json.data
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      const timeoutError = new Error(`Shopify API timed out after ${timeoutMs}ms`)
      console.error('shopifyFetch error:', timeoutError.message)
      throw timeoutError
    }
    console.error('shopifyFetch error:', error)
    throw error
  }
}
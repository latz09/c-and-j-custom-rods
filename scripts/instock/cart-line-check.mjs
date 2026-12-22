// Read only. Prints what the Storefront API returns for every line of one cart, so we can see the
// real shape of a sold or archived rod's line (L1B.6).
//
// Get the cart ID from the browser: DevTools > Application > Cookies > the site > `cj_cart_id`
// (it starts with gid://shopify/Cart/). Then, from the repo root:
//   node --env-file=.env.local scripts/instock/cart-line-check.mjs "<cookie value>"
// Encoded (gid%3A%2F%2F...) or decoded (gid://...) both work; keep the ?key= part. Quote it.
//
// Same API version and token as the site. Never prints the token. Writes nothing.

const domain = process.env.SHOPIFY_STORE_DOMAIN
const token = process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN
// DevTools may show the cookie URL-encoded (gid%3A%2F%2Fshopify%2FCart%2F...%3Fkey%3D...) or
// decoded (gid://shopify/Cart/...?key=...). Accept both. The ?key= part is part of the cart ID:
// keep it, or Shopify returns no cart.
function normalizeCartId(raw) {
  let id = (raw || '').trim().replace(/^["']|["']$/g, '')
  if (id.startsWith('cj_cart_id=')) id = id.slice('cj_cart_id='.length)
  for (let i = 0; i < 2 && /%[0-9A-Fa-f]{2}/.test(id); i++) {
    try {
      id = decodeURIComponent(id)
    } catch {
      break
    }
  }
  return id
}

const cartId = normalizeCartId(process.argv[2])

if (!domain || !token) {
  console.error('Missing Shopify env. Run with: node --env-file=.env.local ...')
  process.exit(1)
}
if (!cartId.startsWith('gid://shopify/Cart/')) {
  console.error('Pass the cart ID (cookie cj_cart_id), encoded or not, e.g. "gid://shopify/Cart/abc?key=..."')
  process.exit(1)
}

const QUERY = `
  query CartLineCheck($cartId: ID!) {
    cart(id: $cartId) {
      id
      totalQuantity
      lines(first: 100) {
        nodes {
          id
          quantity
          attributes { key value }
          merchandise {
            __typename
            ... on ProductVariant {
              id
              title
              availableForSale
              quantityAvailable
              product { handle title availableForSale }
            }
          }
        }
      }
    }
  }
`

console.log('Cart ID:', cartId.replace(/key=.*/, 'key=(hidden)'))
const res = await fetch(`https://${domain}/api/2026-07/graphql.json`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Shopify-Storefront-Private-Token': token,
  },
  body: JSON.stringify({ query: QUERY, variables: { cartId } }),
})
console.log('HTTP', res.status)
const json = await res.json()

if (json.errors) {
  // quantityAvailable needs the unauthenticated_read_product_inventory scope. If that's the
  // error, the rest of the answer is still printed below.
  console.log('GraphQL errors:', JSON.stringify(json.errors, null, 2))
}

const cart = json.data?.cart
if (!cart) {
  console.log('Cart: null (expired, checked out, or a bad ID)')
  process.exit(0)
}

console.log(`Cart totalQuantity: ${cart.totalQuantity}, lines: ${cart.lines.nodes.length}`)
for (const line of cart.lines.nodes) {
  const isBuild = line.attributes.some((a) => a.key === '_buildId')
  console.log(`\nLine ${line.id}${isBuild ? ' (build line)' : ''}`)
  console.log('  quantity:', line.quantity)
  console.log('  merchandise:', JSON.stringify(line.merchandise, null, 2).replace(/\n/g, '\n  '))
}

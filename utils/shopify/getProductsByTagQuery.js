// Called as getProductsByTagQuery("tag:'open-water' AND tag:'panfish-spinning'", ROD_LIST_OPTIONS)
// from the series page and the In-Stock Rods page.
//
// options:
// - first: page size, 250 max (Storefront limit). Warns when Shopify says there are more.
// - newestFirst: sortKey CREATED_AT, reverse true (without reverse, CREATED_AT is oldest first).
// - availableOnly: filters in the Shopify query (available_for_sale:true), so sold rods never take
//   up a slot, and drops anything unavailable again after the fetch as a safety net.

import { shopifyFetch } from './shopifyFetch'

const PRODUCTS_BY_QUERY = `
  query GetProductsByQuery($query: String!, $first: Int!, $sortKey: ProductSortKeys, $reverse: Boolean) {
    products(first: $first, query: $query, sortKey: $sortKey, reverse: $reverse) {
      edges {
        node {
          id
          title
          handle
          tags
          featuredImage { url altText }
          images(first: 2) { edges { node { url altText } } }
          priceRange { minVariantPrice { amount currencyCode } }
          availableForSale
        }
      }
      pageInfo { hasNextPage }
    }
  }
`

export async function getProductsByTagQuery(
  query,
  { first = 50, newestFirst = false, availableOnly = false } = {},
) {
  const data = await shopifyFetch({
    query: PRODUCTS_BY_QUERY,
    variables: {
      query: availableOnly ? `(${query}) AND available_for_sale:true` : query,
      first,
      ...(newestFirst && { sortKey: 'CREATED_AT', reverse: true }),
    },
  })

  if (data?.products?.pageInfo?.hasNextPage) {
    console.warn(`getProductsByTagQuery: more than ${first} products for "${query}", grid is cut off`)
  }

  const products = data?.products?.edges?.map((e) => e.node) ?? []
  return availableOnly ? products.filter((p) => p.availableForSale) : products
}

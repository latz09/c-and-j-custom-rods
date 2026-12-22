// Feeds the three hub pages (in-stock rods, reels, apparel).
//
// options (rods pass ROD_LIST_OPTIONS; reels and apparel use the defaults, Shopify's collection order):
// - first: page size, 250 max (Storefront limit). Warns when Shopify says there are more.
// - newestFirst: sortKey CREATED, reverse true (without reverse, CREATED is oldest first).
// - warnIfCutOff: false when asking for fewer on purpose (the home page's newest rod, first: 1).
// - availableOnly: filters in the query (filters: [{ available: true }]), so sold products never
//   take up a slot, and drops anything unavailable again after the fetch as a safety net.

import { shopifyFetch } from './shopifyFetch'

const COLLECTION_PRODUCTS_QUERY = `
  query GetCollectionProducts(
    $handle: String!
    $first: Int!
    $sortKey: ProductCollectionSortKeys
    $reverse: Boolean
    $filters: [ProductFilter!]
  ) {
    collection(handle: $handle) {
      title
      products(first: $first, sortKey: $sortKey, reverse: $reverse, filters: $filters) {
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
            variants(first: 20) {
              edges {
                node {
                  image { url altText }
                  selectedOptions { name value }
                }
              }
            }
          }
        }
        pageInfo { hasNextPage }
      }
    }
  }
`

export async function getProductsByCollection(
  handle,
  { first = 50, newestFirst = false, availableOnly = false, warnIfCutOff = true } = {},
) {
  const data = await shopifyFetch({
    query: COLLECTION_PRODUCTS_QUERY,
    variables: {
      handle,
      first,
      ...(newestFirst && { sortKey: 'CREATED', reverse: true }),
      ...(availableOnly && { filters: [{ available: true }] }),
    },
  })

  if (warnIfCutOff && data?.collection?.products?.pageInfo?.hasNextPage) {
    console.warn(`getProductsByCollection: more than ${first} products in "${handle}", grid is cut off`)
  }

  const products = data?.collection?.products?.edges?.map((e) => e.node) ?? []
  return availableOnly ? products.filter((p) => p.availableForSale) : products
}

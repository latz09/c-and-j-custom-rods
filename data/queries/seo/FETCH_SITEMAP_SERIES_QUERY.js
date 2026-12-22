// Series URLs for app/sitemap.js. Only live series: inStockStatus "live" for /shop/rods/[slug],
// builderStatus "live" for /shop/custom/[series]. Hidden, comingSoon and unset are left out.
export const FETCH_SITEMAP_SERIES_QUERY = `{
  "inStock": *[_type == "rodSeries" && inStockStatus == "live"] | order(order asc){ slug, _updatedAt },
  "builder": *[_type == "rodSeries" && builderStatus == "live"] | order(order asc){ slug, _updatedAt }
}`

// Every in-stock rod grid: newest first, available rods only, up to the Storefront max of 250
// (57 rods on Dec 22, so the old default of 50 was cutting off the In-Stock Rods grid).
// Pass to getProductsByTagQuery and getProductsByCollection. Reels and apparel don't use it.
export const ROD_LIST_OPTIONS = { first: 250, newestFirst: true, availableOnly: true };

import { notFound } from 'next/navigation'
import { getProductByHandle } from '@/utils/shopify/getProductByHandle'
import { getProductsByCollection } from '@/utils/shopify/getProductsByCollection'
import { fetchSeoSettings } from '@/utils/cms/fetchSeoSettings'
import { seoMetadata, metaDescription, notFoundMetadata } from '@/utils/seo/buildPageMetadata'
import PageContainer from '@/components/animations/PageContainer'
import ReelProductDetail from '@/components/sections/reels/ReelProductDetail'

// Missing product: the 404, a title only and no canonical (notFoundMetadata).
export async function generateMetadata({ params }) {
  const { slug } = await params
  const [product, site] = await Promise.all([getProductByHandle(slug), fetchSeoSettings()])
  if (!product) return notFoundMetadata()

  return seoMetadata({
    site,
    path: `/shop/reels/${slug}`,
    title: product.title,
    description: metaDescription(product.description, site?.defaultDescription),
    image: product.featuredImage?.url,
  })
}

const ReelProductPage = async ({ params }) => {
  const { slug } = await params

  const [product, allReels] = await Promise.all([
    getProductByHandle(slug),
    getProductsByCollection('reels'),
  ])

  if (!product) notFound()

  return (
    <PageContainer>
      <ReelProductDetail product={product} allReels={allReels} />
    </PageContainer>
  )
}

export default ReelProductPage
export const revalidate = 10
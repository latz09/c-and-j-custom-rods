import { notFound } from 'next/navigation'
import { getProductByHandle } from '@/utils/shopify/getProductByHandle'
import { getProductsByCollection } from '@/utils/shopify/getProductsByCollection'
import { fetchSeoSettings } from '@/utils/cms/fetchSeoSettings'
import { seoMetadata, metaDescription, notFoundMetadata } from '@/utils/seo/buildPageMetadata'
import PageContainer from '@/components/animations/PageContainer'
import ApparelProductDetail from '@/components/sections/apparel/ApparelProductDetail'
import CallToAction from '@/components/ui/CallToActions'

// Missing product: the 404, a title only and no canonical (notFoundMetadata).
export async function generateMetadata({ params }) {
  const { slug } = await params
  const [product, site] = await Promise.all([getProductByHandle(slug), fetchSeoSettings()])
  if (!product) return notFoundMetadata()

  return seoMetadata({
    site,
    path: `/shop/apparel/${slug}`,
    title: product.title,
    description: metaDescription(product.description, site?.defaultDescription),
    image: product.featuredImage?.url,
  })
}

const ApparelProductPage = async ({ params }) => {
  const { slug } = await params

  const [product, allApparel] = await Promise.all([
    getProductByHandle(slug),
    getProductsByCollection('apparel'),
  ])

  if (!product) notFound()

  return (
    <PageContainer>
      <ApparelProductDetail product={product} allApparel={allApparel} />
      		<CallToAction variant='triple' />
    </PageContainer>
  )
}

export default ApparelProductPage
export const revalidate = 10
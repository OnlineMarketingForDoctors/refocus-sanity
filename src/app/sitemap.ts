import type { MetadataRoute } from 'next'
import { sanityFetch } from '@/sanity/lib/client'
import { getCategories } from '@/sanity/lib/data'
import { categoryPath, PATH } from '@/sanity/lib/queries'
import { abs } from '@/lib/site'

// Built on every request: as an ISR route, Vercel kept serving the copy from the last deploy (December 2026,
// a page hidden in the Studio stayed listed), while pages and llms.txt refreshed. One small query per crawl.
export const dynamic = 'force-dynamic'

/**
 * sitemap.xml: every published page, hub, service and written blog post, plus the blog category
 * pages. Leaves out hidden pages (hidePage), posts without a body and pages and categories
 * marked "Hide this page from search engines" (the thank-you pages).
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const docs = await sanityFetch<{ path: string; updated: string }[]>({
    query: `*[_type in ["page", "hub", "service", "post"] && defined(slug.current) && hidePage != true && seo.noIndex != true
      && !(_type == "post" && !defined(body))]{ "path": ${PATH}, "updated": coalesce(updatedAt, _updatedAt) } | order(path asc)`,
    tags: ['page', 'hub', 'service', 'post'],
  })
  const categories = await getCategories()
  return [
    ...docs.map((d) => ({ url: abs(d.path), lastModified: d.updated })),
    ...categories.filter((c) => c.slug && !c.seo?.noIndex).map((c) => ({ url: abs(categoryPath(c.slug as string)), lastModified: c._updatedAt })),
  ]
}

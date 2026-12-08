import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { LegacyBehaviors } from '@/components/client/LegacyBehaviors'
import { RevealObserver } from '@/components/client/Reveal'
import { breadcrumbLd, JsonLd, organizationRefLd, webPageLd } from '@/components/JsonLd'
import { getSettings } from '@/sanity/lib/data'
import { SectionRenderer } from '@/components/sections'
import { getCategories, getDocByPath } from '@/sanity/lib/data'
import { getRouteMap } from '@/sanity/lib/resolve'
import { abs } from '@/lib/site'
import { openGraph, shareImage } from '@/lib/share'
import type { Section } from '@/sanity/types'
import { categoryPath } from '@/sanity/lib/queries'

/**
 * Blog category pages (/neuro-blog/category/<slug>/): the Neuro Blog page's own sections, with the hero
 * retitled for the category, the featured post dropped and the article grid filtered to the
 * category. Title, intro and SEO come from the category document.
 */

export const revalidate = 60
export const dynamicParams = true

type Props = { params: Promise<{ slug: string }> }

export async function generateStaticParams() {
  return (await getCategories()).filter((c) => c.slug).map((c) => ({ slug: c.slug as string }))
}

async function load(slug: string) {
  const category = (await getCategories()).find((c) => c.slug === slug)
  if (!category) return null
  const blog = await getDocByPath(['neuro-blog'])
  const blogPath = (await getRouteMap()).get('page-neuro-blog')?.path ?? '/neuro-blog/'
  return { category, blog, blogPath }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await load((await params).slug)
  if (!data) return {}
  const { category, blog } = data
  const settings = await getSettings()
  const path = categoryPath(category.slug as string)
  const title = category.seo?.title || `${category.title} Articles | Refocus Neuro Blog`
  const description = category.seo?.description || category.description
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: abs(path) },
    // SEO → "Hide this page from search engines" keeps it noindexed after launch too.
    ...(category.seo?.noIndex ? { robots: { index: false, follow: true } } : {}),
    openGraph: openGraph(settings.title, { title, description, url: abs(path), images: shareImage(blog, settings.defaultSeo?.ogImage) }),
  }
}

export default async function CategoryPage({ params }: Props) {
  const data = await load((await params).slug)
  if (!data) notFound()
  const { category, blog, blogPath } = data
  const heading = category.heading || `${category.title} articles`
  const sections: Section[] = (blog?.sections ?? [])
    .filter((s) => !(s._type === 'postFeedSection' && s.variant === 'featured'))
    .map((s) => {
      if (s._type === 'heroSection') return { ...s, eyebrow: 'Neuro Blog', h1: heading, h1Rich: undefined, sub: category.description || s.sub, ctas: [] }
      if (s._type === 'postFeedSection' && s.variant !== 'featured')
        return { ...s, source: 'category', category: { _id: category._id, title: category.title }, skip: 0, activeCategory: category.slug, heading: `All ${category.title} articles`, emptyText: s.emptyText || 'No articles in this topic yet.' }
      return s
    })
  const path = categoryPath(category.slug as string)
  const trail = [
    { name: 'Home', path: '/' },
    { name: 'Neuro Blog', path: blogPath },
    { name: category.title, path },
  ]
  return (
    <>
      {/* Scroll anchor for client-side navigation (see RoutePage): the wrapper below has no box. */}
      <div aria-hidden="true" style={{ height: 0 }} />
      <div className="tpl-blogIndex" style={{ display: 'contents' }}>
        <SectionRenderer sections={sections} crumbs={trail} />
      </div>
      <JsonLd
        data={[
          breadcrumbLd(trail),
          organizationRefLd(await getSettings()),
          webPageLd({ path, name: category.seo?.title || heading, description: category.seo?.description || category.description, dateModified: category._updatedAt }, { type: 'CollectionPage', breadcrumb: true }),
        ]}
      />
      <RevealObserver />
      <LegacyBehaviors />
    </>
  )
}

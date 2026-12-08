import { categoryPath } from '@/sanity/lib/queries'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { LegacyBehaviors } from './client/LegacyBehaviors'
import { RevealObserver } from './client/Reveal'
import { breadcrumbLd, faqLd, JsonLd, localBusinessLd, organizationRefLd, peopleLd, postLd, serviceLd, webPageLd, websiteLd } from './JsonLd'
import { LegalTemplate, PostTemplate } from './blog'
import { getRouteMap } from '@/sanity/lib/resolve'
import { SectionRenderer } from './sections'
import { getDocByPath, getSettings } from '@/sanity/lib/data'
import { abs } from '@/lib/site'
import { openGraph, shareImage } from '@/lib/share'
import type { RoutedDoc } from '@/sanity/types'

/** Title and robots for the 404 page (`not-found.tsx`), its heading from Site settings → Page not found. */
export async function notFoundMetadata(): Promise<Metadata> {
  const s = await getSettings()
  return { title: { absolute: [s.notFound?.heading, s.title].filter(Boolean).join(' | ') }, robots: { index: false, follow: true } }
}

export async function routeMetadata(segments: string[]): Promise<Metadata> {
  const doc = await getDocByPath(segments)
  if (!doc) return {}
  const settings = await getSettings()
  const title = doc.seo?.title || doc.title
  const description = doc.seo?.description || doc.summary || doc.excerpt
  const post = doc._type === 'post'
  return {
    title: doc.path === '/' ? { absolute: title } : { absolute: title },
    description,
    // Self-referencing canonical on every page (SITE_URL + path), unless an editor sets another.
    alternates: { canonical: doc.seo?.canonical || abs(doc.path) },
    // "Hide this page from search engines" (SEO tab) keeps a page noindexed after launch too,
    // e.g. the consultation thank-you page.
    ...(doc.seo?.noIndex ? { robots: { index: false, follow: true } } : {}),
    openGraph: openGraph(settings.title, {
      title,
      description,
      url: abs(doc.path),
      images: shareImage(doc, settings.defaultSeo?.ogImage),
      ...(post
        ? { type: 'article', publishedTime: doc.publishedAt, modifiedTime: doc.updatedAt || doc._updatedAt, section: doc.categories?.[0]?.title }
        : {}),
    }),
  }
}

type CrumbSource = { title?: string; shortTitle?: string; breadcrumbTitle?: string }
const crumbName = (d: CrumbSource) => d.breadcrumbTitle || d.shortTitle || d.title || ''

/**
 * Home › parent (or category hub) › page; for a post, Home › Neuro blog › its first topic › post.
 * Used for the BreadcrumbList structured data and the visible trail.
 */
export function crumbs(doc: RoutedDoc, blogPath = '/neuro-blog/') {
  const list = [{ name: 'Home', path: '/' }]
  if (doc._type === 'post') {
    list.push({ name: 'Neuro Blog', path: blogPath })
    const topic = doc.categories?.[0]
    if (topic?.slug) list.push({ name: topic.title, path: categoryPath(topic.slug) })
    list.push({ name: doc.title ?? '', path: doc.path })
    return list
  }
  // A hidden parent (a URL folder with no page of its own) is skipped in favour of the category hub.
  const visible = <T extends { hidePage?: boolean }>(p?: T) => (p && !p.hidePage ? p : undefined)
  const parent = visible(doc.parent) ?? visible(doc.hub)
  if (parent && parent.path !== doc.path) list.push({ name: crumbName(parent), path: parent.path })
  list.push({ name: crumbName(doc), path: doc.path })
  return list
}

export async function RoutePage({ segments }: { segments: string[] }) {
  const doc = await getDocByPath(segments)
  if (!doc) notFound()
  const settings = await getSettings()

  // Posts without their own author use the blog's default author (byline, author box, structured data).
  if (doc._type === 'post' && !doc.author && (settings as Record<string, unknown>).postDefaultAuthor) {
    doc.author = (settings as Record<string, unknown>).postDefaultAuthor
  }

  const blogPath = (await getRouteMap()).get('page-neuro-blog')?.path ?? '/neuro-blog/'
  const trail = doc.path === '/' ? [] : crumbs(doc, blogPath)
  // Shown at the bottom of the hero on every page but the home page (a post shows it in its meta bar).
  const visibleTrail = !doc.hideBreadcrumbs && trail.length ? trail : undefined
  // Structured data: the LocalBusiness on the home page (a short reference to it elsewhere), the page
  // itself (WebPage; Article for posts, MedicalWebPage + MedicalProcedure for services), breadcrumbs, FAQs.
  const image = (shareImage(doc, settings.defaultSeo?.ogImage) as { url: string }[] | undefined)?.[0]?.url
  const ld: Record<string, unknown>[] = []
  if (doc.path === '/') ld.push(websiteLd(settings), localBusinessLd(settings, image))
  else ld.push(organizationRefLd(settings), breadcrumbLd(trail))
  if (doc._type === 'service') ld.push(...serviceLd(doc))
  else if (doc._type === 'post') ld.push(...postLd(doc))
  else
    ld.push(
      webPageLd(
        { path: doc.path, name: doc.seo?.title || doc.title, description: doc.seo?.description || doc.summary, image, dateModified: doc._updatedAt },
        { breadcrumb: doc.path !== '/', extra: { about: doc.path === '/' ? { '@id': `${abs('/')}#organization` } : undefined } },
      ),
    )
  const faq = faqLd(doc.sections)
  if (faq) ld.push(faq)
  ld.push(...peopleLd(doc.sections))

  return (
    <>
      {/* Scroll anchor: Next.js scrolls a new page to the top only if its first element has a box above the
          viewport. The template wrapper below is display: contents (no box), so without this marker client-side
          navigation kept the previous page's scroll position. */}
      <div aria-hidden="true" style={{ height: 0 }} />
      {/* Template class for per-template legacy CSS (e.g. about.css); display: contents keeps layout unchanged. */}
      <div className={`tpl-${doc._type === 'page' ? doc.template || 'standard' : doc._type}`} style={{ display: 'contents' }}>
        {doc._type === 'post' ? (
          <PostTemplate doc={doc} blogPath={blogPath} SectionRenderer={SectionRenderer} />
        ) : doc._type === 'page' && doc.template === 'legal' ? (
          <LegalTemplate doc={doc} crumbs={visibleTrail}>
            <SectionRenderer sections={doc.sections} />
          </LegalTemplate>
        ) : (
          <SectionRenderer sections={doc.sections} crumbs={visibleTrail} />
        )}
      </div>
      <JsonLd data={ld} />
      <RevealObserver />
      <LegacyBehaviors />
    </>
  )
}

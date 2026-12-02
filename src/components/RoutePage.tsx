import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { LegacyBehaviors } from './client/LegacyBehaviors'
import { RevealObserver } from './client/Reveal'
import { breadcrumbLd, faqLd, JsonLd, peopleLd, postLd, serviceLd, websiteLd } from './JsonLd'
import { LegalTemplate, PostTemplate } from './blog'
import { getRouteMap } from '@/sanity/lib/resolve'
import { SectionRenderer } from './sections'
import { getDocByPath, getSettings } from '@/sanity/lib/data'
import { urlFor } from '@/sanity/lib/image'
import { abs } from '@/lib/site'
import type { RoutedDoc } from '@/sanity/types'

export async function routeMetadata(segments: string[]): Promise<Metadata> {
  const doc = await getDocByPath(segments)
  if (!doc) return {}
  const title = doc.seo?.title || doc.title
  const og = doc.seo?.ogImage ?? doc.coverImage ?? doc.cardImage
  return {
    title: doc.path === '/' ? { absolute: title } : { absolute: title },
    description: doc.seo?.description || doc.summary || doc.excerpt,
    // Self-referencing canonical on every page (SITE_URL + path), unless an editor sets another.
    alternates: { canonical: doc.seo?.canonical || abs(doc.path) },
    // "Hide this page from search engines" (SEO tab) keeps a page noindexed after launch too,
    // e.g. the consultation thank-you page.
    ...(doc.seo?.noIndex ? { robots: { index: false, follow: true } } : {}),
    openGraph: { title, url: abs(doc.path), images: og?.asset ? [{ url: urlFor(og).width(1200).height(630).fit('crop').url(), width: 1200, height: 630 }] : undefined },
  }
}

function crumbs(doc: RoutedDoc) {
  const list = [{ name: 'Home', path: '/' }]
  // A hidden parent (a URL folder with no page of its own) is skipped in favour of the category hub.
  const visible = <T extends { hidePage?: boolean }>(p?: T) => (p && !p.hidePage ? p : undefined)
  const parent = visible(doc.parent) ?? visible(doc.hub)
  if (parent && parent.path !== doc.path) list.push({ name: parent.shortTitle || parent.title, path: parent.path })
  list.push({ name: doc.shortTitle || doc.title, path: doc.path })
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

  const ld: Record<string, unknown>[] = []
  if (doc.path === '/') ld.push(websiteLd(settings))
  else ld.push(breadcrumbLd(crumbs(doc)))
  if (doc._type === 'service') ld.push(...serviceLd(doc))
  if (doc._type === 'post') ld.push(postLd(doc))
  const faq = faqLd(doc.sections)
  if (faq) ld.push(faq)
  ld.push(...peopleLd(doc.sections))

  return (
    <>
      {/* Template class for per-template legacy CSS (e.g. about.css); display: contents keeps layout unchanged. */}
      <div className={`tpl-${doc._type === 'page' ? doc.template || 'standard' : doc._type}`} style={{ display: 'contents' }}>
        {doc._type === 'post' ? (
          <PostTemplate doc={doc} blogPath={(await getRouteMap()).get('page-neuro-blog')?.path ?? '/neuro-blog/'} SectionRenderer={SectionRenderer} />
        ) : doc._type === 'page' && doc.template === 'legal' ? (
          <LegalTemplate doc={doc}>
            <SectionRenderer sections={doc.sections} />
          </LegalTemplate>
        ) : (
          <SectionRenderer sections={doc.sections} />
        )}
      </div>
      <JsonLd data={ld} />
      <RevealObserver />
      <LegacyBehaviors />
    </>
  )
}

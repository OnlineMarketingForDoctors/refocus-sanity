import type { Metadata } from 'next'
import { urlFor } from '@/sanity/lib/image'

type Img = { asset?: { _id?: string; _ref?: string; url?: string } | null; _type?: string }
type OpenGraph = NonNullable<Metadata['openGraph']>

const isRaster = (img: Img) => {
  const id = img.asset?._id || img.asset?._ref || ''
  return id.startsWith('image-') && !id.endsWith('-svg')
}

/** The first raster image in a page's first section (its hero), found depth-first. */
function firstImage(node: unknown): Img | undefined {
  if (Array.isArray(node)) {
    for (const n of node) {
      const hit = firstImage(n)
      if (hit) return hit
    }
  } else if (node && typeof node === 'object') {
    const o = node as Img & Record<string, unknown>
    if (o.asset && isRaster(o)) return o
    for (const v of Object.values(o)) {
      const hit = firstImage(v)
      if (hit) return hit
    }
  }
  return undefined
}

/**
 * The social share image for a page: its SEO "Social share image", else the post's hero or cover
 * image, else the card image, else the first image in the page's hero section, else the site-wide
 * default (Site settings → SEO → Social share image). JPEG at 1200×630 for social networks.
 */
export function shareImage(doc: Record<string, any> | null | undefined, fallback?: Img): OpenGraph['images'] {
  const img: Img | undefined =
    [doc?.seo?.ogImage, doc?.heroImage, doc?.coverImage, doc?.cardImage].find((i) => i?.asset && isRaster(i)) ??
    firstImage(doc?.sections?.[0]) ??
    (fallback?.asset ? fallback : undefined)
  if (!img) return undefined
  return [{ url: urlFor(img).width(1200).height(630).fit('crop').format('jpg').quality(80).url(), width: 1200, height: 630 }]
}

/**
 * Page-level openGraph replaces the layout's whole object in Next.js, so the site name, locale and
 * type are repeated here for every page.
 */
export function openGraph(siteName: string | undefined, og: OpenGraph & { type?: 'website' | 'article' }): OpenGraph {
  return { siteName, locale: 'en_GB', type: 'website', ...og } as OpenGraph
}

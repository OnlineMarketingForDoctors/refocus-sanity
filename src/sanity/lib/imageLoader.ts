/**
 * next/image loader for Sanity's image CDN. Every image on the site is a cdn.sanity.io URL, so
 * resizing and format negotiation happen on Sanity's pipeline. Crop/hotspot params already on the
 * URL (from urlFor) are kept; when both w and h are set, h is scaled to keep the aspect ratio.
 */
export default function sanityLoader({ src, width, quality }: { src: string; width: number; quality?: number }) {
  const url = new URL(src)
  const w = Number(url.searchParams.get('w'))
  const h = Number(url.searchParams.get('h'))
  if (w && h) url.searchParams.set('h', String(Math.round((h / w) * width)))
  url.searchParams.set('w', String(width))
  url.searchParams.set('q', String(quality || 75))
  url.searchParams.set('auto', 'format')
  return url.toString()
}

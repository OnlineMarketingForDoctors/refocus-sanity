/**
 * next/image loader for Sanity's image CDN. Every image on the site is a cdn.sanity.io URL, so
 * resizing and encoding happen on Sanity's pipeline. Raster images are always served as WebP at the
 * requested width; SVGs are vector and are served as they are. Crop/hotspot params already on the
 * URL (from urlFor) are kept; when both w and h are set, h is scaled to keep the aspect ratio.
 */
export default function sanityLoader({ src, width, quality }: { src: string; width: number; quality?: number }) {
  const url = new URL(src)
  if (/\.svg$/i.test(url.pathname)) return `${url.origin}${url.pathname}`
  const w = Number(url.searchParams.get('w'))
  const h = Number(url.searchParams.get('h'))
  if (w && h) url.searchParams.set('h', String(Math.round((h / w) * width)))
  url.searchParams.set('w', String(width))
  url.searchParams.set('q', String(quality || 75))
  url.searchParams.delete('auto')
  url.searchParams.set('fm', 'webp')
  return url.toString()
}

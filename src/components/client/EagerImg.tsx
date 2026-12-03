'use client'

/**
 * A plain <img> rendered as a client component. Non-lazy images rendered by server components make React
 * add an image preload hint to the RSC payload, and Next.js prefetches the payloads of linked pages, so
 * every linked page's hero would download on the current page. Rendered here, the image is still in the
 * server HTML (and preloaded for the current page only) but adds no hint to prefetched payloads.
 */
export function EagerImg(props: React.ImgHTMLAttributes<HTMLImageElement>) {
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
  return <img {...props} />
}

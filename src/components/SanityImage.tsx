import { getImageProps } from 'next/image'
import { imageDimensions, urlFor } from '@/sanity/lib/image'
import sanityLoader from '@/sanity/lib/imageLoader'
import { EagerImg } from './client/EagerImg'
import type { SanityImage as Img } from '@/sanity/types'

type Props = {
  image: Img | null | undefined
  /** Intrinsic width to request; with `height`, the image is cropped to that ratio around the hotspot. */
  width?: number
  height?: number
  /** Fallback `sizes` for browsers without `sizes="auto"` (and for eager images, the only one). */
  sizes?: string
  className?: string
  priority?: boolean
  fill?: boolean
  alt?: string
  style?: React.CSSProperties
  /** Extra attributes kept from the static markup (data-*, aria-*, style…). */
  extra?: Record<string, unknown>
}

/** Widths offered in srcset, in small steps so the chosen file is close to the displayed size. */
const WIDTHS = [16, 24, 32, 48, 64, 96, 128, 192, 256, 320, 384, 480, 560, 640, 750, 828, 960, 1080, 1200, 1440, 1600, 1920, 2048, 2400, 3840]

/**
 * A Sanity image through next/image, served as WebP at the size it is shown at.
 * - The srcset stops at the original's width (larger files would only be upscaled copies).
 * - Images are lazy-loaded unless priority (eager, fetchpriority=high) or loading="eager".
 * - Lazy images use `sizes="auto, <fallback>"`: the browser picks the file from the width the image is
 *   actually laid out at, so no image downloads much larger than it is displayed. Eager (priority) images
 *   can't use auto and rely on the `sizes` given.
 * - SVG assets are vector: served unchanged, with no srcset.
 */
export function SanityImage({ image, width, height, sizes, className, priority, fill, alt, style, extra }: Props) {
  if (!image?.asset) return null
  const dims = imageDimensions(image)
  const w = width ?? dims.width
  const h = height ?? Math.round((dims.height / dims.width) * w)
  let builder = urlFor(image).width(w)
  if (height) builder = builder.height(h).fit('crop')
  const src = builder.url()
  const svg = /\.svg(\?|$)/i.test(src)
  const { fetchPriority, style: extraStyle, ...rest } = (extra ?? {}) as { fetchPriority?: string; loading?: 'eager' | 'lazy'; style?: React.CSSProperties }
  const eager = !!priority || fetchPriority === 'high'
  // An image can opt out of lazy loading without being preloaded (loading="eager" in its attributes) and without a high fetch priority.
  const notLazy = eager || rest.loading === 'eager'
  const { props } = getImageProps({
    ...rest,
    src,
    alt: alt ?? image.alt ?? '',
    className: className || undefined,
    sizes,
    priority: eager,
    style: { ...extraStyle, ...style },
    ...(fill ? { fill: true } : { width: w, height: h }),
  })
  if (svg) {
    delete props.srcSet
    delete props.sizes
  } else {
    // Width descriptors up to the original's width (cropping keeps the full width available).
    const max = dims.width
    const widths = WIDTHS.filter((x) => x < max)
    widths.push(Math.min(max, 3840))
    props.srcSet = widths.map((x) => `${sanityLoader({ src, width: x })} ${x}w`).join(', ')
    const fallback = sizes || (fill ? '100vw' : `${w}px`)
    props.sizes = notLazy ? fallback : `auto, ${fallback}`
  }
  // Priority images load early from the HTML itself (eager, fetchpriority=high). No preload() hint: hints
  // travel in the RSC payload, so every prefetched page's hero would also be downloaded on the current page.
  if (eager) Object.assign(props, { loading: 'eager', fetchPriority: 'high' })
  // Non-lazy images go through a client component for the same reason (see EagerImg).
  if (notLazy) return <EagerImg {...props} />
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
  return <img {...props} />
}

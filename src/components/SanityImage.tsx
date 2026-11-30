import Image from 'next/image'
import { imageDimensions, urlFor } from '@/sanity/lib/image'
import type { SanityImage as Img } from '@/sanity/types'

type Props = {
  image: Img | null | undefined
  /** Intrinsic width to request; with `height`, the image is cropped to that ratio around the hotspot. */
  width?: number
  height?: number
  sizes?: string
  className?: string
  priority?: boolean
  fill?: boolean
  alt?: string
  style?: React.CSSProperties
  /** Extra attributes kept from the static markup (data-*, aria-*, style…). */
  extra?: Record<string, unknown>
}

export function SanityImage({ image, width, height, sizes, className, priority, fill, alt, style, extra }: Props) {
  if (!image?.asset) return null
  const dims = imageDimensions(image)
  const w = width ?? dims.width
  const h = height ?? Math.round((dims.height / dims.width) * w)
  let builder = urlFor(image).width(w)
  if (height) builder = builder.height(h).fit('crop')
  const src = builder.url()
  const { fetchPriority, style: extraStyle, ...rest } = (extra ?? {}) as { fetchPriority?: string; style?: React.CSSProperties }
  const common = { ...rest, src, alt: alt ?? image.alt ?? '', className: className || undefined, sizes, priority: priority || fetchPriority === 'high', style: { ...extraStyle, ...style } }
  return fill ? <Image {...common} fill /> : <Image {...common} width={w} height={h} />
}

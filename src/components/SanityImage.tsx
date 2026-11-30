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
}

export function SanityImage({ image, width, height, sizes, className, priority, fill, alt, style }: Props) {
  if (!image?.asset) return null
  const dims = imageDimensions(image)
  const w = width ?? dims.width
  const h = height ?? Math.round((dims.height / dims.width) * w)
  let builder = urlFor(image).width(w)
  if (height) builder = builder.height(h).fit('crop')
  const src = builder.url()
  const common = { src, alt: alt ?? image.alt ?? '', className, sizes, priority, style }
  return fill ? <Image {...common} fill /> : <Image {...common} width={w} height={h} />
}

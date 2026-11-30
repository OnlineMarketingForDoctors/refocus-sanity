import { createImageUrlBuilder, type SanityImageSource } from '@sanity/image-url'
import { dataset, projectId } from '../env'

const builder = createImageUrlBuilder({ projectId, dataset })

export const urlFor = (source: SanityImageSource) => builder.image(source).auto('format')

/** Pixel size of an image asset from its _ref / _id (image-<id>-<w>x<h>-<ext>). */
export function imageDimensions(image: { asset?: { _ref?: string; _id?: string } } | null | undefined) {
  const id = image?.asset?._ref || image?.asset?._id || ''
  const m = /-(\d+)x(\d+)-/.exec(id)
  return m ? { width: Number(m[1]), height: Number(m[2]) } : { width: 1600, height: 1000 }
}

/** Public URL of a Sanity file asset (video). file-<id>-<ext> → https://cdn.sanity.io/files/... */
export function fileUrl(file: { asset?: { _ref?: string; url?: string } } | null | undefined) {
  if (file?.asset?.url) return file.asset.url
  const ref = file?.asset?._ref
  if (!ref) return undefined
  const [, id, ext] = ref.split('-')
  return `https://cdn.sanity.io/files/${projectId}/${dataset}/${id}.${ext}`
}

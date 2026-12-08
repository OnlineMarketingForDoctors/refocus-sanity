/* Loose shapes of query results. Kept hand-written and permissive during the parity phase. */
/* eslint-disable @typescript-eslint/no-explicit-any */

export type SanityImage = {
  _type?: string
  asset?: { _id?: string; _ref?: string; url?: string; metadata?: { lqip?: string; dimensions?: { width: number; height: number } } }
  alt?: string
  caption?: string
  hotspot?: unknown
  crop?: unknown
}

export type Link = { label?: string; kind?: 'internal' | 'external' | 'tel' | 'mailto' | 'anchor'; href?: string; openInNewTab?: boolean }
export type Cta = { _key?: string; style?: 'primary' | 'ghost' | 'text'; link?: Link }
export type RichText = any[]

export type NavItem = {
  _key: string
  link?: Link
  overviewLink?: Link
  groups?: { _key: string; heading?: string; links?: (Link & { _key: string })[] }[]
}

export type SiteSettings = {
  title?: string
  legalName?: string
  logo?: SanityImage
  logoLight?: SanityImage
  favicon?: SanityImage
  phone?: string
  phoneLabel?: string
  email?: string
  address?: { street?: string; locality?: string; region?: string; postcode?: string; country?: string }
  geo?: { lat: number; lng: number }
  openingHours?: string[]
  openingHoursText?: string[]
  mapEmbedUrl?: string
  headCode?: string
  mapLink?: string
  social?: { _key: string; network?: string; url?: string }[]
  headerCta?: Cta
  mainNav?: NavItem[]
  footerColumns?: { _key: string; heading?: string; links?: (Link & { _key: string })[] }[]
  footerBlurb?: string
  legalLinks?: (Link & { _key: string })[]
  disclaimer?: RichText
  copyright?: string
  poweredBy?: { label?: string; url?: string; logo?: SanityImage }
  rating?: { value?: number; count?: number; source?: string; url?: string; emitSchema?: boolean }
  regulatorStrip?: SanityImage
  regulators?: { _key: string; name?: string; logo?: SanityImage; url?: string }[]
  notFound?: {
    kicker?: string
    heading?: string
    text?: string
    ctas?: Cta[]
    linksHeading?: string
    linksText?: string
    links?: { _key: string; icon?: string; kicker?: string; title?: string; description?: string; link?: Link }[]
    helpText?: string
  }
  defaultSeo?: Seo
  titleTemplate?: string
}

export type Seo = { title?: string; description?: string; ogImage?: SanityImage; noIndex?: boolean; canonical?: string }

export type Section = { _type: string; _key: string; [k: string]: any }

export type RoutedDoc = {
  _id: string
  _type: 'page' | 'hub' | 'service' | 'post'
  title: string
  shortTitle?: string
  template?: string
  hideBreadcrumbs?: boolean
  summary?: string
  medicalSpecialty?: string
  path: string
  seo?: Seo
  parent?: { title: string; shortTitle?: string; path: string; hidePage?: boolean }
  hub?: { title: string; shortTitle?: string; path: string; hidePage?: boolean }
  sections?: Section[]
  [k: string]: any
}

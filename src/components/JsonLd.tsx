import { toPlainText } from 'next-sanity'
import { urlFor } from '@/sanity/lib/image'
import type { RoutedDoc, Section, SiteSettings } from '@/sanity/types'
import { abs, SITE_URL } from '@/lib/site'

type Thing = Record<string, unknown>

const ORG_ID = `${SITE_URL}/#organization`
const SITE_ID = `${SITE_URL}/#website`

/** Renders one or more JSON-LD graphs. `<` is escaped so content can never close the script tag. */
export function JsonLd({ data }: { data: Thing | Thing[] }) {
  const graph = Array.isArray(data) ? { '@context': 'https://schema.org', '@graph': data } : { '@context': 'https://schema.org', ...data }
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph).replace(/</g, '\\u003c') }} />
}

/**
 * The clinic as a LocalBusiness (a MedicalClinic), with address, location, hours and profiles.
 * Home page only; other pages refer to it with organizationRefLd.
 */
export function localBusinessLd(s: SiteSettings, image?: string): Thing {
  const biz: Thing = {
    '@type': ['LocalBusiness', 'MedicalClinic'],
    '@id': ORG_ID,
    name: s.title,
    legalName: s.legalName,
    url: abs('/'),
    logo: s.logo?.asset ? urlFor(s.logo).width(600).format('png').url() : undefined,
    image: image || (s.logo?.asset ? urlFor(s.logo).width(600).format('png').url() : undefined),
    telephone: s.phone,
    email: s.email,
    address: s.address && {
      '@type': 'PostalAddress',
      streetAddress: s.address.street,
      addressLocality: s.address.locality,
      addressRegion: s.address.region,
      postalCode: s.address.postcode,
      addressCountry: s.address.country,
    },
    geo: s.geo?.lat != null && s.geo?.lng != null ? { '@type': 'GeoCoordinates', latitude: s.geo.lat, longitude: s.geo.lng } : undefined,
    hasMap: s.mapLink,
    openingHours: s.openingHours?.length ? s.openingHours : undefined,
    sameAs: s.social?.map((x) => x.url).filter(Boolean),
  }
  if (s.rating?.emitSchema && s.rating.value && s.rating.count) {
    biz.aggregateRating = { '@type': 'AggregateRating', ratingValue: s.rating.value, reviewCount: s.rating.count, bestRating: 5 }
  }
  return biz
}

/** The clinic as the publisher and provider that other pages' markup points to (same @id as the LocalBusiness). */
export function organizationRefLd(s: SiteSettings): Thing {
  return {
    '@type': 'Organization',
    '@id': ORG_ID,
    name: s.title,
    url: abs('/'),
    logo: s.logo?.asset ? urlFor(s.logo).width(600).format('png').url() : undefined,
    sameAs: s.social?.map((x) => x.url).filter(Boolean),
  }
}

/** A page: WebPage, or a subtype (CollectionPage, MedicalWebPage…). Linked to the site and its breadcrumb trail. */
export function webPageLd(
  page: { path: string; name?: string; description?: string; image?: string; dateModified?: string },
  opts: { type?: string; breadcrumb?: boolean; extra?: Thing } = {},
): Thing {
  const url = abs(page.path)
  return {
    '@type': opts.type ?? 'WebPage',
    '@id': `${url}#webpage`,
    url,
    name: page.name,
    description: page.description,
    isPartOf: { '@id': SITE_ID },
    primaryImageOfPage: page.image ? { '@type': 'ImageObject', url: page.image } : undefined,
    breadcrumb: opts.breadcrumb ? { '@id': `${url}#breadcrumb` } : undefined,
    dateModified: page.dateModified,
    inLanguage: 'en-GB',
    ...opts.extra,
  }
}

export function websiteLd(s: SiteSettings): Thing {
  return { '@type': 'WebSite', '@id': SITE_ID, url: abs('/'), name: s.title, publisher: { '@id': ORG_ID }, inLanguage: 'en-GB' }
}

export function breadcrumbLd(crumbs: { name: string; path: string }[]): Thing {
  return {
    '@type': 'BreadcrumbList',
    '@id': `${abs(crumbs[crumbs.length - 1]?.path ?? '/')}#breadcrumb`,
    itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: abs(c.path) })),
  }
}

/** FAQPage from every accordion section that opts in. */
export function faqLd(sections: Section[] | undefined): Thing | null {
  const qs = (sections ?? [])
    .filter((s) => s._type === 'accordionSection' && s.emitFaqSchema !== false)
    .flatMap((s) => s.items ?? [])
    .filter((i: { question?: string }) => i.question)
  if (!qs.length) return null
  return {
    '@type': 'FAQPage',
    mainEntity: qs.map((q: { question: string; answer?: [] }) => ({
      '@type': 'Question',
      name: q.question,
      acceptedAnswer: { '@type': 'Answer', text: toPlainText(q.answer ?? []) },
    })),
  }
}

export function serviceLd(doc: RoutedDoc): Thing[] {
  const url = abs(doc.path)
  const page = webPageLd(
    { path: doc.path, name: doc.seo?.title || doc.title, description: doc.seo?.description || doc.summary, dateModified: doc._updatedAt },
    {
      type: 'MedicalWebPage',
      breadcrumb: true,
      extra: {
        about: doc.condition?.name ? [{ '@id': `${url}#service` }, { '@id': `${url}#condition` }] : { '@id': `${url}#service` },
        mainEntity: { '@id': `${url}#service` },
        lastReviewed: doc.lastReviewed || doc._updatedAt?.slice(0, 10),
        reviewedBy: doc.reviewer ? personLd(doc.reviewer) : undefined,
      },
    },
  )
  const service: Thing = {
    '@type': doc.procedureType || 'MedicalProcedure',
    '@id': `${url}#service`,
    name: doc.shortTitle || doc.title,
    description: doc.summary || doc.seo?.description,
    url,
    provider: { '@id': ORG_ID },
    medicalSpecialty: doc.medicalSpecialty,
  }
  const price = doc.fromPrice?.price
  if (price) service.offers = { '@type': 'Offer', price, priceCurrency: 'GBP', url }
  const c = doc.condition
  if (!c?.name) return [page, service]
  const condition: Thing = {
    '@type': 'MedicalCondition',
    '@id': `${url}#condition`,
    name: c.name,
    alternateName: c.alternateName,
    code: c.icd10 ? { '@type': 'MedicalCode', codeValue: c.icd10, codingSystem: 'ICD-10' } : undefined,
    sameAs: c.sameAs,
  }
  return [page, service, condition]
}

type PersonDoc = { name: string; role?: string; credentials?: string; sameAs?: string[] }

/** A clinician: Physician when GMC registered (doctors), else Person. */
export function personLd(p: PersonDoc): Thing {
  const doctor = /\bGMC\b/.test(p.credentials ?? '')
  return {
    '@type': doctor ? ['Person', 'Physician'] : 'Person',
    name: p.name,
    jobTitle: p.role,
    hasCredential: p.credentials,
    medicalSpecialty: doctor && /psychiatr/i.test(p.role ?? '') ? 'Psychiatric' : undefined,
    worksFor: { '@id': ORG_ID },
    sameAs: p.sameAs,
  }
}

export function postLd(doc: RoutedDoc): Thing[] {
  const url = abs(doc.path)
  const img = doc.heroImage?.asset ?? doc.coverImage?.asset ? urlFor(doc.heroImage?.asset ? doc.heroImage : doc.coverImage).width(1200).height(630).fit('crop').format('jpg').url() : undefined
  const page = webPageLd(
    { path: doc.path, name: doc.seo?.title || doc.title, description: doc.seo?.description || doc.excerpt, image: img, dateModified: doc.updatedAt || doc.publishedAt },
    { breadcrumb: true, extra: { mainEntity: { '@id': `${url}#article` } } },
  )
  const article: Thing = {
    '@type': 'Article',
    '@id': `${url}#article`,
    headline: doc.title,
    description: doc.excerpt || doc.seo?.description,
    url,
    mainEntityOfPage: { '@id': `${url}#webpage` },
    image: img,
    datePublished: doc.publishedAt,
    dateModified: doc.updatedAt || doc.publishedAt,
    author: doc.author ? { '@type': 'Person', name: doc.author.name, jobTitle: doc.author.role } : { '@id': ORG_ID },
    reviewedBy: doc.reviewer ? { '@type': 'Person', name: doc.reviewer.name } : undefined,
    publisher: { '@id': ORG_ID },
    articleSection: doc.categories?.[0]?.title,
    inLanguage: 'en-GB',
  }
  return [page, article]
}

export function peopleLd(sections: Section[] | undefined): Thing[] {
  return (sections ?? [])
    .filter((s) => s._type === 'teamSection')
    .flatMap((s) => s.people ?? [])
    .map((p: PersonDoc) => personLd(p))
}

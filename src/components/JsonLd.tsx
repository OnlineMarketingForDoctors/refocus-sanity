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

export function organizationLd(s: SiteSettings): Thing {
  const org: Thing = {
    '@type': ['MedicalClinic', 'Organization'],
    '@id': ORG_ID,
    name: s.title,
    legalName: s.legalName,
    url: SITE_URL,
    logo: s.logo?.asset ? urlFor(s.logo).width(600).url() : undefined,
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
    geo: s.geo && { '@type': 'GeoCoordinates', latitude: s.geo.lat, longitude: s.geo.lng },
    hasMap: s.mapLink,
    openingHours: s.openingHours?.length ? s.openingHours : undefined,
    sameAs: s.social?.map((x) => x.url).filter(Boolean),
  }
  if (s.rating?.emitSchema && s.rating.value && s.rating.count) {
    org.aggregateRating = { '@type': 'AggregateRating', ratingValue: s.rating.value, reviewCount: s.rating.count, bestRating: 5 }
  }
  return org
}

export function websiteLd(s: SiteSettings): Thing {
  return { '@type': 'WebSite', '@id': SITE_ID, url: SITE_URL, name: s.title, publisher: { '@id': ORG_ID }, inLanguage: 'en-GB' }
}

export function breadcrumbLd(crumbs: { name: string; path: string }[]): Thing {
  return {
    '@type': 'BreadcrumbList',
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
  const page: Thing = {
    '@type': 'MedicalWebPage',
    '@id': `${url}#webpage`,
    url,
    name: doc.seo?.title || doc.title,
    description: doc.seo?.description || doc.summary,
    isPartOf: { '@id': SITE_ID },
    about: { '@id': `${url}#service` },
    lastReviewed: doc._updatedAt?.slice(0, 10),
  }
  const service: Thing = {
    '@type': 'MedicalProcedure',
    '@id': `${url}#service`,
    name: doc.title,
    description: doc.summary,
    url,
    provider: { '@id': ORG_ID },
    medicalSpecialty: doc.medicalSpecialty,
  }
  const price = doc.fromPrice?.price
  if (price) service.offers = { '@type': 'Offer', price, priceCurrency: 'GBP', url }
  return [page, service]
}

export function postLd(doc: RoutedDoc): Thing {
  const url = abs(doc.path)
  return {
    '@type': 'BlogPosting',
    '@id': `${url}#article`,
    headline: doc.title,
    description: doc.excerpt,
    url,
    mainEntityOfPage: url,
    image: doc.coverImage?.asset ? urlFor(doc.coverImage).width(1200).height(630).fit('crop').url() : undefined,
    datePublished: doc.publishedAt,
    dateModified: doc.updatedAt || doc.publishedAt,
    author: doc.author ? { '@type': 'Person', name: doc.author.name, jobTitle: doc.author.role } : { '@id': ORG_ID },
    reviewedBy: doc.reviewer ? { '@type': 'Person', name: doc.reviewer.name } : undefined,
    publisher: { '@id': ORG_ID },
    inLanguage: 'en-GB',
  }
}

export function peopleLd(sections: Section[] | undefined): Thing[] {
  return (sections ?? [])
    .filter((s) => s._type === 'teamSection')
    .flatMap((s) => s.people ?? [])
    .map((p: { name: string; role?: string; credentials?: string; sameAs?: string[] }) => ({
      '@type': 'Person',
      name: p.name,
      jobTitle: p.role,
      hasCredential: p.credentials,
      worksFor: { '@id': ORG_ID },
      sameAs: p.sameAs,
    }))
}

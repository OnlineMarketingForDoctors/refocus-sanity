import { defineQuery } from 'next-sanity'

/** Blog posts live under the Neuro Blog page: /neuro-blog/{slug}/. */
export const BLOG_SLUG = 'neuro-blog'

/** Blog category pages: /neuro-blog/category/{slug}/ (route folder src/app/(site)/neuro-blog/category/). */
export const categoryPath = (slug: string) => `/${BLOG_SLUG}/category/${slug}/`

/**
 * Computed public path of a routed document. Keep in sync with PARENT_SLUG below and isPathUnique in
 * schemaTypes/documents.ts.
 */
export const PATH = `select(
  _type == "page" && slug.current == "home" => "/",
  _type == "post" => "/${BLOG_SLUG}/" + slug.current + "/",
  _type == "category" => "/${BLOG_SLUG}/category/" + slug.current + "/",
  defined(parent) => "/" + parent->slug.current + "/" + slug.current + "/",
  "/" + slug.current + "/"
)`

const LINK = `{
  ...,
  "href": select(
    kind == "internal" && internal->hidePage == true => null,
    kind == "internal" => internal->{ "p": ${PATH} }.p + coalesce("?" + query, "") + coalesce("#" + anchor, ""),
    href
  )
}`

const CTA = `{ ..., link${LINK} }`

const IMAGE = `{ ..., asset->{ _id, url, metadata { lqip, dimensions } } }`

const RICH = `[]{ ..., markDefs[]{ ..., _type == "link" => ${LINK} }, _type == "imageWithAlt" => ${IMAGE}, _type == "textLink" => { ..., link${LINK} }, _type == "buttons" => { ..., ctas[]${CTA} } }`

const LITE = RICH

/** One member of a section body (flow). */
const FLOW_MEMBER = `
  ...,
  markDefs[]{ ..., _type == "link" => ${LINK} },
  _type == "imageWithAlt" => ${IMAGE},
  _type == "collage" => { main${IMAGE}, satellite${IMAGE} },
  _type == "textLink" => { ..., link${LINK} },
  _type == "buttons" => { ..., ctas[]${CTA} },
  _type == "box" => { ..., body${LITE} },
  _type == "cards" => { ..., items[]{ ..., image${IMAGE}, body${LITE} } },
  _type == "steps" => { ..., image${IMAGE}, items[]{ ..., body${LITE} } },
  _type == "timeline" => { ..., items[]{ ..., body${LITE} } },
  _type == "team" => { people[]->{ _id, name, role, credentials, "slug": slug.current, photo${IMAGE} } },
  _type == "priceBox" => { ..., items[]->{ _id, name, price, priceText, wasPrice, note }, ctas[]${CTA} }
`
const FLOW = `[]{ ${FLOW_MEMBER}, _type == "split" => { ..., media[]{ ${FLOW_MEMBER} }, copy[]{ ${FLOW_MEMBER} } }, _type == "group" => { ..., body[]{ ${FLOW_MEMBER} } } }`

const CARD_DOC = `{ _id, _type, title, shortTitle, summary, icon, hidePage, "path": select(hidePage == true => null, ${PATH}), cardImage${IMAGE} }`

const PERSON = `{ _id, name, role, credentials, shortBio, team, tags, photo${IMAGE}, sameAs, profileLink${LINK} }`

const PRICE = `{ _id, name, price, priceText, wasPrice, note, includes }`

/** Expand every reference and link inside the page-builder sections. */
export const SECTIONS = `sections[]{
  ...,
  ctas[]${CTA},
  image${IMAGE},
  imageMobile${IMAGE},
  media[]${IMAGE},
  images[]${IMAGE},
  poster${IMAGE},
  _type == "richTextSection" => { body${FLOW}, headBody${RICH} },
  _type != "richTextSection" => { body${RICH} },
  footer${RICH},
  note${RICH},
  sideContent${RICH},
  video{ asset->{ url } },
  videoMobile{ asset->{ url } },
  overlayCard{ ..., image${IMAGE}, link${LINK} },
  cards[]{ ..., image${IMAGE}, body${RICH}, link${LINK} },
  items[]{
    ...,
    _type == "reference" => @->${PRICE},
    _type == "faqItem" => { ..., answer${RICH} }
  },
  steps[]{ ..., body${RICH} },
  tabs[]{ ..., image${IMAGE}, body${RICH}, link${LINK} },
  products[]{ ..., views[]${IMAGE}, body${RICH}, ctas[]${CTA} },
  groups[]{
    ...,
    _type == "serviceGroup" => { ..., services[]->${CARD_DOC} }
  },
  important{ ..., body${RICH} },
  aside{ ..., body${RICH} },
  offerBanner{ ..., text${RICH} },
  people[]->${PERSON},
  testimonials[]->,
  posts[]->{ _id, title, excerpt, publishedAt, "path": ${PATH}, coverImage${IMAGE} },
  category->{ _id, title }
}`

export const SETTINGS_QUERY = defineQuery(`*[_type == "siteSettings"][0]{
  ...,
  postDefaultAuthor->${PERSON},
  logo${IMAGE},
  logoLight${IMAGE},
  favicon${IMAGE},
  headerCta${CTA},
  mainNav[]{ ..., link${LINK}, overviewLink${LINK}, groups[]{ ..., links[]${LINK} } },
  footerColumns[]{ ..., links[]${LINK} },
  notFound{ ..., ctas[]${CTA}, links[]{ ..., link${LINK} } },
  legalLinks[]${LINK},
  disclaimer${RICH},
  poweredBy{ ..., logo${IMAGE} },
  regulators[]{ ..., logo${IMAGE} },
  regulatorStrip${IMAGE}
}`)

/** All routed paths, for generateStaticParams. */
export const PATHS_QUERY = defineQuery(`*[_type in ["page", "hub", "service", "post"] && defined(slug.current) && hidePage != true && !(_type == "post" && !defined(body))]{ "path": ${PATH} }`)

/** Card fields of a post. A post without a body links to its live article (externalUrl). */
export const POST_CARD = `{
  _id, title, excerpt, publishedAt, externalUrl, coverImage${IMAGE},
  "href": select(defined(body) => ${PATH}, externalUrl),
  "category": categories[0]->{ title, "slug": slug.current }
}`

/** The first URL segment of a routed document: the blog for posts, else its parent's slug ("" for none). */
export const PARENT_SLUG = `select(_type == "post" => "${BLOG_SLUG}", coalesce(parent->slug.current, ""))`

/** Resolve a path to a document. Parent slug is "" for top-level URLs. */
export const DOC_BY_PATH_QUERY = defineQuery(`*[
  _type in ["page", "hub", "service", "post"] &&
  slug.current == $slug &&
  hidePage != true &&
  !(_type == "post" && !defined(body)) &&
  ${PARENT_SLUG} == $parent
][0]{
  _id, _type, _updatedAt, title, shortTitle, breadcrumbTitle, template, hideBreadcrumbs, summary, medicalSpecialty,
  "path": ${PATH},
  seo{ ..., ogImage${IMAGE} },
  parent->{ title, shortTitle, breadcrumbTitle, hidePage, "path": ${PATH} },
  hub->{ title, shortTitle, breadcrumbTitle, hidePage, "path": ${PATH} },
  fromPrice->${PRICE},
  cardImage${IMAGE},
  _type == "page" => { intro, lastUpdated, body },
  _type == "service" => { lastReviewed, procedureType, condition, reviewer->${PERSON} },
  _type == "post" => {
    excerpt, subtitle, publishedAt, updatedAt, authorLabel, readingTime, externalUrl, heroImagePosition,
    coverImage${IMAGE},
    heroImage${IMAGE},
    author->${PERSON},
    reviewer->${PERSON},
    categories[]->{ title, "slug": slug.current },
    body[]{ ..., markDefs[]{ ..., _type == "link" => ${LINK} }, _type == "figure" => ${IMAGE}, _type == "ctaBox" => { ..., cta${CTA} }, _type == "inlineCards" => { ..., cards[]{ ..., link${LINK} } } },
    related[]->${POST_CARD}
  },
  ${SECTIONS}
}`)

export const TESTIMONIALS_QUERY = defineQuery(`*[_type == "testimonial"] | order(order asc, _createdAt asc){ _id, author, quote, rating, source, date, tags }`)

export const TEAM_QUERY = defineQuery(`*[_type == "person"] | order(order asc){ ..., photo${IMAGE} }`)

export const POSTS_QUERY = defineQuery(`*[_type == "post" && defined(slug.current)] | order(publishedAt desc)${POST_CARD}`)

export const CATEGORIES_QUERY = defineQuery(`*[_type == "category" && defined(slug.current)] | order(order asc, title asc){ _id, _updatedAt, title, "slug": slug.current, heading, description, seo }`)

/** Every listed page and post, for the site map section. Hidden pages, noindexed pages and posts without a body are left out. */
export const SITEMAP_QUERY = defineQuery(`{
  "docs": *[_type in ["page", "hub", "service", "post"] && defined(slug.current) && hidePage != true && seo.noIndex != true
    && !(_type == "post" && !defined(body))]{ _id, _type, title, shortTitle, template, "seoTitle": seo.title, "description": coalesce(seo.description, summary, excerpt), publishedAt, "path": ${PATH} },
  "categories": *[_type == "category" && defined(slug.current) && seo.noIndex != true] | order(order asc, title asc){ _id, title, "description": coalesce(seo.description, description), "path": ${PATH} }
}`)

import { createElement } from 'react'
import { defineArrayMember, defineField, defineType, type SlugValidationContext } from 'sanity'
import { urlFor } from '../lib/image'
import { sectionsField } from './sections'
import { ICONS } from './objects'
import { BLOG_SLUG, PARENT_SLUG } from '../lib/queries'

const ROUTED = ['page', 'hub', 'service', 'post']

/**
 * The public URL is /{parent.slug}/{slug}/ (or /{slug}/ with no parent; posts are always
 * /neuro-blog/{slug}/), so two documents can share a slug under different parents. This checks the
 * computed path is unique across routed types (PARENT_SLUG in sanity/lib/queries.ts).
 */
async function isPathUnique(slug: string, context: SlugValidationContext) {
  const { document, getClient } = context
  if (!document) return true
  const client = getClient({ apiVersion: '2025-01-01' })
  const id = document._id.replace(/^drafts\./, '')
  const parentRef = (document as { parent?: { _ref?: string } }).parent?._ref ?? null
  const parent = document._type === 'post' ? BLOG_SLUG
    : parentRef ? (await client.fetch<string | null>(`*[_id == $ref][0].slug.current`, { ref: parentRef })) ?? '' : ''
  // /neuro-blog/category/ is the folder of the blog category pages.
  if (parent === BLOG_SLUG && slug === 'category') return false
  const count = await client.fetch<number>(
    `count(*[_type in $types && slug.current == $slug && !(_id in [$id, $draft]) && ${PARENT_SLUG} == $parent])`,
    { types: ROUTED, slug, id, draft: `drafts.${id}`, parent },
  )
  return count === 0
}

const slugField = defineField({
  name: 'slug',
  type: 'slug',
  group: 'settings',
  description: 'Last part of the URL. Use "home" for the homepage.',
  options: { source: 'title', maxLength: 96, isUnique: isPathUnique },
  validation: (r) => r.required(),
})

const parentField = defineField({
  name: 'parent',
  title: 'Parent page (URL)',
  type: 'reference',
  group: 'settings',
  description: 'Sets the URL only: /parent-slug/this-slug/. Leave empty for a top-level URL.',
  to: [{ type: 'page' }, { type: 'hub' }],
  options: { filter: '!defined(parent)' },
})

const seoField = defineField({ name: 'seo', title: 'SEO', type: 'seo', group: 'seo' })
const groups = [
  { name: 'content', title: 'Content', default: true },
  { name: 'settings', title: 'URL & menu' },
  { name: 'seo', title: 'SEO' },
]
/** Places a page's hero image can be, in order: hero section, one-off hero body, hero video poster, card image. */
const HERO_IMAGE_PATHS = {
  img0: 'sections.0.image',
  img1: 'sections.0.body.0',
  img2: 'sections.0.body.0.body.0',
  img3: 'sections.0.body.0.body.0.poster',
  img4: 'sections.0.background.0',
  img5: 'heroImage',
  img6: 'coverImage',
  img7: 'cardImage',
}
type Img = { asset?: unknown } | undefined
const firstImage = (sel: Record<string, unknown>) =>
  Object.keys(HERO_IMAGE_PATHS).map((k) => sel[k] as Img).find((v) => v && typeof v === 'object' && v.asset)

/** Studio list thumbnail: hero images are wide with the subject on the right, so anchor the crop to the right edge. */
const rightThumb = (img: Img) =>
  img?.asset
    ? () =>
        createElement('img', {
          src: urlFor(img as never).width(240).height(120).fit('max').url(),
          alt: '',
          style: { width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'right center' },
        })
    : undefined

const routedPreview = {
  select: { title: 'title', slug: 'slug.current', parent: 'parent.slug.current', ...HERO_IMAGE_PATHS },
  prepare: (sel: Record<string, unknown> & { title?: string; slug?: string; parent?: string }) => ({
    title: sel.title,
    subtitle: sel.slug === 'home' ? '/' : `/${sel.parent ? `${sel.parent}/` : ''}${sel.slug ?? ''}/`,
    media: rightThumb(firstImage(sel)) as never,
  }),
}

export const siteSettings = defineType({
  name: 'siteSettings',
  title: 'Site settings',
  type: 'document',
  groups: [
    { name: 'brand', title: 'Brand & contact', default: true },
    { name: 'nav', title: 'Menu' },
    { name: 'footer', title: 'Footer' },
    { name: 'trust', title: 'Ratings & regulators' },
    { name: 'blog', title: 'Blog' },
    { name: 'notFound', title: 'Page not found (404)' },
    { name: 'seo', title: 'SEO defaults' },
    { name: 'redirects', title: 'Redirects' },
    { name: 'tracking', title: 'Tracking' },
  ],
  fields: [
    defineField({ name: 'title', title: 'Site name', type: 'string', group: 'brand', validation: (r) => r.required() }),
    defineField({
      name: 'headCode', title: 'Code at the top of <head>', type: 'text', rows: 12, group: 'tracking',
      description: 'Added to every page immediately after <head>, e.g. the Google Tag Manager tag. Only <script>, <noscript>, <style>, <meta> and <link> tags are used. Changes go live within a minute of publishing.',
    }),
    defineField({ name: 'legalName', type: 'string', group: 'brand' }),
    defineField({ name: 'logo', type: 'imageWithAlt', group: 'brand' }),
    defineField({ name: 'favicon', title: 'Favicon (square, at least 512×512 PNG)', type: 'image', group: 'brand' }),
    defineField({ name: 'logoLight', title: 'Logo (light, for dark backgrounds)', type: 'imageWithAlt', group: 'brand' }),
    defineField({ name: 'phone', type: 'string', group: 'brand' }),
    defineField({ name: 'phoneLabel', title: 'Label above phone', type: 'string', initialValue: 'Call us now', group: 'brand' }),
    defineField({ name: 'email', type: 'string', group: 'brand' }),
    defineField({ name: 'address', type: 'object', group: 'brand', fields: [
      defineField({ name: 'street', type: 'string' }), defineField({ name: 'locality', type: 'string' }),
      defineField({ name: 'region', type: 'string' }), defineField({ name: 'postcode', type: 'string' }),
      defineField({ name: 'country', type: 'string', initialValue: 'GB' }),
    ] }),
    defineField({ name: 'geo', type: 'geopoint', group: 'brand' }),
    defineField({ name: 'openingHoursText', title: 'Opening hours (as shown)', type: 'array', group: 'brand', of: [{ type: 'string' }], description: 'One line each, e.g. "Monday to Friday, 9am to 6pm"' }),
    defineField({ name: 'openingHours', title: 'Opening hours (structured data)', type: 'array', group: 'brand', of: [{ type: 'string' }], description: 'schema.org format, e.g. "Mo-Fr 09:00-18:00"' }),
    defineField({ name: 'mapEmbedUrl', title: 'Google Maps embed URL', type: 'url', group: 'brand', description: 'The map on the Contact page. In Google Maps: Share → Embed a map → copy the address inside src="…".' }),
    defineField({ name: 'mapLink', title: 'Google Business Profile link', type: 'url', group: 'brand' }),
    defineField({ name: 'social', type: 'array', group: 'brand', of: [defineArrayMember({ type: 'object', name: 'socialLink', fields: [
      defineField({ name: 'network', type: 'string', options: { list: ['facebook', 'instagram', 'linkedin', 'x', 'youtube', 'tiktok'] } }),
      defineField({ name: 'url', type: 'url' }),
    ], preview: { select: { title: 'network', subtitle: 'url' } } })] }),
    defineField({ name: 'headerCta', title: 'Header button', type: 'cta', group: 'nav' }),
    defineField({ name: 'mainNav', title: 'Main menu', type: 'array', group: 'nav', of: [{ type: 'navItem' }] }),
    defineField({ name: 'footerColumns', type: 'array', group: 'footer', of: [defineArrayMember({ type: 'object', name: 'footerColumn', fields: [
      defineField({ name: 'heading', type: 'string' }), defineField({ name: 'links', type: 'array', of: [{ type: 'link' }] }),
    ], preview: { select: { title: 'heading' } } })] }),
    defineField({ name: 'footerBlurb', type: 'text', rows: 3, group: 'footer' }),
    defineField({ name: 'legalLinks', type: 'array', group: 'footer', of: [{ type: 'link' }] }),
    defineField({ name: 'disclaimer', title: 'Medical disclaimer', type: 'richText', group: 'footer' }),
    defineField({ name: 'copyright', type: 'string', group: 'footer', description: '"{year}" is replaced with the current year.' }),
    defineField({ name: 'poweredBy', type: 'object', group: 'footer', fields: [
      defineField({ name: 'label', type: 'string' }), defineField({ name: 'url', type: 'url' }), defineField({ name: 'logo', type: 'imageWithAlt' }),
    ] }),
    defineField({ name: 'rating', type: 'object', group: 'trust', fields: [
      defineField({ name: 'value', type: 'number' }), defineField({ name: 'count', type: 'number' }),
      defineField({ name: 'source', type: 'string', initialValue: 'Google' }), defineField({ name: 'url', type: 'url' }),
      defineField({ name: 'emitSchema', title: 'Add AggregateRating to structured data', type: 'boolean', initialValue: false,
        description: 'Only switch on once the client confirms the rating can be marked up.' }),
    ] }),
    defineField({ name: 'regulatorStrip', title: 'Regulator logos (single strip image)', type: 'imageWithAlt', group: 'trust' }),
    defineField({ name: 'regulators', type: 'array', group: 'trust', of: [defineArrayMember({ type: 'object', name: 'regulator', fields: [
      defineField({ name: 'name', type: 'string' }), defineField({ name: 'logo', type: 'imageWithAlt' }), defineField({ name: 'url', type: 'url' }),
    ], preview: { select: { title: 'name', media: 'logo' } } })] }),
    defineField({ name: 'postHeroCtas', title: 'Article hero buttons', type: 'array', of: [{ type: 'cta' }], group: 'blog' }),
    defineField({ name: 'postPromo', title: 'Article sidebar promo', type: 'object', group: 'blog', fields: [
      defineField({ name: 'image', type: 'imageWithAlt' }), defineField({ name: 'eyebrow', type: 'string' }), defineField({ name: 'title', type: 'string' }),
      defineField({ name: 'body', title: 'Text, price and links', type: 'flowColumn' }),
    ] }),
    defineField({ name: 'postDisclaimer', title: 'Article disclaimer', type: 'richText', group: 'blog' }),
    defineField({ name: 'postShowShare', title: 'Show share links under articles', type: 'boolean', initialValue: true, group: 'blog' }),
    defineField({ name: 'postDefaultAuthor', title: 'Default author', type: 'reference', to: [{ type: 'person' }], group: 'blog',
      description: 'Shown in the byline and the "About the author" box of any post that has no author of its own.' }),
    defineField({ name: 'postAuthorHeading', title: 'Author box heading', type: 'string', initialValue: 'About the author', group: 'blog' }),
    defineField({ name: 'postRelatedHeading', title: 'Related articles heading', type: 'object', group: 'blog', fields: [
      defineField({ name: 'eyebrow', type: 'string' }), defineField({ name: 'heading', type: 'string' }), defineField({ name: 'link', type: 'link' }),
    ] }),
    { ...sectionsField, name: 'postSections', title: 'Sections after every article', group: 'blog' },
    defineField({
      name: 'notFound', title: 'Page not found (404)', type: 'object', group: 'notFound',
      description: 'Shown when someone opens an address that does not exist, e.g. an old link or a typo.',
      fields: [
        defineField({ name: 'kicker', title: 'Small heading', type: 'string', initialValue: 'Error 404' }),
        defineField({ name: 'heading', type: 'string', validation: (r) => r.required() }),
        defineField({ name: 'text', type: 'text', rows: 3 }),
        defineField({ name: 'ctas', title: 'Buttons', type: 'array', of: [{ type: 'cta' }], validation: (r) => r.max(3) }),
        defineField({ name: 'linksHeading', title: 'Suggestions heading', type: 'string' }),
        defineField({ name: 'linksText', title: 'Suggestions intro', type: 'text', rows: 2 }),
        defineField({
          name: 'links', title: 'Suggested pages', type: 'array', validation: (r) => r.max(8),
          of: [defineArrayMember({
            type: 'object', name: 'notFoundLink',
            fields: [
              defineField({ name: 'icon', type: 'string', options: { list: ICONS } }),
              defineField({ name: 'kicker', title: 'Small label', type: 'string' }),
              defineField({ name: 'title', type: 'string', validation: (r) => r.required() }),
              defineField({ name: 'description', type: 'string' }),
              defineField({ name: 'link', type: 'link', validation: (r) => r.required() }),
            ],
            preview: { select: { title: 'title', subtitle: 'kicker' } },
          })],
        }),
        defineField({ name: 'helpText', title: 'Help line', type: 'string', description: 'Shown under the suggestions, before the phone number and email from Brand & contact.' }),
      ],
    }),
    defineField({ name: 'defaultSeo', type: 'seo', group: 'seo' }),
    defineField({ name: 'titleTemplate', type: 'string', group: 'seo', initialValue: '%s | Refocus' }),
    defineField({
      name: 'redirects', title: 'Redirects', type: 'array', group: 'redirects', of: [{ type: 'redirectRule' }],
      description: 'Old addresses sent to new ones. Publishing a change here redeploys the site automatically; it takes effect in a few minutes. Exact addresses are checked before patterns.',
      validation: (r) => r.custom((rules?: { from?: string }[]) => {
        const seen = new Set<string>()
        for (const f of (rules ?? []).map((x) => x.from).filter(Boolean) as string[]) {
          if (seen.has(f)) return `${f} is listed more than once`
          seen.add(f)
        }
        return true
      }),
    }),
  ],
  preview: { prepare: () => ({ title: 'Site settings' }) },
})

export const page = defineType({
  name: 'page',
  title: 'Page',
  type: 'document',
  groups,
  fields: [
    defineField({ name: 'title', type: 'string', group: 'content', validation: (r) => r.required() }),
    defineField({ name: 'shortTitle', title: 'Short name (menu, breadcrumbs)', type: 'string', group: 'content' }),
    defineField({ name: 'breadcrumbTitle', title: 'Name in breadcrumbs', type: 'string', group: 'content', description: 'Optional. Shown in breadcrumbs instead of the short name, e.g. "Assessments".' }),
    slugField,
    parentField,
    defineField({
      name: 'hidePage', title: 'Hide this page', type: 'boolean', group: 'settings', initialValue: false,
      description: 'Takes this page off the site (its URL returns 404 and links to it are removed) while pages underneath it keep their URLs. Use this instead of Unpublish for a page that is the parent of other pages.',
    }),
    defineField({ name: 'hub', title: 'Category (hub)', type: 'reference', to: [{ type: 'hub' }], group: 'settings', description: 'Used for breadcrumbs and related links. Independent of the URL.' }),
    defineField({ name: 'template', type: 'string', group: 'settings', initialValue: 'standard', options: { list: ['home', 'standard', 'prices', 'contact', 'about', 'blogIndex', 'landing', 'legal'] },
      description: '"legal" is a text page (policies, terms, thank-you): a heading band and the Text field below.' }),
    defineField({ name: 'intro', title: 'Intro (under the heading)', type: 'text', rows: 2, group: 'content', hidden: ({ parent }) => parent?.template !== 'legal' }),
    defineField({ name: 'lastUpdated', title: 'Last updated', type: 'date', group: 'content', hidden: ({ parent }) => parent?.template !== 'legal' }),
    defineField({ name: 'body', title: 'Text', type: 'postBody', group: 'content', hidden: ({ parent }) => parent?.template !== 'legal' }),
    defineField({ name: 'hideBreadcrumbs', type: 'boolean', group: 'settings' }),
    sectionsField,
    seoField,
  ],
  preview: routedPreview,
})

export const hub = defineType({
  name: 'hub',
  title: 'Hub',
  type: 'document',
  groups,
  fields: [
    defineField({ name: 'title', type: 'string', group: 'content', validation: (r) => r.required() }),
    defineField({ name: 'shortTitle', title: 'Short name (menu, breadcrumbs)', type: 'string', group: 'content' }),
    defineField({ name: 'breadcrumbTitle', title: 'Name in breadcrumbs', type: 'string', group: 'content', description: 'Optional. Shown in breadcrumbs instead of the short name, e.g. "Assessments".' }),
    slugField,
    parentField,
    defineField({
      name: 'hidePage', title: 'Hide this page', type: 'boolean', group: 'settings', initialValue: false,
      description: 'Takes this page off the site (its URL returns 404 and links to it are removed) while pages underneath it keep their URLs. Use this instead of Unpublish for a page that is the parent of other pages.',
    }),
    defineField({ name: 'summary', type: 'text', rows: 2, group: 'content', description: 'Used on cards linking to this hub.' }),
    defineField({ name: 'cardImage', type: 'imageWithAlt', group: 'content' }),
    defineField({ name: 'icon', type: 'string', group: 'content' }),
    sectionsField,
    seoField,
  ],
  preview: routedPreview,
})

export const service = defineType({
  name: 'service',
  title: 'Service',
  type: 'document',
  groups,
  fields: [
    defineField({ name: 'title', type: 'string', group: 'content', validation: (r) => r.required() }),
    defineField({ name: 'shortTitle', title: 'Short name (menu, cards, breadcrumbs)', type: 'string', group: 'content' }),
    defineField({ name: 'breadcrumbTitle', title: 'Name in breadcrumbs', type: 'string', group: 'content', description: 'Optional. Shown in breadcrumbs instead of the short name, e.g. "Assessments".' }),
    slugField,
    parentField,
    defineField({ name: 'hub', title: 'Category (hub)', type: 'reference', to: [{ type: 'hub' }], group: 'settings', validation: (r) => r.required() }),
    defineField({ name: 'summary', type: 'text', rows: 2, group: 'content', description: 'Used on service cards.' }),
    defineField({ name: 'cardImage', type: 'imageWithAlt', group: 'content' }),
    defineField({ name: 'icon', type: 'string', group: 'content' }),
    defineField({ name: 'fromPrice', type: 'reference', to: [{ type: 'priceItem' }], group: 'content', description: 'Shown as "from £…" on cards and in structured data.' }),
    defineField({ name: 'medicalSpecialty', type: 'string', group: 'seo', options: { list: ['Psychiatric', 'Neurologic', 'Endocrine', 'PrimaryCare'] } }),
    defineField({ name: 'reviewer', title: 'Medically reviewed by', type: 'reference', to: [{ type: 'person' }], group: 'seo', description: 'Structured data (MedicalWebPage reviewedBy). Write the visible "Medically reviewed by" line in the page itself.' }),
    defineField({ name: 'lastReviewed', title: 'Last medically reviewed', type: 'date', group: 'seo', description: 'Structured data (MedicalWebPage lastReviewed). Empty: the date the page was last published.' }),
    defineField({ name: 'procedureType', title: 'Procedure type (structured data)', type: 'string', group: 'seo', initialValue: 'MedicalProcedure',
      options: { list: [
        { title: 'Medical procedure', value: 'MedicalProcedure' },
        { title: 'Diagnostic procedure (assessments)', value: 'DiagnosticProcedure' },
        { title: 'Therapeutic procedure (treatments)', value: 'TherapeuticProcedure' },
      ] } }),
    defineField({ name: 'condition', title: 'Condition (structured data)', type: 'object', group: 'seo', description: 'The medical condition this service assesses or treats (MedicalCondition).', fields: [
      defineField({ name: 'name', type: 'string', description: 'e.g. Attention deficit hyperactivity disorder' }),
      defineField({ name: 'alternateName', type: 'string', description: 'e.g. ADHD' }),
      defineField({ name: 'icd10', title: 'ICD-10 code', type: 'string', description: 'e.g. F90' }),
      defineField({ name: 'sameAs', title: 'Reference page', type: 'url', description: 'e.g. the NHS page about the condition' }),
    ] }),
    sectionsField,
    seoField,
  ],
  preview: routedPreview,
})

export const post = defineType({
  name: 'post',
  title: 'Blog post',
  type: 'document',
  groups,
  fields: [
    defineField({ name: 'title', type: 'string', group: 'content', validation: (r) => r.required() }),
    slugField,
    defineField({ name: 'excerpt', title: 'Card excerpt', type: 'text', rows: 3, group: 'content' }),
    defineField({ name: 'subtitle', title: 'Hero subtitle', type: 'text', rows: 3, group: 'content' }),
    defineField({ name: 'coverImage', title: 'Card image', type: 'imageWithAlt', group: 'content' }),
    defineField({ name: 'heroImage', type: 'imageWithAlt', group: 'content' }),
    defineField({ name: 'heroImagePosition', type: 'string', group: 'content', initialValue: '72% center' }),
    defineField({ name: 'externalUrl', title: 'Live article URL (until migrated)', type: 'url', group: 'settings',
      description: 'While this post has no body, its card links here. Leave empty once the article is written in the Studio.' }),
    defineField({ name: 'author', type: 'reference', to: [{ type: 'person' }], group: 'content' }),
    defineField({ name: 'authorLabel', title: 'Byline (when there is no author)', type: 'string', group: 'content', initialValue: 'By the Refocus team' }),
    defineField({ name: 'readingTime', title: 'Reading time override (minutes)', type: 'number', group: 'content', description: 'Worked out from the body when empty.' }),
    defineField({ name: 'reviewer', title: 'Medically reviewed by', type: 'reference', to: [{ type: 'person' }], group: 'content' }),
    defineField({ name: 'categories', type: 'array', of: [{ type: 'reference', to: [{ type: 'category' }] }], group: 'content' }),
    defineField({ name: 'publishedAt', type: 'datetime', group: 'content', validation: (r) => r.required() }),
    defineField({ name: 'updatedAt', type: 'datetime', group: 'content' }),
    defineField({ name: 'body', type: 'postBody', group: 'content', description: 'The table of contents is built from the H2 headings.' }),
    defineField({ name: 'related', type: 'array', of: [{ type: 'reference', weak: true, to: [{ type: 'post' }, { type: 'service' }] }], group: 'content', validation: (r) => r.max(3) }),
    seoField,
  ],
  orderings: [{ title: 'Newest', name: 'publishedDesc', by: [{ field: 'publishedAt', direction: 'desc' }] }],
  preview: {
    select: { title: 'title', date: 'publishedAt', hero: 'heroImage', cover: 'coverImage' },
    prepare: ({ title, date, hero, cover }) => ({ title, subtitle: date ? String(date).slice(0, 10) : '', media: rightThumb(hero?.asset ? hero : cover) as never }),
  },
})

export const person = defineType({
  name: 'person',
  title: 'Team member',
  type: 'document',
  fields: [
    defineField({ name: 'name', type: 'string', validation: (r) => r.required() }),
    defineField({ name: 'slug', type: 'slug', options: { source: 'name' } }),
    defineField({ name: 'role', type: 'string' }),
    defineField({ name: 'credentials', title: 'Post-nominals / registration', type: 'string', description: 'e.g. "MBChB MRCPsych · GMC 1234567"' }),
    defineField({ name: 'photo', type: 'imageWithAlt' }),
    defineField({ name: 'shortBio', title: 'Short bio', type: 'text', rows: 3, description: 'Two or three sentences. Used in the "About the author" box on blog posts.' }),
    defineField({ name: 'profileLink', title: 'Profile link', type: 'link', description: 'Where "Read full profile" goes, e.g. the About page team section.' }),
    defineField({ name: 'team', type: 'string', options: { list: ['clinical', 'neuroscience', 'admin'] } }),
    defineField({ name: 'tags', title: 'Services (for filtering)', type: 'array', of: [{ type: 'string' }], options: { layout: 'tags' } }),
    defineField({ name: 'showOnHomepage', type: 'boolean', initialValue: false }),
    defineField({ name: 'order', type: 'number' }),
    defineField({ name: 'sameAs', title: 'Profile links (GMC, LinkedIn…)', type: 'array', of: [{ type: 'url' }] }),
  ],
  orderings: [{ title: 'Order', name: 'order', by: [{ field: 'order', direction: 'asc' }] }],
  preview: { select: { title: 'name', subtitle: 'role', media: 'photo' } },
})

export const testimonial = defineType({
  name: 'testimonial',
  title: 'Review',
  type: 'document',
  fields: [
    defineField({ name: 'author', type: 'string', validation: (r) => r.required() }),
    defineField({ name: 'quote', type: 'text', rows: 5, validation: (r) => r.required() }),
    defineField({ name: 'rating', type: 'number', initialValue: 5, validation: (r) => r.min(1).max(5) }),
    defineField({ name: 'source', type: 'string', initialValue: 'Google' }),
    defineField({ name: 'date', type: 'date' }),
    defineField({ name: 'tags', type: 'array', of: [{ type: 'string' }], options: { layout: 'tags' } }),
    defineField({ name: 'order', type: 'number' }),
  ],
  orderings: [{ title: 'Order', name: 'order', by: [{ field: 'order', direction: 'asc' }] }],
  preview: { select: { title: 'author', subtitle: 'quote' } },
})

export const priceItem = defineType({
  name: 'priceItem',
  title: 'Price',
  type: 'document',
  fields: [
    defineField({ name: 'name', type: 'string', validation: (r) => r.required() }),
    defineField({ name: 'price', title: 'Price (£)', type: 'number', description: 'The price people pay now (the offer price during an offer).' }),
    defineField({ name: 'priceText', title: 'Price text override', type: 'string', description: 'e.g. "From £495" or "POA"' }),
    defineField({ name: 'wasPrice', title: 'Full price (£), during an offer', type: 'number', description: 'Fill in only while an offer runs: the price is then shown as the offer price, with this full price struck through and the saving. Clear it when the offer ends.' }),
    defineField({ name: 'note', type: 'string' }),
    defineField({ name: 'includes', type: 'array', of: [{ type: 'string' }] }),
    defineField({ name: 'service', type: 'reference', to: [{ type: 'service' }] }),
  ],
  preview: {
    select: { title: 'name', price: 'price', text: 'priceText', service: 'service.title' },
    prepare: ({ title, price, text, service }) => ({ title, subtitle: [service, text || (price != null ? `£${price}` : '')].filter(Boolean).join(' · ') }),
  },
})

export const category = defineType({
  name: 'category',
  title: 'Blog category',
  type: 'document',
  fields: [
    defineField({ name: 'title', type: 'string', validation: (r) => r.required() }),
    defineField({ name: 'slug', type: 'slug', options: { source: 'title' }, description: 'The category page lives at /neuro-blog/category/<slug>/.' }),
    defineField({ name: 'order', type: 'number' }),
    defineField({ name: 'heading', title: 'Page heading', type: 'string', description: 'H1 of the category page. Defaults to "<Category> articles".' }),
    defineField({ name: 'description', title: 'Intro', type: 'text', rows: 3, description: 'Shown under the heading on the category page.' }),
    defineField({ name: 'seo', title: 'SEO', type: 'seo' }),
  ],
  orderings: [{ title: 'Order', name: 'order', by: [{ field: 'order', direction: 'asc' }] }],
  preview: { select: { title: 'title', slug: 'slug.current' }, prepare: ({ title, slug }) => ({ title, subtitle: `/neuro-blog/category/${slug ?? ''}/` }) },
})

export const redirectRule = defineType({
  name: 'redirectRule',
  title: 'Redirect',
  type: 'object',
  fields: [
    defineField({ name: 'from', type: 'string', description: 'Old path, e.g. /old-page/. A pattern like /2026/:path* matches everything below it.',
      validation: (r) => r.required().custom((v) => (v?.startsWith('/') ? true : 'Must start with /')) }),
    defineField({ name: 'to', type: 'string', description: 'New path on this site, e.g. /prices/ (or a full URL for another site).', validation: (r) => r.required() }),
    defineField({ name: 'permanent', type: 'boolean', initialValue: true, description: 'Permanent (308, treated by Google as a 301). Leave on unless the move is temporary.' }),
    defineField({ name: 'note', type: 'string' }),
  ],
  preview: { select: { title: 'from', to: 'to', permanent: 'permanent', note: 'note' }, prepare: ({ title, to, permanent, note }) => ({ title, subtitle: `→ ${to ?? ''}${permanent === false ? ' (temporary)' : ''}${note ? ` · ${note}` : ''}` }) },
})

export const documentTypes = [siteSettings, page, hub, service, post, person, testimonial, priceItem, category, redirectRule]
export const SINGLETONS = ['siteSettings']

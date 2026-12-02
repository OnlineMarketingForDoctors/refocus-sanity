import { defineArrayMember, defineField, defineType, type FieldDefinition } from 'sanity'
import { humanizeClass, ICONS, sectionBaseFields, sectionGroups } from './objects'

/** Build a page-builder section: shared base fields + the section's own fields. */
function section(name: string, title: string, fields: FieldDefinition[], opts: { icon?: string; variants?: string[] } = {}) {
  const variant = opts.variants
    ? [defineField({ name: 'variant', type: 'string', initialValue: opts.variants[0], options: { list: opts.variants }, group: 'design' })]
    : []
  return defineType({
    name,
    title,
    type: 'object',
    groups: sectionGroups,
    fields: [...sectionBaseFields, ...variant, ...fields.map((f) => ({ group: 'content', ...f }))],
    preview: {
      select: { label: 'label', heading: 'heading', eyebrow: 'eyebrow', variant: 'variant', base: 'baseClass', layout: 'layoutClass' },
      prepare: ({ label, heading, eyebrow, variant, base, layout }) => {
        const style = humanizeClass(base || layout)
        return { title: label || heading || eyebrow || style || title, subtitle: [title, style, variant].filter(Boolean).join(' · ') }
      },
    },
  })
}

const ctas = defineField({ name: 'ctas', title: 'Buttons', type: 'array', of: [{ type: 'cta' }] })
const icon = defineField({ name: 'icon', type: 'string', options: { list: ICONS } })

export const heroSection = section('heroSection', 'Hero', [
  defineField({ name: 'h1', title: 'Page heading (H1)', type: 'string', validation: (r) => r.required() }),
  defineField({ name: 'h1Rich', title: 'Page heading with formatting (optional)', type: 'richText', description: 'Overrides the plain heading when the design needs line breaks or styled words.' }),
  defineField({ name: 'longHeading', title: 'Long heading (smaller type)', type: 'boolean', initialValue: false }),
  defineField({ name: 'sub', title: 'Sub-heading', type: 'text', rows: 3 }),
  defineField({ name: 'image', type: 'imageWithAlt' }),
  defineField({ name: 'imagePosition', type: 'string', description: 'CSS object-position, e.g. "78% center"', initialValue: '78% center' }),
  defineField({ name: 'video', type: 'file', options: { accept: 'video/mp4' } }),
  defineField({ name: 'videoMobile', type: 'file', options: { accept: 'video/mp4' } }),
  ctas,
  defineField({ name: 'points', title: 'Tick points', type: 'array', of: [{ type: 'string' }] }),
  defineField({ name: 'showRating', title: 'Show Google rating badge', type: 'boolean', initialValue: false }),
  defineField({ name: 'overlayCard', type: 'object', fields: [
    defineField({ name: 'image', type: 'imageWithAlt' }), defineField({ name: 'title', type: 'string' }),
    defineField({ name: 'text', type: 'string' }), defineField({ name: 'link', type: 'link' }),
  ] }),
], { variants: ['fullBleed', 'homeVideo'] })

export const richTextSection = section('richTextSection', 'Content', [
  defineField({ name: 'headBody', title: 'Extra content under the heading', type: 'richText', hidden: ({ parent }) => Boolean(parent?.baseClass || parent?.noWrap) }),
  defineField({
    name: 'body', type: 'flow',
    description: 'All of this section’s text, images and buttons. One-off layouts keep their heading here too.',
  }),
  defineField({ name: 'wrapClass', title: 'Container layout style', type: 'string', group: 'design' }),
  defineField({ name: 'background', title: 'Background and decoration (before the container)', type: 'flowColumn', group: 'design' }),
  defineField({ name: 'noWrap', title: 'Body is the whole section (no container or heading)', type: 'boolean', group: 'design' }),
  defineField({ name: 'sectionTag', title: 'HTML element', type: 'string', group: 'design', description: 'section (default), nav, div or dialog' }),
  defineField({ name: 'baseClass', title: 'Section style', type: 'string', group: 'design', description: 'Replaces the default "section dx" classes.' }),
  defineField({ name: 'attrs', title: 'HTML attributes', type: 'array', of: [{ type: 'htmlAttr' }], group: 'design' }),
])

export const cardGridSection = section('cardGridSection', 'Card grid', [
  defineField({ name: 'cards', type: 'array', of: [defineArrayMember({ type: 'object', name: 'card', fields: [
    icon, defineField({ name: 'image', type: 'imageWithAlt' }), defineField({ name: 'label', title: 'Badge / sub-label', type: 'string' }),
    defineField({ name: 'title', type: 'string' }), defineField({ name: 'body', type: 'richText' }),
    defineField({ name: 'link', type: 'link' }), defineField({ name: 'featured', type: 'boolean' }),
  ], preview: { select: { title: 'title', media: 'image' } } })] }),
  defineField({ name: 'columns', type: 'number', initialValue: 3, options: { list: [1, 2, 3, 4, 5] } }),
  defineField({ name: 'media', title: 'Side images (optional)', type: 'array', of: [{ type: 'imageWithAlt' }], validation: (r) => r.max(2) }),
  defineField({ name: 'footer', title: 'Text below the cards', type: 'richText' }),
], { variants: ['icon', 'tool', 'stage', 'image', 'diff'] })

export const serviceGridSection = section('serviceGridSection', 'Service grid', [
  defineField({ name: 'groups', type: 'array', of: [defineArrayMember({ type: 'object', name: 'serviceGroup', fields: [
    defineField({ name: 'label', type: 'string' }), defineField({ name: 'sublabel', type: 'string' }),
    defineField({ name: 'services', type: 'array', of: [{ type: 'reference', to: [{ type: 'service' }, { type: 'hub' }, { type: 'page' }] }] }),
  ], preview: { select: { title: 'label' } } })] }),
], { variants: ['cards', 'compact', 'overlay'] })

export const accordionSection = section('accordionSection', 'FAQ / accordion', [
  defineField({ name: 'items', type: 'array', of: [defineArrayMember({ type: 'object', name: 'faqItem', fields: [
    defineField({ name: 'question', type: 'string', validation: (r) => r.required() }), defineField({ name: 'answer', type: 'richText' }),
  ], preview: { select: { title: 'question' } } })] }),
  defineField({ name: 'showContactCard', type: 'boolean', initialValue: true }),
  defineField({ name: 'emitFaqSchema', title: 'Mark up as FAQ for search engines', type: 'boolean', initialValue: true }),
])

export const iconListSection = section('iconListSection', 'Icon list', [
  defineField({ name: 'items', type: 'array', of: [defineArrayMember({ type: 'object', name: 'iconItem', fields: [
    icon, defineField({ name: 'title', type: 'string' }), defineField({ name: 'body', type: 'text', rows: 2 }),
  ], preview: { select: { title: 'title' } } })] }),
  defineField({ name: 'note', type: 'richText' }),
], { variants: ['chips', 'checklist', 'cards', 'values', 'conditions'] })

export const processSection = section('processSection', 'Process steps', [
  defineField({ name: 'steps', type: 'array', of: [defineArrayMember({ type: 'object', name: 'step', fields: [
    defineField({ name: 'label', title: 'Small label (e.g. "Step 1")', type: 'string' }), defineField({ name: 'title', type: 'string' }),
    defineField({ name: 'body', type: 'richText' }),
  ], preview: { select: { title: 'title', subtitle: 'label' } } })] }),
  defineField({ name: 'image', type: 'imageWithAlt' }),
  defineField({ name: 'footnote', type: 'text', rows: 2 }),
], { variants: ['accordion', 'timeline', 'numbered'] })

export const testimonialSection = section('testimonialSection', 'Testimonials', [
  defineField({ name: 'source', type: 'string', initialValue: 'all', options: { list: ['all', 'byTag', 'picked'], layout: 'radio', direction: 'horizontal' } }),
  defineField({ name: 'tags', type: 'array', of: [{ type: 'string' }], hidden: ({ parent }) => parent?.source !== 'byTag' }),
  defineField({ name: 'testimonials', type: 'array', of: [{ type: 'reference', to: [{ type: 'testimonial' }] }], hidden: ({ parent }) => parent?.source !== 'picked' }),
  defineField({ name: 'showAggregate', title: 'Show Google rating', type: 'boolean', initialValue: true }),
])

export const pricingSection = section('pricingSection', 'Pricing', [
  defineField({ name: 'offerBanner', type: 'object', fields: [
    defineField({ name: 'tag', type: 'string' }), defineField({ name: 'text', type: 'richText' }), defineField({ name: 'countdownTo', type: 'datetime' }),
  ] }),
  defineField({ name: 'groups', type: 'array', of: [{ type: 'reference', to: [{ type: 'priceGroup' }] }], description: 'Full price list (prices page).' }),
  defineField({ name: 'items', type: 'array', of: [{ type: 'reference', to: [{ type: 'priceItem' }] }], description: 'Price box (service pages).' }),
  defineField({ name: 'boxTitle', type: 'string' }),
  defineField({ name: 'sideContent', title: 'Text beside the price box', type: 'richText' }),
  defineField({ name: 'footnote', type: 'text', rows: 2 }),
  ctas,
], { variants: ['priceBox', 'fullPriceList'] })

export const ctaSection = section('ctaSection', 'Call to action', [
  defineField({ name: 'body', type: 'text', rows: 3 }),
  defineField({ name: 'image', type: 'imageWithAlt' }),
  ctas,
  defineField({ name: 'showPhone', type: 'boolean', initialValue: true }),
  defineField({ name: 'showEmail', type: 'boolean', initialValue: false }),
  defineField({ name: 'smallPrint', type: 'string' }),
], { variants: ['band', 'talk', 'closing'] })

export const teamSection = section('teamSection', 'Team', [
  defineField({ name: 'source', type: 'string', initialValue: 'picked', options: { list: ['picked', 'homepage', 'all'], layout: 'radio', direction: 'horizontal' } }),
  defineField({ name: 'people', type: 'array', of: [{ type: 'reference', to: [{ type: 'person' }] }], hidden: ({ parent }) => parent?.source !== 'picked' }),
  defineField({ name: 'filterable', type: 'boolean', initialValue: false }),
], { variants: ['compact', 'carousel', 'grid'] })

export const contrastSection = section('contrastSection', 'Contrast (without / with)', [
  defineField({ name: 'left', type: 'object', fields: [defineField({ name: 'title', type: 'string' }), defineField({ name: 'items', type: 'array', of: [{ type: 'string' }] })] }),
  defineField({ name: 'right', type: 'object', fields: [defineField({ name: 'title', type: 'string' }), defineField({ name: 'items', type: 'array', of: [{ type: 'string' }] })] }),
  defineField({ name: 'note', type: 'text', rows: 2 }),
])

export const statementSection = section('statementSection', 'Statement', [
  defineField({ name: 'text', type: 'text', rows: 3 }),
  defineField({ name: 'highlight', title: 'Highlighted second line', type: 'text', rows: 2 }),
  defineField({ name: 'sub', type: 'text', rows: 2 }),
], { variants: ['belief', 'inline'] })

export const calloutSection = section('calloutSection', 'Callout / safety', [
  defineField({ name: 'body', type: 'richText' }),
  defineField({ name: 'important', title: 'Important box', type: 'object', fields: [defineField({ name: 'title', type: 'string' }), defineField({ name: 'body', type: 'richText' })] }),
  defineField({ name: 'aside', title: 'Safety notice (side box)', type: 'object', fields: [defineField({ name: 'title', type: 'string' }), defineField({ name: 'body', type: 'richText' })] }),
  defineField({ name: 'image', type: 'imageWithAlt' }),
  ctas,
], { variants: ['info', 'safety'] })

export const formSection = section('formSection', 'Form', [
  defineField({ name: 'form', type: 'string', initialValue: 'consultation', options: { list: ['consultation', 'contact', 'notify', 'newsletter'] } }),
  defineField({ name: 'formTitle', type: 'string' }),
  defineField({ name: 'formIntro', type: 'text', rows: 2 }),
  defineField({ name: 'fields', type: 'array', of: [defineArrayMember({ type: 'object', name: 'formField', fields: [
    defineField({ name: 'name', type: 'string' }), defineField({ name: 'label', type: 'string' }),
    defineField({ name: 'type', type: 'string', options: { list: ['text', 'email', 'tel', 'select', 'textarea'] } }),
    defineField({ name: 'required', type: 'boolean', initialValue: true }), defineField({ name: 'fullWidth', type: 'boolean' }),
    defineField({ name: 'options', type: 'array', of: [{ type: 'string' }] }),
  ], preview: { select: { title: 'label', subtitle: 'type' } } })] }),
  defineField({ name: 'submitLabel', type: 'string' }),
  defineField({ name: 'recipient', type: 'string', description: 'Placeholder forms open the visitor’s email app addressed here.' }),
  defineField({ name: 'subject', type: 'string' }),
  defineField({ name: 'smallPrint', type: 'string' }),
  defineField({ name: 'sideContent', type: 'richText' }),
  defineField({ name: 'facts', type: 'array', of: [defineArrayMember({ type: 'object', name: 'fact', fields: [defineField({ name: 'value', type: 'string' }), defineField({ name: 'label', type: 'string' })] })] }),
])

export const mapSection = section('mapSection', 'Map', [
  defineField({ name: 'cardHeading', type: 'string' }),
  ctas,
])

export const gallerySection = section('gallerySection', 'Gallery', [
  defineField({ name: 'images', type: 'array', of: [{ type: 'imageWithAlt' }] }),
  defineField({ name: 'lightbox', type: 'boolean', initialValue: true }),
])

export const productSection = section('productSection', 'Products', [
  defineField({ name: 'products', type: 'array', of: [defineArrayMember({ type: 'object', name: 'product', fields: [
    defineField({ name: 'name', type: 'string' }), defineField({ name: 'tag', type: 'string' }), defineField({ name: 'wavelength', type: 'string' }),
    defineField({ name: 'views', title: 'Images (front, inside)', type: 'array', of: [{ type: 'imageWithAlt' }] }),
    defineField({ name: 'body', type: 'richText' }), defineField({ name: 'bestFor', type: 'string' }),
    defineField({ name: 'price', type: 'string' }), defineField({ name: 'priceNote', type: 'string' }), ctas,
  ], preview: { select: { title: 'name', subtitle: 'price' } } })] }),
])

export const tableSection = section('tableSection', 'Comparison table', [
  defineField({ name: 'columns', type: 'array', of: [{ type: 'string' }] }),
  defineField({ name: 'rows', type: 'array', of: [defineArrayMember({ type: 'object', name: 'tableRow', fields: [defineField({ name: 'cells', type: 'array', of: [{ type: 'string' }] })], preview: { select: { cells: 'cells' }, prepare: ({ cells }) => ({ title: cells?.[0] }) } })] }),
  defineField({ name: 'footnote', type: 'text', rows: 2 }),
])

export const postFeedSection = section('postFeedSection', 'Blog feed', [
  defineField({ name: 'source', type: 'string', initialValue: 'latest', options: { list: ['latest', 'category', 'picked'] } }),
  defineField({ name: 'category', type: 'reference', to: [{ type: 'category' }], hidden: ({ parent }) => parent?.source !== 'category' }),
  defineField({ name: 'posts', type: 'array', of: [{ type: 'reference', to: [{ type: 'post' }] }], hidden: ({ parent }) => parent?.source !== 'picked' }),
  defineField({ name: 'count', type: 'number', initialValue: 12 }),
  defineField({ name: 'showFilter', type: 'boolean', initialValue: false }),
  defineField({ name: 'featureFirst', type: 'boolean', initialValue: false }),
  defineField({ name: 'skip', title: 'Skip the newest N posts', type: 'number', description: 'e.g. 1 when the newest post is featured above.' }),
  defineField({ name: 'pill', title: 'Badge on the featured post', type: 'string' }),
  defineField({ name: 'cardCta', title: 'Featured post button label', type: 'string' }),
  ctas,
  defineField({ name: 'emptyText', title: 'Text when a filter has no posts', type: 'string' }),
], { variants: ['grid', 'featured', 'latest'] })

export const newsletterSection = section('newsletterSection', 'Newsletter sign-up', [
  defineField({ name: 'body', type: 'text', rows: 2 }),
  defineField({ name: 'image', type: 'imageWithAlt' }),
  defineField({ name: 'smallPrint', type: 'string' }),
])

export const logoStripSection = section('logoStripSection', 'Regulator logos', [])

export const videoSection = section('videoSection', 'Video', [
  defineField({ name: 'video', type: 'file', options: { accept: 'video/mp4' } }),
  defineField({ name: 'poster', type: 'imageWithAlt' }),
  defineField({ name: 'captionTitle', type: 'string' }),
  defineField({ name: 'captionText', type: 'string' }),
  defineField({ name: 'body', type: 'richText' }),
  ctas,
])

export const tabsSection = section('tabsSection', 'Tabs', [
  defineField({ name: 'tabs', type: 'array', of: [defineArrayMember({ type: 'object', name: 'tab', fields: [
    defineField({ name: 'label', type: 'string' }), defineField({ name: 'image', type: 'imageWithAlt' }),
    defineField({ name: 'title', type: 'string' }), defineField({ name: 'body', type: 'richText' }), defineField({ name: 'link', type: 'link' }),
  ], preview: { select: { title: 'label', media: 'image' } } })] }),
])

/** The human-readable site map: every published page and post, grouped like the main menu. The lists are
 * built from the menu and the pages in the Studio, so they update when anything is published. */
export const sitemapSection = section('sitemapSection', 'Site map', [
  defineField({ name: 'startHeading', title: 'First group heading', type: 'string', initialValue: 'Start here' }),
  defineField({ name: 'startLinks', title: 'First group pages', type: 'array', of: [{ type: 'link' }], description: 'Listed before the menu groups, e.g. Home and the free consultation.' }),
  defineField({ name: 'postsHeading', title: 'Blog articles heading', type: 'string', initialValue: 'Blog articles' }),
  defineField({ name: 'topicsHeading', title: 'Blog topics heading', type: 'string', initialValue: 'Blog topics' }),
  defineField({ name: 'policiesHeading', title: 'Policies heading', type: 'string', initialValue: 'Policies' }),
  defineField({ name: 'otherHeading', title: 'Other pages heading', type: 'string', initialValue: 'Other pages' }),
  defineField({
    name: 'exclude', title: 'Leave out these pages', type: 'array', description: 'Hidden pages and pages hidden from search engines (e.g. thank-you pages) are left out already.',
    of: [{ type: 'reference', weak: true, to: [{ type: 'page' }, { type: 'hub' }, { type: 'service' }, { type: 'post' }] }],
  }),
])

/** Raw HTML escape hatch for one-off homepage layouts during the parity phase. Hidden from editors' insert menu. */
export const sectionTypes = [
  heroSection, richTextSection, cardGridSection, serviceGridSection, accordionSection, iconListSection, processSection,
  testimonialSection, pricingSection, ctaSection, teamSection, contrastSection, statementSection, calloutSection, formSection,
  mapSection, gallerySection, productSection, tableSection, postFeedSection, newsletterSection, logoStripSection, videoSection, tabsSection, sitemapSection,
]

/** The page-builder field, grouped in the insert menu. */
export const sectionsField = defineField({
  name: 'sections',
  title: 'Page sections',
  type: 'array',
  group: 'content',
  of: sectionTypes.map((t) => defineArrayMember({ type: t.name })),
  options: {
    insertMenu: {
      groups: [
        { name: 'content', title: 'Content', of: ['heroSection', 'richTextSection', 'cardGridSection', 'iconListSection', 'contrastSection', 'statementSection', 'calloutSection', 'tabsSection', 'tableSection'] },
        { name: 'services', title: 'Services & people', of: ['serviceGridSection', 'processSection', 'teamSection', 'productSection'] },
        { name: 'proof', title: 'Social proof', of: ['testimonialSection', 'logoStripSection'] },
        { name: 'conversion', title: 'Conversion', of: ['ctaSection', 'pricingSection', 'formSection', 'accordionSection', 'newsletterSection', 'mapSection'] },
        { name: 'media', title: 'Media & feeds', of: ['gallerySection', 'videoSection', 'postFeedSection', 'sitemapSection'] },
      ],
      views: [{ name: 'list' }],
    },
  },
})

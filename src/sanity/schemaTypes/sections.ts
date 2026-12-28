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
  defineField({ name: 'imageMobile', title: 'Mobile image (optional)', type: 'imageWithAlt', description: 'Shown on phones (up to 760px wide) instead of the image above. Use a portrait photo: phones show the hero full screen height, so a wide image is cropped to a narrow slice.' }),
  defineField({ name: 'imagePositionMobile', title: 'Mobile image position', type: 'string', description: 'CSS object-position for the mobile image, e.g. "center 20%".', initialValue: 'center 20%', hidden: ({ parent }) => !parent?.imageMobile?.asset }),
  defineField({ name: 'video', type: 'file', options: { accept: 'video/mp4' } }),
  defineField({ name: 'videoMobile', type: 'file', options: { accept: 'video/mp4' } }),
  ctas,
  defineField({ name: 'points', title: 'Tick points', type: 'array', of: [{ type: 'string' }] }),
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

export const accordionSection = section('accordionSection', 'FAQ / accordion', [
  defineField({ name: 'items', type: 'array', of: [defineArrayMember({ type: 'object', name: 'faqItem', fields: [
    defineField({ name: 'question', type: 'string', validation: (r) => r.required() }), defineField({ name: 'answer', type: 'richText' }),
  ], preview: { select: { title: 'question' } } })] }),
  defineField({ name: 'showContactCard', type: 'boolean', initialValue: true }),
  defineField({ name: 'emitFaqSchema', title: 'Mark up as FAQ for search engines', type: 'boolean', initialValue: true }),
])

export const testimonialSection = section('testimonialSection', 'Testimonials', [
  defineField({ name: 'source', type: 'string', initialValue: 'all', options: { list: ['all', 'byTag', 'picked'], layout: 'radio', direction: 'horizontal' } }),
  defineField({ name: 'tags', type: 'array', of: [{ type: 'string' }], hidden: ({ parent }) => parent?.source !== 'byTag' }),
  defineField({ name: 'testimonials', type: 'array', of: [{ type: 'reference', to: [{ type: 'testimonial' }] }], hidden: ({ parent }) => parent?.source !== 'picked' }),
  defineField({ name: 'showAggregate', title: 'Show Google rating', type: 'boolean', initialValue: true }),
])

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

export const postFeedSection = section('postFeedSection', 'Blog feed', [
  defineField({ name: 'source', type: 'string', initialValue: 'latest', options: { list: ['latest', 'category', 'picked'] } }),
  defineField({ name: 'category', type: 'reference', to: [{ type: 'category' }], hidden: ({ parent }) => parent?.source !== 'category' }),
  defineField({ name: 'posts', type: 'array', of: [{ type: 'reference', to: [{ type: 'post' }] }], hidden: ({ parent }) => parent?.source !== 'picked' }),
  defineField({ name: 'count', type: 'number', initialValue: 12 }),
  defineField({ name: 'showFilter', type: 'boolean', initialValue: false }),
  defineField({ name: 'skip', title: 'Skip the newest N posts', type: 'number', description: 'e.g. 1 when the newest post is featured above.' }),
  defineField({ name: 'pill', title: 'Badge on the featured post', type: 'string' }),
  defineField({ name: 'cardCta', title: 'Featured post button label', type: 'string' }),
  ctas,
  defineField({ name: 'emptyText', title: 'Text when a filter has no posts', type: 'string' }),
], { variants: ['grid', 'featured', 'latest'] })

export const logoStripSection = section('logoStripSection', 'Regulator logos', [])

export const sitemapSection = section('sitemapSection', 'Sitemap', [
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

/** Section types editors can add. Each one has a renderer in src/components/sections. */
export const sectionTypes = [
  heroSection, richTextSection, accordionSection, testimonialSection, ctaSection, teamSection, postFeedSection, logoStripSection, sitemapSection,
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
        { name: 'content', title: 'Content', of: ['heroSection', 'richTextSection', 'accordionSection'] },
        { name: 'people', title: 'People & proof', of: ['teamSection', 'testimonialSection', 'logoStripSection'] },
        { name: 'conversion', title: 'Conversion', of: ['ctaSection'] },
        { name: 'feeds', title: 'Feeds', of: ['postFeedSection', 'sitemapSection'] },
      ],
      views: [{ name: 'list' }],
    },
  },
})

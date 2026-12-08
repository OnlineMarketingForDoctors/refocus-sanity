import { defineArrayMember, defineField, defineType } from 'sanity'
import { BLOCK_STYLES, DECORATORS, humanizeClass, ICONS, LIST_STYLES, priceAnnotation, spanAnnotation } from './objects'

/**
 * Custom blocks used inside section bodies ("flow"). Each one is a component of the site's design
 * system: the renderer in src/components/flow maps it to the same markup the static site used.
 */

const linkAnnotation = defineArrayMember({ type: 'link', name: 'link', title: 'Link' })
const textBlock = defineArrayMember({ type: 'block', styles: BLOCK_STYLES, lists: LIST_STYLES, marks: { decorators: DECORATORS, annotations: [linkAnnotation, spanAnnotation, priceAnnotation] } })

export const textLink = defineType({
  name: 'textLink',
  title: 'Text link with arrow',
  type: 'object',
  fields: [defineField({ name: 'link', type: 'link' })],
  preview: { select: { title: 'link.label' }, prepare: ({ title }) => ({ title: `→ ${title ?? ''}` }) },
})

export const buttons = defineType({
  name: 'buttons',
  title: 'Buttons',
  type: 'object',
  fields: [
    defineField({ name: 'ctas', title: 'Buttons', type: 'array', of: [{ type: 'cta' }] }),
    defineField({ name: 'wrap', title: 'Lay out as a button row', type: 'boolean', initialValue: true }),
  ],
  preview: { select: { a: 'ctas.0.link.label' }, prepare: ({ a }) => ({ title: `Buttons: ${a ?? ''}` }) },
})

export const collage = defineType({
  name: 'collage',
  title: 'Image collage',
  type: 'object',
  fields: [defineField({ name: 'main', type: 'imageWithAlt' }), defineField({ name: 'satellite', title: 'Small overlapping image', type: 'imageWithAlt' })],
  preview: { select: { media: 'main' }, prepare: ({ media }) => ({ title: 'Image collage', media }) },
})

export const box = defineType({
  name: 'box',
  title: 'Box',
  type: 'object',
  fields: [
    defineField({
      name: 'variant', type: 'string', initialValue: 'includes',
      options: { list: [
        { title: 'Includes (soft)', value: 'includes' }, { title: 'Right for you', value: 'right' }, { title: 'Important', value: 'important' },
        { title: 'Safety notice', value: 'safety' }, { title: 'Observer', value: 'observer' }, { title: 'Promises', value: 'promises' },
        { title: 'Booking copy', value: 'howCopy' }, { title: 'Plain', value: 'plain' },
      ] },
    }),
    defineField({ name: 'title', type: 'string' }),
    defineField({ name: 'body', type: 'richText' }),
  ],
  preview: { select: { title: 'title', subtitle: 'variant' }, prepare: ({ title, subtitle }) => ({ title: title || 'Box', subtitle }) },
})

export const cards = defineType({
  name: 'cards',
  title: 'Cards',
  type: 'object',
  fields: [
    defineField({
      name: 'variant', type: 'string', initialValue: 'feature',
      options: { list: [
        { title: 'Icon features', value: 'feature' }, { title: 'Included items', value: 'included' }, { title: 'Columns with icons', value: 'columns' },
        { title: 'Numbered stages with image', value: 'stage' }, { title: 'Named tools', value: 'tool' },
      ] },
    }),
    defineField({ name: 'columns', type: 'number', initialValue: 3, options: { list: [1, 2, 3, 4, 5] } }),
    defineField({ name: 'className', title: 'Layout style', type: 'string' }),
    defineField({ name: 'items', type: 'array', of: [defineArrayMember({ type: 'object', name: 'cardItem', fields: [
      defineField({ name: 'icon', type: 'string', options: { list: ICONS } }),
      defineField({ name: 'image', type: 'imageWithAlt' }),
      defineField({ name: 'label', title: 'Name / number', type: 'string' }),
      defineField({ name: 'sub', title: 'Sub-label', type: 'string' }),
      defineField({ name: 'title', type: 'string' }),
      defineField({ name: 'body', type: 'richText' }),
    ], preview: { select: { title: 'title', label: 'label', media: 'image' }, prepare: ({ title, label, media }) => ({ title: title || label, media }) } })] }),
  ],
  preview: { select: { v: 'variant', items: 'items' }, prepare: ({ v, items }) => ({ title: `Cards (${items?.length ?? 0})`, subtitle: v }) },
})

export const contrast = defineType({
  name: 'contrast',
  title: 'Without / with',
  type: 'object',
  fields: [
    defineField({ name: 'withoutTitle', type: 'string' }),
    defineField({ name: 'withoutItems', type: 'array', of: [{ type: 'string' }] }),
    defineField({ name: 'withTitle', type: 'string' }),
    defineField({ name: 'withItems', type: 'array', of: [{ type: 'string' }] }),
    defineField({ name: 'note', type: 'text', rows: 2 }),
  ],
  preview: { select: { title: 'withoutTitle' }, prepare: ({ title }) => ({ title: `Without / with: ${title ?? ''}` }) },
})

export const steps = defineType({
  name: 'steps',
  title: 'Steps (expandable)',
  type: 'object',
  fields: [
    defineField({ name: 'items', type: 'array', of: [defineArrayMember({ type: 'object', name: 'stepItem', fields: [
      defineField({ name: 'label', title: 'Small label (e.g. "Step 1")', type: 'string' }),
      defineField({ name: 'title', type: 'string' }),
      defineField({ name: 'body', type: 'richText' }),
    ], preview: { select: { title: 'title', subtitle: 'label' } } })] }),
    defineField({ name: 'image', type: 'imageWithAlt' }),
  ],
  preview: { select: { items: 'items' }, prepare: ({ items }) => ({ title: `Steps (${items?.length ?? 0})` }) },
})

export const timeline = defineType({
  name: 'timeline',
  title: 'Timeline',
  type: 'object',
  fields: [
    defineField({ name: 'items', type: 'array', of: [defineArrayMember({ type: 'object', name: 'timelineItem', fields: [
      defineField({ name: 'title', type: 'string' }),
      defineField({ name: 'duration', type: 'string' }),
      defineField({ name: 'body', type: 'richText' }),
    ], preview: { select: { title: 'title', subtitle: 'duration' } } })] }),
  ],
  preview: { select: { items: 'items' }, prepare: ({ items }) => ({ title: `Timeline (${items?.length ?? 0})` }) },
})

export const team = defineType({
  name: 'team',
  title: 'Team members',
  type: 'object',
  fields: [defineField({ name: 'people', type: 'array', of: [{ type: 'reference', to: [{ type: 'person' }] }] })],
  preview: { select: { a: 'people.0.name', b: 'people.1.name' }, prepare: ({ a, b }) => ({ title: `Team: ${[a, b].filter(Boolean).join(', ')}` }) },
})

export const priceBox = defineType({
  name: 'priceBox',
  title: 'Price box',
  type: 'object',
  fields: [
    defineField({ name: 'title', type: 'string' }),
    defineField({ name: 'items', type: 'array', of: [{ type: 'reference', to: [{ type: 'priceItem' }] }] }),
    defineField({ name: 'note', type: 'string' }),
    defineField({ name: 'ctas', title: 'Buttons', type: 'array', of: [{ type: 'cta' }] }),
  ],
  preview: { select: { title: 'title' }, prepare: ({ title }) => ({ title: `Price box: ${title ?? ''}` }) },
})

/** One option on a price card: label, price (with offer and saving when the Price has a full price) and a button. */
export const priceOption = defineType({
  name: 'priceOption',
  title: 'Price option',
  type: 'object',
  fields: [
    defineField({ name: 'price', type: 'reference', to: [{ type: 'priceItem' }], validation: (r) => r.required() }),
    defineField({ name: 'label', type: 'string', description: "Shown above the price. Leave empty to use the Price's name." }),
    defineField({ name: 'button', type: 'link', description: 'Button under the price (its label is the button text).' }),
  ],
  preview: {
    select: { label: 'label', name: 'price.name', price: 'price.price', was: 'price.wasPrice' },
    prepare: ({ label, name, price, was }) => ({ title: `Price option: ${label || name || ''}`, subtitle: [price != null && `£${price}`, was && `full price £${was}`].filter(Boolean).join(' · ') }),
  },
})

/** Everything a section body can hold except splits and groups (they don't nest). */
const flowMembers = [
  textBlock,
  defineArrayMember({ type: 'imageWithAlt' }),
  ...['collage', 'textLink', 'buttons', 'box', 'cards', 'contrast', 'steps', 'timeline', 'team', 'priceBox', 'priceOption', 'group', 'video', 'formEmbed'].map((type) => defineArrayMember({ type })),
]

export const flowColumn = defineType({ name: 'flowColumn', title: 'Column', type: 'array', of: flowMembers })

export const split = defineType({
  name: 'split',
  title: 'Two columns',
  type: 'object',
  fields: [
    defineField({ name: 'media', title: 'First column (usually an image)', type: 'flowColumn' }),
    defineField({ name: 'copy', title: 'Second column', type: 'flowColumn' }),
    defineField({ name: 'reverse', title: 'Swap sides on desktop', type: 'boolean', initialValue: false }),
    defineField({ name: 'className', title: 'Layout style', type: 'string' }),
  ],
  preview: { prepare: () => ({ title: 'Two columns' }) },
})

/**
 * A generic element of the page design (a wrapper, card, link block, form field…). It keeps the
 * original tag, CSS class and attributes so one-off layouts render exactly as designed, while the
 * text, links and images inside stay editable. Phase 2 of the restyle replaces these with
 * dedicated components.
 */
const KIND: Record<string, string> = {
  div: 'Block', section: 'Block', article: 'Card', aside: 'Side box', a: 'Link', button: 'Button', ul: 'List', ol: 'Numbered list', li: 'List item',
  p: 'Paragraph', span: 'Text', strong: 'Bold text', h1: 'Heading', h2: 'Heading', h3: 'Heading', h4: 'Heading', img: 'Image', svg: 'Icon',
  form: 'Form', input: 'Form field', select: 'Dropdown', option: 'Option', textarea: 'Text box', label: 'Field label', figure: 'Figure',
  nav: 'Navigation', details: 'Expandable', summary: 'Expandable title', dialog: 'Pop-up', iframe: 'Embed', time: 'Date', table: 'Table',
}

export const group = defineType({
  name: 'group',
  title: 'Group',
  type: 'object',
  fields: [
    defineField({ name: 'label', title: 'Studio label', type: 'string', description: 'Only shown here in the Studio. Not shown on the website.' }),
    defineField({ name: 'icon', title: 'Icon (for an svg element)', type: 'string', options: { list: ICONS } }),
    defineField({ name: 'text', title: 'Text', type: 'text', rows: 2, description: 'Plain text content (used instead of Content for simple labels). Press Enter for a line break.' }),
    defineField({ name: 'body', title: 'Content', type: 'flowColumn' }),
    defineField({ name: 'link', title: 'Link (when the whole block is a link)', type: 'link' }),
    defineField({ name: 'tag', title: 'HTML element', type: 'string', initialValue: 'div' }),
    defineField({ name: 'className', title: 'Layout style', type: 'string' }),
    defineField({ name: 'attrs', title: 'HTML attributes', type: 'array', of: [{ type: 'htmlAttr' }] }),
  ],
  preview: {
    select: { name: 'label', tag: 'tag', cls: 'className', plain: 'text', rich: 'body.0.children.0.text', linkLabel: 'link.label', icon: 'icon' },
    prepare: ({ name, tag, cls, plain, rich, linkLabel, icon }) => {
      const kind = KIND[tag || 'div'] ?? 'Block'
      const style = humanizeClass(cls)
      const text = plain || rich || linkLabel
      return { title: name || [style, text].filter(Boolean).join(': ') || (icon ? `Icon: ${String(icon).replace('i-', '')}` : kind), subtitle: [kind, style].filter(Boolean).join(' · ') }
    },
  },
})

export const video = defineType({
  name: 'video',
  title: 'Video',
  type: 'object',
  fields: [
    defineField({ name: 'sources', type: 'array', of: [defineArrayMember({ type: 'object', name: 'videoSource', fields: [
      defineField({ name: 'file', type: 'file', options: { accept: 'video/mp4,video/webm' } }),
      defineField({ name: 'media', title: 'Media query (e.g. (max-width: 760px))', type: 'string' }),
    ] })] }),
    defineField({ name: 'poster', type: 'image' }),
    defineField({ name: 'className', title: 'Layout style', type: 'string' }),
    defineField({ name: 'attrs', title: 'HTML attributes', type: 'array', of: [{ type: 'htmlAttr' }] }),
  ],
  preview: { select: { media: 'poster' }, prepare: ({ media }) => ({ title: 'Video', media }) },
})

/** A form or booking calendar from the CRM (LeadConnector), embedded with its iframe. Its height follows its content. */
export const formEmbed = defineType({
  name: 'formEmbed',
  title: 'Form or booking embed',
  type: 'object',
  fields: [
    defineField({ name: 'title', title: 'Form name', type: 'string', description: 'Read by screen readers.', validation: (r) => r.required() }),
    defineField({
      name: 'src',
      title: 'Form URL',
      type: 'url',
      description: 'The iframe src from the embed code, e.g. https://api.leadconnectorhq.com/widget/form/<id> or /widget/booking/<id>',
      validation: (r) => r.required().uri({ scheme: ['https'] }),
    }),
    defineField({ name: 'height', title: 'Starting height (px)', type: 'number', description: 'Used until the form reports its real height (for a form, the data-height from the embed code; 730 if empty).' }),
    defineField({ name: 'embedId', title: 'Embed id', type: 'string', description: 'The iframe id from the embed code. Optional.' }),
  ],
  preview: { select: { title: 'title', subtitle: 'src' }, prepare: ({ title, subtitle }) => ({ title: `Form: ${title ?? ''}`, subtitle }) },
})

/** Section body: text plus design-system blocks, including two-column splits. */
export const flow = defineType({ name: 'flow', title: 'Section body', type: 'array', of: [...flowMembers, defineArrayMember({ type: 'split' })] })

export const blockTypes = [textLink, buttons, collage, box, cards, contrast, steps, timeline, team, priceBox, priceOption, flowColumn, split, group, video, formEmbed, flow]

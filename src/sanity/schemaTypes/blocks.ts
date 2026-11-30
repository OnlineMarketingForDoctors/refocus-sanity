import { defineArrayMember, defineField, defineType } from 'sanity'
import { BLOCK_STYLES, DECORATORS, ICONS, LIST_STYLES } from './objects'

/**
 * Custom blocks used inside section bodies ("flow"). Each one is a component of the site's design
 * system: the renderer in src/components/flow maps it to the same markup the static site used.
 */

const linkAnnotation = defineArrayMember({ type: 'link', name: 'link', title: 'Link' })
const textBlock = defineArrayMember({ type: 'block', styles: BLOCK_STYLES, lists: LIST_STYLES, marks: { decorators: DECORATORS, annotations: [linkAnnotation] } })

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

/** Everything a section body can hold except splits and groups (they don't nest). */
const flowMembers = [
  textBlock,
  defineArrayMember({ type: 'imageWithAlt' }),
  ...['collage', 'textLink', 'buttons', 'box', 'cards', 'contrast', 'steps', 'timeline', 'team', 'priceBox'].map((type) => defineArrayMember({ type })),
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

export const group = defineType({
  name: 'group',
  title: 'Group (column)',
  type: 'object',
  description: 'Wraps content in one column of a grid set by the section layout style.',
  fields: [defineField({ name: 'className', title: 'Layout style', type: 'string' }), defineField({ name: 'body', type: 'flowColumn' })],
  preview: { prepare: () => ({ title: 'Group' }) },
})

/** Section body: text plus design-system blocks, including two-column splits. */
export const flow = defineType({ name: 'flow', title: 'Section body', type: 'array', of: [...flowMembers, defineArrayMember({ type: 'split' }), defineArrayMember({ type: 'group' })] })

export const blockTypes = [textLink, buttons, collage, box, cards, contrast, steps, timeline, team, priceBox, flowColumn, split, group, flow]

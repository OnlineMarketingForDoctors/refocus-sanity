import { defineArrayMember, defineField, defineType } from 'sanity'

/** Icon names available in the site's SVG sprite. */
export const ICONS = [
  'i-book', 'i-brain', 'i-calendar', 'i-cart', 'i-check', 'i-clock', 'i-close', 'i-compass', 'i-doc', 'i-down', 'i-drop', 'i-flask', 'i-gift', 'i-google', 'i-heart', 'i-home', 'i-infinity', 'i-layers', 'i-leaf', 'i-left', 'i-lifespan', 'i-mail', 'i-menu', 'i-path', 'i-peak', 'i-people', 'i-person', 'i-phone', 'i-pill', 'i-pin', 'i-puzzle', 'i-right', 'i-shield', 'i-spark', 'i-star', 'i-sun', 'i-up', 'i-venus', 'i-wave', 'i-whatsapp',
].map((v) => ({ title: v.replace('i-', ''), value: v }))

export const ROUTABLE = [{ type: 'page' }, { type: 'hub' }, { type: 'service' }, { type: 'post' }, { type: 'category' }]

export const link = defineType({
  name: 'link',
  title: 'Link',
  type: 'object',
  fields: [
    defineField({ name: 'label', type: 'string' }),
    defineField({
      name: 'kind', title: 'Link type', type: 'string', initialValue: 'internal',
      options: { list: ['internal', 'external', 'tel', 'mailto', 'anchor'], layout: 'radio', direction: 'horizontal' },
    }),
    // Weak, so a link can point at an unpublished page; it renders as plain text until that page is published.
    defineField({ name: 'internal', type: 'reference', weak: true, to: ROUTABLE, hidden: ({ parent }) => parent?.kind !== 'internal' }),
    defineField({ name: 'query', title: 'Query string (optional)', type: 'string', description: 'e.g. topic=ADHD, without ?', hidden: ({ parent }) => parent?.kind !== 'internal' }),
    defineField({ name: 'anchor', title: 'Jump to section (optional)', type: 'string', description: 'Anchor ID on the linked page, without #', hidden: ({ parent }) => parent?.kind !== 'internal' }),
    defineField({ name: 'href', title: 'URL / number / email / #anchor', type: 'string', hidden: ({ parent }) => parent?.kind === 'internal' }),
    defineField({ name: 'openInNewTab', type: 'boolean', initialValue: false }),
  ],
  preview: { select: { title: 'label', subtitle: 'href', ref: 'internal.slug.current' }, prepare: ({ title, subtitle, ref }) => ({ title, subtitle: ref ? `/${ref}/` : subtitle }) },
})

export const cta = defineType({
  name: 'cta',
  title: 'Button',
  type: 'object',
  fields: [
    defineField({ name: 'link', type: 'link' }),
    defineField({ name: 'style', type: 'string', initialValue: 'primary', options: { list: ['primary', 'ghost', 'text'], layout: 'radio', direction: 'horizontal' } }),
    defineField({ name: 'size', type: 'string', initialValue: 'default', options: { list: ['default', 'large'], layout: 'radio', direction: 'horizontal' } }),
  ],
  preview: { select: { title: 'link.label', subtitle: 'style' } },
})

export const imageWithAlt = defineType({
  name: 'imageWithAlt',
  title: 'Image',
  type: 'image',
  options: { hotspot: true },
  fields: [
    defineField({
      name: 'alt', title: 'Alternative text', type: 'string',
      description: 'Describe the image for screen readers. Leave empty only for purely decorative images.',
      // A reminder, not a blocker: decorative images (waves, backgrounds behind text) rightly have none.
      validation: (r) => r.custom((alt, ctx) => {
        const parent = ctx.parent as { asset?: unknown; className?: string } | undefined
        const decorative = /(^|\s)(deco|[\w-]+-bg)(\s|$)/.test(parent?.className ?? '')
        return alt || !parent?.asset || decorative ? true : 'Add alternative text, unless the image is purely decorative.'
      }).warning(),
    }),
    defineField({ name: 'caption', type: 'string' }),
    defineField({ name: 'className', title: 'Layout style', type: 'string', hidden: true }),
    defineField({ name: 'attrs', title: 'HTML attributes', type: 'array', of: [{ type: 'htmlAttr' }], hidden: true }),
  ],
})

/** An HTML attribute kept from the original markup (data-*, aria-*, id, style…). */
export const htmlAttr = defineType({
  name: 'htmlAttr',
  title: 'Attribute',
  type: 'object',
  fields: [defineField({ name: 'name', type: 'string' }), defineField({ name: 'value', type: 'string' })],
  preview: { select: { title: 'name', subtitle: 'value' } },
})

export const seo = defineType({
  name: 'seo',
  title: 'SEO',
  type: 'object',
  options: { collapsible: true, collapsed: true },
  fields: [
    defineField({ name: 'title', type: 'string', validation: (r) => r.max(70).warning('Keep under 60–70 characters') }),
    defineField({ name: 'description', type: 'text', rows: 3, validation: (r) => r.max(170).warning('Keep under 160 characters') }),
    defineField({ name: 'ogImage', title: 'Social share image', type: 'image' }),
    defineField({ name: 'noIndex', title: 'Hide this page from search engines', type: 'boolean', initialValue: false, description: 'Keeps this page out of Google and other search engines, also after the site launches (use it for thank-you pages). It also leaves the page out of the sitemaps and llms.txt. Until launch the whole site is hidden from search engines anyway.' }),
    defineField({ name: 'canonical', type: 'url' }),
  ],
})

export const navItem = defineType({
  name: 'navItem',
  title: 'Menu item',
  type: 'object',
  fields: [
    defineField({
      name: 'link', type: 'link', validation: (r) => r.required(),
      description: 'For an item with a dropdown, leave the page empty to make the label open the dropdown only.',
    }),
    defineField({
      name: 'groups', title: 'Dropdown groups', type: 'array',
      of: [defineArrayMember({
        type: 'object', name: 'navGroup',
        fields: [
          defineField({ name: 'heading', type: 'string' }),
          defineField({ name: 'links', type: 'array', of: [defineArrayMember({ type: 'link' })] }),
        ],
        preview: { select: { title: 'heading', links: 'links' }, prepare: ({ title, links }) => ({ title: title || 'Group', subtitle: `${links?.length || 0} links` }) },
      })],
    }),
    defineField({ name: 'overviewLink', title: 'Dropdown footer link', type: 'link' }),
  ],
  preview: { select: { title: 'link.label', groups: 'groups' }, prepare: ({ title, groups }) => ({ title, subtitle: groups?.length ? 'Dropdown' : 'Link' }) },
})

const linkAnnotation = defineArrayMember({ type: 'link', name: 'link', title: 'Link' })
/** Inline span with a CSS class, for styled words inside a line of text. */
/**
 * Links an amount in running text to a Price document: on the site the marked text is replaced by that
 * price (or its full price, or the saving), so the amount only has to be changed in Prices.
 */
export const priceAnnotation = defineArrayMember({
  type: 'object', name: 'priceLink', title: 'Price from Prices',
  fields: [
    defineField({ name: 'price', type: 'reference', to: [{ type: 'priceItem' }], validation: (r) => r.required() }),
    defineField({ name: 'show', type: 'string', initialValue: 'price', options: { list: [
      { title: 'Price (offer price during an offer)', value: 'price' }, { title: 'Full price', value: 'wasPrice' }, { title: 'Saving (full price minus price)', value: 'saving' },
    ], layout: 'radio' } }),
  ],
  description: 'The marked text is replaced on the site by the amount from the chosen Price, e.g. £750.',
})

export const spanAnnotation = defineArrayMember({
  type: 'object', name: 'span', title: 'Styled text',
  fields: [defineField({ name: 'className', title: 'Style', type: 'string' })],
})
export const DECORATORS = [
  { title: 'Strong', value: 'strong' }, { title: 'Emphasis', value: 'em' }, { title: 'Small', value: 'small' }, { title: 'Strike-through (old price)', value: 's' },
  { title: 'Underline', value: 'u' }, { title: 'Superscript', value: 'sup' }, { title: 'Subscript', value: 'sub' }, { title: 'Code', value: 'code' }, { title: 'Highlight', value: 'mark' },
]

/** Paragraph styles and list styles shared by every section body. Each maps to a class in the site CSS. */
export const BLOCK_STYLES = [
  { title: 'Normal', value: 'normal' }, { title: 'Lead paragraph', value: 'lead' }, { title: 'H3', value: 'h3' }, { title: 'H4', value: 'h4' },
  { title: 'Note', value: 'note' }, { title: 'Small print', value: 'small' }, { title: 'Statement (large)', value: 'statement' },
  { title: 'Pull quote', value: 'pull' }, { title: 'Highlighted paragraph', value: 'extra' }, { title: 'Sub-heading (H3, spaced)', value: 'subhead' },
  { title: 'Kicker', value: 'kicker' }, { title: 'H2', value: 'h2' }, { title: 'Inline text (no paragraph)', value: 'inline' },
]
export const LIST_STYLES = [
  { title: 'Bullet', value: 'bullet' }, { title: 'Numbered', value: 'number' }, { title: 'Ticks', value: 'check' },
  { title: 'Ticks (solid)', value: 'tick' }, { title: 'Crosses', value: 'cross' }, { title: 'Chips', value: 'chips' },
  { title: 'Chips (large)', value: 'chipsLg' }, { title: 'Card list', value: 'cards' }, { title: 'Condition list', value: 'cond' },
  { title: 'Term list', value: 'terms' },
]

/** Portable Text for card, box and step bodies. */
export const richText = defineType({
  name: 'richText',
  title: 'Rich text',
  type: 'array',
  of: [
    defineArrayMember({ type: 'block', styles: BLOCK_STYLES, lists: LIST_STYLES, marks: { decorators: DECORATORS, annotations: [linkAnnotation, spanAnnotation, priceAnnotation] } }),
    defineArrayMember({ type: 'imageWithAlt' }),
    defineArrayMember({ type: 'textLink' }),
    defineArrayMember({ type: 'buttons' }),
  ],
})

/** Portable Text for blog posts: adds H2 (drives the table of contents) and article blocks. */
export const postBody = defineType({
  name: 'postBody',
  title: 'Article body',
  type: 'array',
  of: [
    defineArrayMember({
      type: 'block',
      styles: [{ title: 'Normal', value: 'normal' }, { title: 'Lead paragraph', value: 'lead' }, { title: 'H2', value: 'h2' }, { title: 'H3', value: 'h3' }, { title: 'H4', value: 'h4' }, { title: 'Quote', value: 'blockquote' }],
      lists: [{ title: 'Bullet', value: 'bullet' }, { title: 'Ticks', value: 'check' }, { title: 'Numbered', value: 'number' }],
      marks: { annotations: [linkAnnotation] },
    }),
    defineArrayMember({ type: 'imageWithAlt', title: 'Figure' }),
    defineArrayMember({
      type: 'object', name: 'articleTable', title: 'Table',
      fields: [
        defineField({ name: 'caption', type: 'string' }),
        defineField({ name: 'headerRow', title: 'First row is a header', type: 'boolean', initialValue: true }),
        defineField({ name: 'rows', type: 'array', of: [defineArrayMember({
          type: 'object', name: 'tableRow2', title: 'Row',
          fields: [defineField({ name: 'cells', type: 'array', of: [defineArrayMember({
            type: 'object', name: 'tableCell', title: 'Cell',
            fields: [defineField({ name: 'body', type: 'array', of: [defineArrayMember({ type: 'block', styles: [{ title: 'Normal', value: 'normal' }], lists: [{ title: 'Bullet', value: 'bullet' }, { title: 'Numbered', value: 'number' }], marks: { annotations: [linkAnnotation] } })] })],
            preview: { select: { t: 'body.0.children.0.text' }, prepare: ({ t }) => ({ title: t || 'Cell' }) },
          })] })],
          preview: { select: { a: 'cells.0.body.0.children.0.text', b: 'cells.1.body.0.children.0.text' }, prepare: ({ a, b }) => ({ title: [a, b].filter(Boolean).join(' | ') || 'Row' }) },
        })] }),
      ],
      preview: { select: { rows: 'rows', a: 'rows.0.cells.0.body.0.children.0.text' }, prepare: ({ rows, a }) => ({ title: `Table: ${a ?? ''}`, subtitle: `${rows?.length ?? 0} rows` }) },
    }),
    defineArrayMember({
      type: 'object', name: 'callout', title: 'Callout',
      fields: [
        defineField({ name: 'tone', type: 'string', initialValue: 'info', options: { list: ['info', 'warning'] } }),
        defineField({ name: 'label', type: 'string' }),
        defineField({ name: 'body', type: 'richText' }),
      ],
      preview: { select: { title: 'label' }, prepare: ({ title }) => ({ title: `Callout: ${title || ''}` }) },
    }),
    defineArrayMember({
      type: 'object', name: 'keyTakeaways', title: 'Key takeaways',
      fields: [defineField({ name: 'label', type: 'string', initialValue: 'In short' }), defineField({ name: 'items', type: 'array', of: [{ type: 'text', rows: 2 }] })],
      preview: { prepare: () => ({ title: 'Key takeaways' }) },
    }),
    defineArrayMember({
      type: 'object', name: 'inlineCards', title: 'Cards',
      fields: [
        defineField({ name: 'columns', type: 'number', initialValue: 2, options: { list: [2, 3] } }),
        defineField({ name: 'cards', type: 'array', of: [defineArrayMember({ type: 'object', name: 'inlineCard', fields: [
          defineField({ name: 'icon', type: 'string', options: { list: ICONS } }),
          defineField({ name: 'title', type: 'string' }),
          defineField({ name: 'body', type: 'richText' }),
        ] })] }),
      ],
      preview: { select: { cards: 'cards' }, prepare: ({ cards }) => ({ title: `Cards (${cards?.length || 0})` }) },
    }),
    defineArrayMember({
      type: 'object', name: 'ctaBox', title: 'Call-to-action box',
      fields: [
        defineField({ name: 'eyebrow', type: 'string' }), defineField({ name: 'title', type: 'string' }),
        defineField({ name: 'body', type: 'text', rows: 3 }), defineField({ name: 'ctas', type: 'array', of: [{ type: 'cta' }] }),
      ],
      preview: { select: { title: 'title' }, prepare: ({ title }) => ({ title: `CTA: ${title || ''}` }) },
    }),
    defineArrayMember({
      type: 'object', name: 'pullQuote', title: 'Pull quote',
      fields: [defineField({ name: 'text', type: 'text', rows: 3 })],
      preview: { select: { title: 'text' } },
    }),
  ],
})

/** Fields shared by every page-builder section. */
const CLASS_WORDS: Record<string, string> = {
  svc: 'service', ben: 'benefits', q: 'question', cd: 'countdown', ico: 'icon', img: 'image', k: 'label', cta: 'call to action', prod: 'product',
  res: 'resources', dur: 'duration', inc: 'included', cols3: 'three columns', cols: 'columns', lb: 'lightbox', t: 'title', p: 'price', pc: 'price card',
  nav: 'navigation', btn: 'button', ln: 'learning',
}
const CLASS_PHRASES: Record<string, string> = { 'sr only': 'hidden heading (screen readers)', 'split head': 'heading row', pm: 'plus/minus icon', help: 'help box' }

/** "ab-team-grid" → "Team grid": a readable name for a CSS layout class (Studio previews only). */
export function humanizeClass(cls?: string) {
  const first = String(cls ?? '').split(' ').find((c) => c && !['section', 'dx', 'wrap', 'on-dark', 'is-reverse'].includes(c)) ?? ''
  const raw = first.replace(/^(ab|dx|nc|pr|ct|ah|ln|bl|fc|ar|pg)-/, '').replace(/-/g, ' ').trim()
  const joined = raw.split(' ').map((w) => CLASS_WORDS[w] ?? w).join(' ')
  const words = CLASS_PHRASES[joined] ?? joined
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : ''
}

/**
 * Sections imported as one-off layouts (a section style set in `baseClass`) keep their heading and
 * text inside the Body, so the standard heading fields would do nothing useful there: hide them.
 */
const oneOff = ({ parent }: { parent?: { baseClass?: string; noWrap?: boolean } }) => Boolean(parent?.baseClass || parent?.noWrap)

export const sectionBaseFields = [
  defineField({ name: 'label', title: 'Studio label', type: 'string', group: 'content', description: 'Only shown here in the Studio, to tell sections apart. Not shown on the website.' }),
  defineField({ hidden: oneOff, name: 'eyebrow', title: 'Eyebrow (kicker)', type: 'string', group: 'content' }),
  defineField({ hidden: oneOff, name: 'heading', type: 'string', group: 'content' }),
  defineField({ hidden: oneOff, name: 'headingLevel', type: 'string', initialValue: 'h2', options: { list: ['h2', 'h3'], layout: 'radio', direction: 'horizontal' }, group: 'design' }),
  defineField({ hidden: oneOff, name: 'lede', type: 'text', rows: 3, group: 'content' }),
  defineField({ name: 'anchorId', title: 'Anchor ID', type: 'string', description: 'For in-page links, e.g. "start" makes /page/#start jump here.', group: 'design' }),
  defineField({ hidden: oneOff, name: 'theme', type: 'string', initialValue: 'light', options: { list: ['light', 'wash', 'navy', 'blush'] }, group: 'design' }),
  defineField({ hidden: oneOff, name: 'decoration', type: 'string', initialValue: 'none', options: { list: ['none', 'waves-left', 'waves-right', 'waves-corner'] }, group: 'design' }),
  defineField({ hidden: oneOff, name: 'align', type: 'string', initialValue: 'left', options: { list: ['left', 'center'], layout: 'radio', direction: 'horizontal' }, group: 'design' }),
  defineField({ name: 'decorationTop', title: 'Decoration offset from top', type: 'string', initialValue: '60px', group: 'design', hidden: ({ parent }) => !parent?.decoration || parent.decoration === 'none' }),
  defineField({ hidden: oneOff, name: 'layoutClass', title: 'Layout style', type: 'string', group: 'design', description: 'CSS hook that picks the section layout (e.g. "dx-signs"). Change only if you know the effect.' }),
  defineField({ name: 'showFrom', title: 'Show from', type: 'datetime', group: 'schedule', description: 'Optional. The section stays off the page until this date and time (UK time). The page updates itself within about a minute.' }),
  defineField({
    name: 'showUntil', title: 'Show until', type: 'datetime', group: 'schedule',
    description: 'Optional. The section disappears from the page at this date and time (UK time), e.g. a holiday banner. It stays in the Studio, so it can be reused.',
    validation: (r) => r.custom((until, ctx) => {
      const from = (ctx.parent as { showFrom?: string } | undefined)?.showFrom
      return !until || !from || until > from ? true : '"Show until" must be after "Show from".'
    }),
  }),
]
export const sectionGroups = [{ name: 'content', title: 'Content', default: true }, { name: 'design', title: 'Design' }, { name: 'schedule', title: 'Schedule' }]

export const objectTypes = [htmlAttr, link, cta, imageWithAlt, seo, navItem, richText, postBody]

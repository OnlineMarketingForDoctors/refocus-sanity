import { PortableText, type PortableTextComponents } from 'next-sanity'
import { CmsLink, Ctas, Icon } from './CmsLink'
import { SanityImage } from './SanityImage'
import type { RichText as RT } from '@/sanity/types'
import { toProps } from '@/lib/attrs'

/** Plain text of a block, used for heading ids and the table of contents. */
export function blockText(value: unknown) {
  const children = (value as { children?: { text?: string }[] }).children ?? []
  return children.map((c) => c.text ?? '').join('')
}

export function slugify(value: unknown) {
  return blockText(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

/** Paragraph and list styles → the site's CSS classes. */
export const baseComponents: PortableTextComponents = {
  block: {
    normal: ({ children }) => <p>{children}</p>,
    inline: ({ children }) => <>{children}</>,
    lead: ({ children }) => <p className="lede">{children}</p>,
    note: ({ children }) => <p className="dx-note">{children}</p>,
    small: ({ children }) => <p className="pg-small">{children}</p>,
    statement: ({ children }) => <p className="dx-statement">{children}</p>,
    pull: ({ children }) => <p className="ab-pull">{children}</p>,
    extra: ({ children }) => <p className="dx-how-extra">{children}</p>,
    kicker: ({ children }) => <p className="kicker">{children}</p>,
    subhead: ({ children }) => <h3 className="dx-sub">{children}</h3>,
    h2: ({ children, value }) => <h2 id={slugify(value)}>{children}</h2>,
    h3: ({ children }) => <h3>{children}</h3>,
    h4: ({ children }) => <h4>{children}</h4>,
    blockquote: ({ children }) => <blockquote>{children}</blockquote>,
  },
  list: {
    bullet: ({ children }) => <ul>{children}</ul>,
    number: ({ children }) => <ol>{children}</ol>,
    check: ({ children }) => <ul className="check-list">{children}</ul>,
    tick: ({ children }) => <ul className="dx-tick-list">{children}</ul>,
    cross: ({ children }) => <ul className="dx-x-list">{children}</ul>,
    chips: ({ children }) => <ul className="dx-chips">{children}</ul>,
    chipsLg: ({ children }) => <ul className="dx-chips dx-chips-lg">{children}</ul>,
    cards: ({ children }) => <ul className="dx-cards-list">{children}</ul>,
    cond: ({ children }) => <ul className="dx-cond">{children}</ul>,
    terms: ({ children }) => <ul className="dx-q">{children}</ul>,
  },
  listItem: ({ children }) => <li>{children}</li>,
  marks: {
    link: ({ children, value }) => <CmsLink link={value}>{children}</CmsLink>,
    small: ({ children }) => <small>{children}</small>,
    s: ({ children }) => <s>{children}</s>,
    u: ({ children }) => <u>{children}</u>,
    sup: ({ children }) => <sup>{children}</sup>,
    sub: ({ children }) => <sub>{children}</sub>,
    code: ({ children }) => <code>{children}</code>,
    mark: ({ children }) => <mark>{children}</mark>,
    span: ({ children, value }) => <span className={value?.className || undefined}>{children}</span>,
    // The text was already replaced with the current amount in resolveTree.
    priceLink: ({ children }) => <>{children}</>,
  },
  types: {
    imageWithAlt: ({ value }) => (
      <SanityImage
        image={value}
        width={1600}
        // Images migrated before class names were kept default to the content-column style.
        className={value.className ?? 'dx-single reveal-img'}
        // Full-bleed backgrounds and hero images span the viewport; others sit in the content column.
        sizes={/hero-img|-bg\b|eight-(base|lens)/.test(value.className ?? '') ? '100vw' : '(min-width: 900px) 760px, 100vw'}
        extra={toProps(value.attrs)}
      />
    ),
    textLink: ({ value }) => (
      <CmsLink link={value.link} className="text-link">
        {value.link?.label} <Icon id="i-right" />
      </CmsLink>
    ),
    buttons: ({ value }) => <Ctas ctas={value.ctas} wrap={value.wrap !== false} />,
  },
}

export function RichText({ value, components }: { value?: RT | null; components?: PortableTextComponents }) {
  if (!value?.length) return null
  return <PortableText value={value} components={components ?? baseComponents} />
}

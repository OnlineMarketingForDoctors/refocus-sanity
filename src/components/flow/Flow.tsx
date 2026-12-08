import type { PortableTextComponents } from 'next-sanity'
import { Fragment } from 'react'
import { CmsLink, CtaLink, Icon } from '../CmsLink'
import { baseComponents, RichText } from '../RichText'
import { SanityImage } from '../SanityImage'
import { Steps } from '../client/Steps'
import { FormEmbed } from '../client/FormEmbed'
import { Breadcrumbs } from '../Breadcrumbs'
import type { RichText as RT, SanityImage as Img } from '@/sanity/types'
import { toProps, VOID_TAGS } from '@/lib/attrs'
import { EXTERNAL_LINK, isExternalHref } from '@/lib/links'
import { fileUrl, urlFor } from '@/sanity/lib/image'
import { linkHref } from '../CmsLink'

/* eslint-disable @typescript-eslint/no-explicit-any */

const BOX: Record<string, { tag: 'div' | 'aside'; cls: string }> = {
  includes: { tag: 'div', cls: 'dx-includes' },
  right: { tag: 'div', cls: 'dx-right' },
  important: { tag: 'div', cls: 'dx-important' },
  safety: { tag: 'aside', cls: 'dx-safety' },
  observer: { tag: 'div', cls: 'dx-observer' },
  promises: { tag: 'div', cls: 'dx-promises' },
  howCopy: { tag: 'div', cls: 'dx-how-copy' },
  plain: { tag: 'div', cls: '' },
}

function Box({ value }: { value: any }) {
  const { tag: Tag, cls } = BOX[value.variant] ?? BOX.plain
  return (
    <Tag className={cls || undefined}>
      {value.title && <h3>{value.title}</h3>}
      <RichText value={value.body} components={columnComponents} />
    </Tag>
  )
}

function Cards({ value }: { value: any }) {
  const items: any[] = value.items ?? []
  const x = value.className ? ` ${value.className}` : ''
  switch (value.variant) {
    case 'included':
      return (
        <div className={`dx-inc-grid${x}`}>
          {items.map((c) => (
            <article className="dx-inc" key={c._key}>
              {c.icon && <span className="ico"><Icon id={c.icon} /></span>}
              <h3>{c.title}</h3>
              <RichText value={c.body} components={columnComponents} />
            </article>
          ))}
        </div>
      )
    case 'columns':
      return (
        <div className={`dx-cols3${x}`}>
          {items.map((c) => (
            <div className="dx-col" key={c._key}>
              {c.icon && <span className="ico"><Icon id={c.icon} /></span>}
              <h3>{c.title}</h3>
              <RichText value={c.body} components={columnComponents} />
            </div>
          ))}
        </div>
      )
    case 'stage':
      return (
        <div className={`nc-two${x}`}>
          {items.map((c) => (
            <article className="nc-stage" key={c._key}>
              {c.label && <span className="nc-stage-k">{c.label}</span>}
              <SanityImage image={c.image} width={900} sizes="(min-width: 900px) 520px, 100vw" />
              <div>
                <h3>{c.title}</h3>
                <RichText value={c.body} components={columnComponents} />
              </div>
            </article>
          ))}
        </div>
      )
    case 'tool':
      return (
        <div className={`dx-tools${x}`}>
          {items.map((c) => (
            <article className="dx-tool" key={c._key}>
              <div className="dx-tool-head">
                <span className="dx-tool-name">{c.label}</span>
                <span className="dx-tool-sub">{c.sub}</span>
              </div>
              <RichText value={c.body} components={columnComponents} />
            </article>
          ))}
        </div>
      )
    default:
      return (
        <ul className={`dx-feat dx-feat-${value.columns ?? 3}${x}`}>
          {items.map((c) => (
            <li key={c._key}>
              <span className="ico"><Icon id={c.icon} /></span>
              <div>
                <h3>{c.title}</h3>
                <RichText value={c.body} components={columnComponents} />
              </div>
            </li>
          ))}
        </ul>
      )
  }
}

function Contrast({ value }: { value: any }) {
  return (
    <>
      <div className="dx-contrast">
        <div className="dx-without">
          <h3>{value.withoutTitle}</h3>
          <ul className="dx-x-list">{(value.withoutItems ?? []).map((t: string, i: number) => <li key={i}>{t}</li>)}</ul>
        </div>
        <div className="dx-with">
          <h3>{value.withTitle}</h3>
          <ul className="dx-tick-list">{(value.withItems ?? []).map((t: string, i: number) => <li key={i}>{t}</li>)}</ul>
        </div>
      </div>
      {value.note && <p className="dx-contrast-note">{value.note}</p>}
    </>
  )
}

function StepsBlock({ value }: { value: any }) {
  const img: Img | undefined = value.image
  return (
    <div className={`dx-steps-wrap${img?.asset ? ' has-media' : ''}`}>
      {img?.asset && (
        <div className="dx-steps-media">
          <SanityImage image={img} width={1000} className="reveal-img" sizes="(min-width: 900px) 480px, 100vw" />
        </div>
      )}
      <Steps items={(value.items ?? []).map((s: any) => ({ key: s._key, label: s.label, title: s.title, panel: <RichText value={s.body} components={columnComponents} /> }))} />
    </div>
  )
}

function Timeline({ value }: { value: any }) {
  return (
    <ol className="dx-timeline">
      {(value.items ?? []).map((t: any, i: number) => (
        <li key={t._key}>
          <span className="n">{String(i + 1).padStart(2, '0')}</span>
          <div>
            <h3>{t.title}</h3>
            {t.duration && (
              <p className="dx-dur">
                <Icon id="i-clock" />
                Duration: {t.duration}
              </p>
            )}
            <RichText value={t.body} components={columnComponents} />
          </div>
        </li>
      ))}
    </ol>
  )
}

export function TeamList({ people }: { people: any[] }) {
  const cols = people.length === 4 ? 2 : Math.min(people.length, 3)
  return (
    <ul className={`dx-team dx-team-${cols}`}>
      {people.map((p) => (
        <li className="dx-person" key={p._id}>
          <SanityImage image={p.photo} width={480} height={600} alt={p.photo?.alt || p.name} sizes="240px" />
          <div>
            <h3>{p.name}</h3>
            {p.role && <p className="role">{p.role}</p>}
            {p.credentials && <p className="creds">{p.credentials}</p>}
            <a className="text-link" href="/about-us/#team">
              Read full profile<span className="sr-only"> of {p.name}</span> <Icon id="i-right" />
            </a>
          </div>
        </li>
      ))}
    </ul>
  )
}

export const money = (n?: number | null) => (n == null ? '' : `£${n.toLocaleString('en-GB')}`)

function PriceBox({ value }: { value: any }) {
  return (
    <aside className="dx-price" aria-label={value.title}>
      <p className="dx-price-k">
        <Icon id="i-gift" />
        {value.title}
      </p>
      <ul>
        {(value.items ?? []).map((p: any) => (
          <li key={p._id}>
            <span>{p.name}</span>
            <span className="dx-p">
              <strong>{p.priceText || money(p.price)}</strong>
              {p.wasPrice ? (
                <>
                  {' '}
                  <s>{money(p.wasPrice)}</s>
                </>
              ) : null}
            </span>
          </li>
        ))}
      </ul>
      {value.note && <p className="pg-small">{value.note}</p>}
      {!!value.ctas?.length && (
        <div className="btn-row">
          {value.ctas.map((c: any, i: number) => (
            <CtaLink key={c._key ?? i} c={c} />
          ))}
        </div>
      )}
    </aside>
  )
}

/** A price card option: during an offer (the Price has a full price) it shows the saving, offer price and struck-through full price. */
function PriceOption({ value }: { value: any }) {
  const p = value.price
  if (!p) return null
  const offer = p.wasPrice != null && p.price != null && p.wasPrice > p.price
  return (
    <div className="pc-opt">
      <div className="pc-label">
        {value.label || p.name}
        {offer && <span className="pc-save">Save {money(p.wasPrice - p.price)}</span>}
      </div>
      <div className="pc-price">
        {offer ? (
          <>
            <span className="pc-k">Offer price</span>
            <strong>{money(p.price)}</strong>
            <span className="pc-full">
              <span className="pc-k">Full price</span> <s>{money(p.wasPrice)}</s>
            </span>
          </>
        ) : (
          <strong>{p.priceText || money(p.price)}</strong>
        )}
      </div>
      {value.button?.label && (
        <CmsLink link={value.button} className="btn btn-primary pc-btn">
          {value.button.label}
        </CmsLink>
      )}
    </div>
  )
}

function Collage({ value }: { value: any }) {
  return (
    <div className="dx-collage">
      <SanityImage image={value.main} width={1100} className="main reveal-img" sizes="(min-width: 900px) 560px, 100vw" />
      {value.satellite?.asset && <SanityImage image={value.satellite} width={600} className="satellite" sizes="260px" />}
    </div>
  )
}

/** A generic design element: original tag, class and attributes, editable content inside. */
function Group({ value }: { value: any }) {
  const Tag = (value.tag || 'div') as any
  const props: Record<string, unknown> = { className: value.className || undefined, ...toProps(value.attrs) }
  if (value.link) {
    const href = linkHref(value.link)
    if (href) props.href = href
    if (value.link.openInNewTab) {
      props.target ??= '_blank'
      props.rel ??= 'noopener'
    }
  }
  // Embedded iframes (maps, videos) load as they near the viewport unless set otherwise.
  if (Tag === 'iframe') props.loading ??= 'lazy'
  // Links to other websites (from the link field or a raw href attribute) open in a new tab with nofollow.
  if (typeof props.href === 'string' && isExternalHref(props.href)) Object.assign(props, EXTERNAL_LINK)
  if (value.icon)
    return (
      <Tag {...props}>
        <use href={`#${value.icon}`} />
      </Tag>
    )
  if (VOID_TAGS.has(Tag)) return <Tag {...props} />
  if (value.text != null && !value.body?.length) {
    if (Tag === 'textarea') return <textarea {...props} defaultValue={value.text} />
    // A line break typed in the Studio's Text field shows as a line break on the page.
    const lines = String(value.text).split('\n')
    return <Tag {...props}>{lines.map((l, i) => (i ? [<br key={i} />, l] : l))}</Tag>
  }
  if (!value.body?.length) return <Tag {...props} />
  if (Tag === 'select' || Tag === 'textarea' || Tag === 'option') {
    // Form controls take plain text content.
    const text = (value.body as any[]).map((b) => (b.children ?? []).map((c: any) => c.text ?? '').join('')).join('')
    if (Tag === 'textarea') return <textarea {...props} defaultValue={text} />
    if (Tag === 'option') return <option {...props}>{text}</option>
  }
  return (
    <Tag {...props}>
      <RichText value={value.body} components={columnComponents} />
    </Tag>
  )
}

function Video({ value }: { value: any }) {
  return (
    <video className={value.className || undefined} poster={value.poster?.asset ? urlFor(value.poster).width(1920).format('webp').quality(75).url() : undefined} {...toProps(value.attrs)}>
      {(value.sources ?? []).map((s: any) => (
        <source key={s._key} src={fileUrl(s.file)} media={s.media || undefined} type="video/mp4" />
      ))}
    </video>
  )
}

const blockTypes = {
  group: Group,
  video: Video,
  breadcrumbs: ({ value }: { value: any }) => <Breadcrumbs crumbs={value.crumbs} />,
  formEmbed: ({ value }: { value: any }) => <FormEmbed src={value.src} title={value.title} height={value.height} embedId={value.embedId} />,
  collage: Collage,
  box: Box,
  cards: Cards,
  contrast: Contrast,
  steps: StepsBlock,
  timeline: Timeline,
  team: ({ value }: { value: any }) => <TeamList people={value.people ?? []} />,
  priceBox: PriceBox,
  priceOption: PriceOption,
}

const columnComponents: PortableTextComponents = { ...baseComponents, types: { ...baseComponents.types, ...blockTypes } }

function Split({ value }: { value: any }) {
  const media: RT = value.media ?? []
  const copy = <RichText value={value.copy} components={columnComponents} />
  const cls = value.className ? ` ${value.className}` : ''
  if (!media.length) return <div className={`dx-solo${cls}`}>{copy}</div>
  return (
    <div className={`dx-split${value.reverse ? ' is-reverse' : ''}${cls}`}>
      <div className="dx-split-media">
        <RichText value={media} components={columnComponents} />
      </div>
      <div className="dx-split-copy">{copy}</div>
    </div>
  )
}

const flowComponents: PortableTextComponents = { ...columnComponents, types: { ...columnComponents.types, split: Split } }

/** Renders a section body (Portable Text with design-system blocks). */
/** Content rendered before a section's container (background images, decoration). */
export function Background({ value }: { value?: RT | null }) {
  if (!value?.length) return null
  return <RichText value={value} components={columnComponents} />
}

/** Rich text that may contain design blocks (groups, video…): card and box bodies, FAQ answers. */
export function Body({ value }: { value?: RT | null }) {
  return <RichText value={value} components={columnComponents} />
}

export function Flow({ value }: { value?: RT | null }) {
  if (!value?.length) return null
  return (
    <Fragment>
      <RichText value={value} components={flowComponents} />
    </Fragment>
  )
}

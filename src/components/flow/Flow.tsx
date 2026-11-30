import type { PortableTextComponents } from 'next-sanity'
import { Fragment } from 'react'
import { CtaLink, Icon } from '../CmsLink'
import { baseComponents, RichText } from '../RichText'
import { SanityImage } from '../SanityImage'
import { Steps } from '../client/Steps'
import type { RichText as RT, SanityImage as Img } from '@/sanity/types'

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
      <RichText value={value.body} />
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
              <RichText value={c.body} />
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
              <RichText value={c.body} />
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
                <RichText value={c.body} />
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
              <RichText value={c.body} />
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
                <RichText value={c.body} />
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
      <Steps items={(value.items ?? []).map((s: any) => ({ key: s._key, label: s.label, title: s.title, panel: <RichText value={s.body} /> }))} />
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
            <RichText value={t.body} />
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
          <SanityImage image={p.photo} width={480} height={600} alt={p.name} sizes="240px" />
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

function Collage({ value }: { value: any }) {
  return (
    <div className="dx-collage">
      <SanityImage image={value.main} width={1100} className="main reveal-img" sizes="(min-width: 900px) 560px, 100vw" />
      {value.satellite?.asset && <SanityImage image={value.satellite} width={600} className="satellite" sizes="260px" />}
    </div>
  )
}

const blockTypes = {
  collage: Collage,
  box: Box,
  cards: Cards,
  contrast: Contrast,
  steps: StepsBlock,
  timeline: Timeline,
  team: ({ value }: { value: any }) => <TeamList people={value.people ?? []} />,
  priceBox: PriceBox,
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

function Group({ value }: { value: any }) {
  return (
    <div className={value.className || undefined}>
      <RichText value={value.body} components={columnComponents} />
    </div>
  )
}

const flowComponents: PortableTextComponents = { ...columnComponents, types: { ...columnComponents.types, split: Split, group: Group } }

/** Renders a section body (Portable Text with design-system blocks). */
export function Flow({ value }: { value?: RT | null }) {
  if (!value?.length) return null
  return (
    <Fragment>
      <RichText value={value} components={flowComponents} />
    </Fragment>
  )
}

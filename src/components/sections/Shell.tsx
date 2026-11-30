import { RichText } from '../RichText'
import type { Section } from '@/sanity/types'

/* The static site's decorative wave artwork (design system, not content). */
export function Deco({ kind, top }: { kind?: string; top?: string }) {
  if (!kind || kind === 'none') return null
  if (kind === 'waves-corner') {
    return <img className="deco deco-waves" src="/img/waves-corner.svg" alt="" width={900} height={420} style={{ width: 560, right: 0, top: 0, transform: 'scaleX(-1)' }} loading="lazy" />
  }
  const left = kind === 'waves-left'
  return (
    <img
      className="deco deco-waves"
      src="/img/waves-side.svg"
      alt=""
      width={300}
      height={900}
      style={{ width: 170, [left ? 'left' : 'right']: 0, top: top || '60px', ...(left ? { transform: 'scaleX(-1)' } : {}) }}
      loading="lazy"
    />
  )
}

export const titleId = (s: Section) => `${s._key}-title`
export const isDark = (s: Section) => s.theme === 'navy'

export function SectionHead({ s, className }: { s: Section; className?: string }) {
  if (!s.heading && !s.eyebrow && !s.lede && !s.headBody?.length) return null
  const H = (s.headingLevel === 'h3' ? 'h3' : 'h2') as 'h2' | 'h3'
  return (
    <div className={className ?? `section-head${s.align === 'center' ? ' center' : ''}`}>
      {s.eyebrow && <p className="kicker">{s.eyebrow}</p>}
      {s.heading && <H id={titleId(s)}>{s.heading}</H>}
      {s.lede && <p className="lede">{s.lede}</p>}
      <RichText value={s.headBody} />
    </div>
  )
}

/** Standard content section wrapper: `section.section.dx.{layoutClass}` with optional waves and a head. */
export function Shell({ s, children, defaultClass = '' }: { s: Section; children: React.ReactNode; defaultClass?: string }) {
  const cls = ['section', 'dx', s.layoutClass || defaultClass, isDark(s) ? 'on-dark' : ''].filter(Boolean).join(' ')
  return (
    <section className={cls} id={s.anchorId || undefined} {...(s.heading ? { 'aria-labelledby': titleId(s) } : { 'aria-label': s.eyebrow || 'Section' })}>
      <Deco kind={s.decoration} top={s.decorationTop} />
      <div className={s.wrapClass ? `wrap ${s.wrapClass}` : 'wrap'}>
        <SectionHead s={s} />
        {children}
      </div>
    </section>
  )
}

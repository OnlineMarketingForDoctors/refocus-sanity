import NextLink from 'next/link'
import type { Link } from '@/sanity/types'
import { isExternalHref, linkAttrs } from '@/lib/links'

export function linkHref(link: Link | null | undefined): string | undefined {
  if (!link) return undefined
  const href = link.href?.trim()
  if (!href) return undefined
  if (link.kind === 'tel' && !href.startsWith('tel:')) return `tel:${href.replace(/[^\d+]/g, '')}`
  if (link.kind === 'mailto' && !href.startsWith('mailto:')) return `mailto:${href}`
  if (link.kind === 'anchor' && !href.startsWith('#')) return `#${href}`
  return href
}

type Props = Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { link?: Link | null; children?: React.ReactNode }

/** Renders a CMS link. Internal paths use next/link; everything else is a plain anchor. */
export function CmsLink({ link, children, ...rest }: Props) {
  const href = linkHref(link)
  const content = children ?? link?.label
  if (!href) return <span className={rest.className}>{content}</span>
  if (href.startsWith('/') && !link?.openInNewTab) {
    return <NextLink href={href} {...rest}>{content}</NextLink>
  }
  return (
    <a href={href} {...linkAttrs(href, link?.openInNewTab || (link?.kind === 'external' && isExternalHref(href)))} {...rest}>
      {content}
    </a>
  )
}

const BTN: Record<string, string> = { primary: 'btn btn-primary', ghost: 'btn btn-ghost', text: 'text-link' }

type CtaValue = { _key?: string; style?: string; size?: string; link?: Link }

export const ctaClass = (c: CtaValue, extra?: string) =>
  [BTN[c.style ?? 'primary'] ?? BTN.primary, c.size === 'large' && c.style !== 'text' ? 'btn-lg' : '', extra ?? ''].filter(Boolean).join(' ')

export function CtaLink({ c, extra }: { c: CtaValue; extra?: string }) {
  if (c.style === 'text') {
    return (
      <CmsLink link={c.link} className="text-link">
        {c.link?.label} <Icon id="i-right" />
      </CmsLink>
    )
  }
  return <CmsLink link={c.link} className={ctaClass(c, extra)} />
}

/** A row of buttons (div.btn-row), or the bare buttons when `wrap` is false. */
export function Ctas({ ctas, className = 'btn-row', extra, wrap = true }: { ctas?: CtaValue[]; className?: string; extra?: string; wrap?: boolean }) {
  if (!ctas?.length) return null
  const items = ctas.map((c, i) => <CtaLink key={c._key ?? i} c={c} extra={extra} />)
  return wrap ? <div className={className}>{items}</div> : <>{items}</>
}

export const Icon = ({ id, className }: { id?: string; className?: string }) =>
  id ? (
    <svg className={className} aria-hidden="true">
      <use href={`#${id}`} />
    </svg>
  ) : null

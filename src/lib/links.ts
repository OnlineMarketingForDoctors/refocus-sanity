import { SITE_URL } from './site'

/** Hosts that are this site: links to them are internal (no new tab, no nofollow). */
const OWN_HOSTS = new Set(
  ['refocushub.co.uk', 'www.refocushub.co.uk', new URL(SITE_URL).host, process.env.VERCEL_PROJECT_PRODUCTION_URL, process.env.VERCEL_URL].filter(Boolean) as string[],
)

/** True for an http(s) link to another website. */
export function isExternalHref(href?: string | null): boolean {
  if (!href || !/^https?:\/\//i.test(href)) return false
  try {
    return !OWN_HOSTS.has(new URL(href).host.toLowerCase())
  } catch {
    return false
  }
}

/** Every link to another website opens in a new tab and passes no ranking signal. */
export const EXTERNAL_LINK = { target: '_blank', rel: 'nofollow noopener noreferrer' } as const

/** The target/rel attributes for a link: EXTERNAL_LINK for other websites, a plain new tab when asked for. */
export function linkAttrs(href?: string | null, newTab?: boolean): { target?: string; rel?: string } {
  if (isExternalHref(href)) return EXTERNAL_LINK
  return newTab ? { target: '_blank', rel: 'noopener' } : {}
}

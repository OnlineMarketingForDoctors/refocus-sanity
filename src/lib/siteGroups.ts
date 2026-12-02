import { linkHref } from '@/components/CmsLink'
import { sanityFetch } from '@/sanity/lib/client'
import { getSettings } from '@/sanity/lib/data'
import { SITEMAP_QUERY } from '@/sanity/lib/queries'

/* eslint-disable @typescript-eslint/no-explicit-any */

type Doc = { _id: string; _type: string; title?: string; shortTitle?: string; template?: string; seoTitle?: string; description?: string; publishedAt?: string; path: string }
export type SiteEntry = { path: string; label: string; description?: string }
export type SiteGroup = { key: string; title: string; items: SiteEntry[] }

const bare = (href?: string) => (href && href.startsWith('/') ? href.split(/[?#]/)[0] : undefined)

/** A page's name: its dropdown label, else its SEO title (before " | "), else its short title or title. */
function name(d: Doc, menuLabel?: string) {
  if (d.path === '/') return 'Home'
  if (d._type === 'post') return d.title ?? d.path
  return menuLabel || d.seoTitle?.split(' | ')[0].trim() || d.shortTitle || d.title || d.path
}

/**
 * Every published page and written post, grouped like the main menu (Site settings), then blog articles,
 * blog topics, policies and any other page. Hidden and noindexed pages are left out. Shared by the
 * sitemap page and /llms.txt, so both follow the menu and published content.
 */
export async function getSiteGroups(opts: {
  start?: { href?: string; label?: string }[]
  headings?: { start?: string; posts?: string; topics?: string; policies?: string; other?: string }
  exclude?: string[]
  skipPaths?: string[]
} = {}): Promise<SiteGroup[]> {
  const [settings, data] = await Promise.all([
    getSettings(),
    sanityFetch<{ docs: Doc[]; categories: { _id: string; title: string; description?: string; path: string }[] }>({ query: SITEMAP_QUERY, tags: ['page', 'hub', 'service', 'post', 'category'] }),
  ])
  const h = opts.headings ?? {}
  const excluded = new Set(opts.exclude ?? [])
  const docs = data.docs.filter((d) => !excluded.has(d._id) && !excluded.has(d._id.replace(/^drafts\./, '')))
  const byPath = new Map(docs.map((d) => [d.path, d]))
  const seen = new Set<string>(opts.skipPaths ?? [])
  const entry = (d: Doc, label?: string): SiteEntry => ({ path: d.path, label: name(d, label), description: d.description })

  // Pick the pages a list of links points to, each page once (under the first group that lists it).
  // A menu tab's label names the tab, not the page, so only dropdown and start labels are used as names.
  const take = (links: { href?: string; label?: string }[]): SiteEntry[] => {
    const out: SiteEntry[] = []
    for (const l of links) {
      const path = bare(l.href)
      const d = path ? byPath.get(path) : undefined
      if (!d || seen.has(path!)) continue
      seen.add(path!)
      out.push(entry(d, l.label))
    }
    return out
  }

  const groups: SiteGroup[] = [{ key: 'start', title: h.start || 'Start here', items: take(opts.start ?? []) }]
  for (const item of settings.mainNav ?? []) {
    const links = [{ href: linkHref(item.link) }, ...[...(item.groups ?? []).flatMap((g: any) => g.links ?? []), item.overviewLink].filter(Boolean).map((l: any) => ({ href: linkHref(l), label: l.label }))]
    groups.push({ key: item.link?.label ?? '', title: item.link?.label ?? '', items: take(links) })
  }
  const rest = docs.filter((d) => !seen.has(d.path))
  const posts = rest.filter((d) => d._type === 'post').sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))
  const policies = rest.filter((d) => d._type === 'page' && d.template === 'legal').sort((a, b) => name(a).localeCompare(name(b)))
  const other = rest.filter((d) => !posts.includes(d) && !policies.includes(d)).sort((a, b) => name(a).localeCompare(name(b)))
  groups.push({ key: 'posts', title: h.posts || 'Blog articles', items: posts.map((d) => entry(d)) })
  groups.push({ key: 'topics', title: h.topics || 'Blog topics', items: data.categories.map((c) => ({ path: c.path, label: c.title, description: c.description })) })
  groups.push({ key: 'policies', title: h.policies || 'Policies', items: policies.map((d) => entry(d)) })
  groups.push({ key: 'other', title: h.other || 'Other pages', items: other.map((d) => entry(d)) })
  return groups.filter((g) => g.items.length)
}

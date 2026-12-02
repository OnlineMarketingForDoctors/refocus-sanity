import Link from 'next/link'
import { Icon, linkHref } from '../CmsLink'
import { sanityFetch } from '@/sanity/lib/client'
import { getSettings } from '@/sanity/lib/data'
import { SITEMAP_QUERY } from '@/sanity/lib/queries'
import type { Section } from '@/sanity/types'

/* eslint-disable @typescript-eslint/no-explicit-any */

type Doc = { _id: string; _type: string; title?: string; shortTitle?: string; template?: string; seoTitle?: string; publishedAt?: string; path: string }
type Entry = { path: string; label: string }

/** Icon for each menu group, by its label (design-system icons from the sprite). */
const ICONS: Record<string, string> = {
  'About Us': 'i-people', ADHD: 'i-brain', ASD: 'i-puzzle', 'Mental Health': 'i-heart', Neuroscience: 'i-wave',
  Treatments: 'i-leaf', Pricing: 'i-gift', 'Brain Learning Hub': 'i-book', Contact: 'i-phone',
}

const bare = (href?: string) => (href && href.startsWith('/') ? href.split(/[?#]/)[0] : undefined)

/** A page's name for the list: its dropdown label, else its SEO title (before " | "), else its short title or title. */
function name(d: Doc, menuLabel?: string) {
  if (d.path === '/') return 'Home'
  if (d._type === 'post') return d.title ?? d.path
  return menuLabel || d.seoTitle?.split(' | ')[0].trim() || d.shortTitle || d.title || d.path
}

/**
 * The site map: every published page and post, grouped like the main menu, then blog articles, blog topics,
 * policies and any other page. Built from Sanity on each render, so it follows the menu and published pages.
 */
export async function SiteMap({ s }: { s: Section }) {
  const [settings, data] = await Promise.all([
    getSettings(),
    sanityFetch<{ docs: Doc[]; categories: { _id: string; title: string; path: string }[] }>({ query: SITEMAP_QUERY, tags: ['page', 'hub', 'service', 'post', 'category'] }),
  ])
  const excluded = new Set<string>((s.exclude ?? []).map((r: any) => r?._ref))
  const docs = data.docs.filter((d) => !excluded.has(d._id) && !excluded.has(d._id.replace(/^drafts\./, '')))
  const byPath = new Map(docs.map((d) => [d.path, d]))
  const seen = new Set<string>(['/sitemap/']) // the site map doesn't list itself

  // Pick the pages a list of links points to, each page once (under the first group that lists it).
  // A menu tab's label names the tab, not the page, so only dropdown and "Start here" labels are used as names.
  const take = (links: { href?: string; label?: string }[]): Entry[] => {
    const out: Entry[] = []
    for (const l of links) {
      const path = bare(l.href)
      const d = path ? byPath.get(path) : undefined
      if (!d || seen.has(path!)) continue
      seen.add(path!)
      out.push({ path: path!, label: name(d, l.label) })
    }
    return out
  }

  const groups: { title: string; icon: string; items: Entry[] }[] = []
  const start = take((s.startLinks ?? []).map((l: any) => ({ href: linkHref(l), label: l.label })))
  groups.push({ title: s.startHeading || 'Start here', icon: 'i-compass', items: start })
  for (const item of settings.mainNav ?? []) {
    const links = [{ href: linkHref(item.link) }, ...[...(item.groups ?? []).flatMap((g: any) => g.links ?? []), item.overviewLink].filter(Boolean).map((l: any) => ({ href: linkHref(l), label: l.label }))]
    groups.push({ title: item.link?.label ?? '', icon: ICONS[item.link?.label ?? ''] ?? 'i-book', items: take(links) })
  }

  const rest = docs.filter((d) => !seen.has(d.path))
  const posts = rest.filter((d) => d._type === 'post').sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))
  const policies = rest.filter((d) => d._type === 'page' && d.template === 'legal').sort((a, b) => name(a).localeCompare(name(b)))
  const other = rest.filter((d) => !posts.includes(d) && !policies.includes(d)).sort((a, b) => name(a).localeCompare(name(b)))
  const list = (ds: Doc[]) => ds.map((d) => ({ path: d.path, label: name(d) }))
  groups.push({ title: s.postsHeading || 'Blog articles', icon: 'i-book', items: list(posts) })
  groups.push({ title: s.topicsHeading || 'Blog topics', icon: 'i-layers', items: data.categories.map((c) => ({ path: c.path, label: c.title })) })
  groups.push({ title: s.policiesHeading || 'Policies', icon: 'i-doc', items: list(policies) })
  groups.push({ title: s.otherHeading || 'Other pages', icon: 'i-path', items: list(other) })

  return (
    <section className="section sm-sec" id={s.anchorId || 'start'} aria-label="All pages">
      <div className="wrap">
        <div className="sm-grid">
          {groups
            .filter((g) => g.items.length)
            .map((g) => {
              const id = `sm-${g.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
              return (
                <section key={id} className="sm-group" aria-labelledby={id}>
                  <h2 id={id}>
                    <span className="ico">
                      <Icon id={g.icon} />
                    </span>
                    {g.title}
                  </h2>
                  <ul>
                    {g.items.map((e) => (
                      <li key={e.path}>
                        <Link href={e.path}>
                          <span>{e.label}</span>
                          <small>{e.path}</small>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )
            })}
        </div>
      </div>
    </section>
  )
}

import Link from 'next/link'
import { Icon, linkHref } from '../CmsLink'
import { getSiteGroups } from '@/lib/siteGroups'
import type { Section } from '@/sanity/types'

/* eslint-disable @typescript-eslint/no-explicit-any */

/** Icon for each group, by its menu label or key (design-system icons from the sprite). */
const ICONS: Record<string, string> = {
  start: 'i-compass', 'About Us': 'i-people', ADHD: 'i-brain', ASD: 'i-puzzle', 'Mental Health': 'i-heart', Neuroscience: 'i-wave',
  Treatments: 'i-leaf', Pricing: 'i-gift', 'Brain Learning Hub': 'i-book', Contact: 'i-phone',
  posts: 'i-book', topics: 'i-layers', policies: 'i-doc', other: 'i-path',
}

/**
 * The sitemap section: every published page and post, grouped like the main menu, then blog articles,
 * blog topics, policies and any other page (see getSiteGroups). Built from Sanity on each render.
 */
export async function SiteMap({ s }: { s: Section }) {
  const groups = await getSiteGroups({
    start: (s.startLinks ?? []).map((l: any) => ({ href: linkHref(l), label: l.label })),
    headings: { start: s.startHeading, posts: s.postsHeading, topics: s.topicsHeading, policies: s.policiesHeading, other: s.otherHeading },
    exclude: (s.exclude ?? []).map((r: any) => r?._ref),
    skipPaths: ['/sitemap/'], // the sitemap doesn't list itself
  })
  return (
    <section className="section sm-sec" id={s.anchorId || 'start'} aria-label="All pages">
      <div className="wrap">
        <div className="sm-grid">
          {groups.map((g) => {
            const id = `sm-${g.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
            return (
              <section key={id} className="sm-group" aria-labelledby={id}>
                <h2 id={id}>
                  <span className="ico">
                    <Icon id={ICONS[g.key] ?? 'i-book'} />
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

import { getSettings } from '@/sanity/lib/data'
import { getSiteGroups } from '@/lib/siteGroups'
import { abs } from '@/lib/site'

export const revalidate = 60

/** Markdown-safe one-liner: no line breaks, no stray brackets breaking the link syntax. */
const clean = (t?: string) => (t ?? '').replace(/\s+/g, ' ').trim()
const label = (t: string) => clean(t).replace(/[[\]]/g, '')

/**
 * /llms.txt (llmstxt.org): the clinic in a few lines, then every published page and article with its
 * description, grouped like the sitemap page. Built from Sanity, so it follows published content.
 */
export async function GET() {
  const [s, groups] = await Promise.all([
    getSettings(),
    getSiteGroups({ start: [{ href: '/', label: 'Home' }, { href: '/free-consultation/', label: 'Free 15-minute consultation' }], skipPaths: ['/sitemap/'] }),
  ])
  const addr = s.address
  const facts = [
    addr && `Address: ${[addr.street, addr.locality, addr.postcode].filter(Boolean).join(', ')}, United Kingdom`,
    s.phone && `Phone: ${s.phone}`,
    s.email && `Email: ${s.email}`,
    s.openingHoursText?.length && `Opening hours: ${s.openingHoursText.join('; ')}`,
    `Free 15-minute consultation: ${abs('/free-consultation/')}`,
  ].filter(Boolean)

  const lines = [
    `# ${s.title}`,
    '',
    `> ${clean(s.defaultSeo?.description)}`,
    '',
    clean(s.footerBlurb),
    '',
    ...facts.map((f) => `- ${f}`),
  ]
  for (const g of groups) {
    lines.push('', `## ${g.title}`, '')
    for (const e of g.items) lines.push(`- [${label(e.label)}](${abs(e.path)})${e.description ? `: ${clean(e.description)}` : ''}`)
  }
  return new Response(lines.join('\n') + '\n', {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}

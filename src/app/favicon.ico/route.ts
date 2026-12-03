import { getSettings } from '@/sanity/lib/data'
import { urlFor } from '@/sanity/lib/image'

export const revalidate = 3600

/**
 * /favicon.ico: browsers and search engines ask for it even when the page names its icons. Served from
 * Site settings → Favicon (a 48×48 PNG, which every browser accepts at this URL), so it follows the Studio.
 */
export async function GET() {
  const s = await getSettings()
  if (!s.favicon?.asset) return new Response('Not found', { status: 404 })
  const res = await fetch(urlFor(s.favicon).width(48).height(48).format('png').url(), { next: { revalidate: 3600 } })
  if (!res.ok) return new Response('Not found', { status: 404 })
  return new Response(await res.arrayBuffer(), {
    headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=86400, s-maxage=86400' },
  })
}

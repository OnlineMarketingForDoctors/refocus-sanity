import { createHash } from 'node:crypto'

type SanityRedirect = { from: string; to: string; permanent?: boolean }
export type Redirect = { source: string; destination: string; permanent: boolean }

/**
 * Site settings → Redirects, read straight from Sanity's API (no Next.js cache): used by next.config.ts at
 * build time and by /api/revalidate to tell whether the redirects changed since the running build.
 * Throws if they cannot be loaded, so a build never deploys without them.
 */
export async function loadRedirects(): Promise<Redirect[]> {
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || '3wnr044z'
  const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || 'production'
  const token = process.env.SANITY_API_READ_TOKEN
  if (!token) throw new Error('SANITY_API_READ_TOKEN is not set (needed to load redirects).')
  const query = encodeURIComponent('*[_id == "siteSettings"][0].redirects[defined(from) && defined(to)]{ from, to, permanent }')
  const res = await fetch(`https://${projectId}.api.sanity.io/v2025-01-01/data/query/${dataset}?query=${query}&perspective=published`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  })
  if (!res.ok) throw new Error(`Could not load redirects from Sanity (${res.status}).`)
  const { result } = (await res.json()) as { result: SanityRedirect[] | null }
  return (result ?? [])
    .filter((r) => r.from.startsWith('/') && r.from !== r.to)
    // Exact paths first, then patterns (/:path+/feed/ etc.): Next.js applies the first rule that matches.
    .sort((a, b) => Number(a.from.includes(':')) - Number(b.from.includes(':')))
    .map((r) => ({ source: r.from, destination: r.to, permanent: r.permanent !== false }))
}

/** A fingerprint of a set of redirects, baked into each build as REDIRECTS_BUILD_HASH. */
export const redirectsHash = (rules: Redirect[]) => createHash('sha256').update(JSON.stringify(rules)).digest('hex').slice(0, 16)

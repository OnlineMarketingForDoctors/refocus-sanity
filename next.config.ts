import type { NextConfig } from 'next'

// Keep in sync with INDEXABLE in src/lib/site.ts.
const INDEXABLE = process.env.ALLOW_INDEXING === 'true' && process.env.VERCEL_ENV === 'production'

type SanityRedirect = { from: string; to: string; permanent?: boolean }

/**
 * Redirects are edited in the Studio (Site settings → Redirects) and applied at build time, so they run in Vercel's
 * routing layer: one hop, before any page. The build fails if they cannot be loaded, rather than
 * deploying without them.
 */
async function sanityRedirects() {
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || '3wnr044z'
  const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || 'production'
  const token = process.env.SANITY_API_READ_TOKEN
  if (!token) throw new Error('SANITY_API_READ_TOKEN is not set (needed to load redirects).')
  const query = encodeURIComponent('*[_id == "siteSettings"][0].redirects[defined(from) && defined(to)]{ from, to, permanent }')
  const res = await fetch(`https://${projectId}.api.sanity.io/v2025-01-01/data/query/${dataset}?query=${query}&perspective=published`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!res.ok) throw new Error(`Could not load redirects from Sanity (${res.status}).`)
  const { result } = (await res.json()) as { result: SanityRedirect[] | null }
  return (result ?? [])
    .filter((r) => r.from.startsWith('/') && r.from !== r.to)
    // Exact paths first, then patterns (/:path+/feed/ etc.): Next.js applies the first rule that matches.
    .sort((a, b) => Number(a.from.includes(':')) - Number(b.from.includes(':')))
    .map((r) => ({ source: r.from, destination: r.to, permanent: r.permanent !== false }))
}

const nextConfig: NextConfig = {
  trailingSlash: true,
  // app/global-not-found.tsx: the 404 for addresses no route matches (e.g. /404/), in the site's layout.
  experimental: { globalNotFound: true },
  images: {
    // All media comes from Sanity's CDN and is optimised by next/image. Never set `unoptimized`.
    remotePatterns: [{ protocol: 'https', hostname: 'cdn.sanity.io', pathname: '/images/**' }],
    loader: 'custom',
    loaderFile: './src/sanity/lib/imageLoader.ts',
  },
  // Until launch every response is noindexed. After launch (INDEXABLE), vercel.json still noindexes
  // every host other than refocushub.co.uk (vercel.app URLs and previews).
  async headers() {
    return INDEXABLE ? [] : [{ source: '/(.*)', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }]
  },
  redirects: sanityRedirects,
}

export default nextConfig

import type { NextConfig } from 'next'
import { loadRedirects, redirectsHash } from './src/lib/redirects'

// Keep in sync with INDEXABLE in src/lib/site.ts.
const INDEXABLE = process.env.ALLOW_INDEXING === 'true' && process.env.VERCEL_ENV === 'production'

/**
 * Redirects are edited in the Studio (Site settings → Redirects) and applied at build time, so they run in Vercel's
 * routing layer: one hop, before any page. The build fails if they cannot be loaded, rather than
 * deploying without them. Their fingerprint is baked in as REDIRECTS_BUILD_HASH: /api/revalidate compares it
 * with Sanity when Site settings is published and starts a new deployment if they changed.
 */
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
  // every host other than refocushub.co.uk and www.refocushub.co.uk (vercel.app URLs and previews).
  async headers() {
    return INDEXABLE ? [] : [{ source: '/(.*)', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }]
  },
}

export default async function config(): Promise<NextConfig> {
  const redirects = await loadRedirects()
  return { ...nextConfig, env: { REDIRECTS_BUILD_HASH: redirectsHash(redirects) }, redirects: async () => redirects }
}

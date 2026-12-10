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
/**
 * Browser caching for the files in public/ and the favicon, which Vercel otherwise sends with max-age=0
 * (re-checked on every page). Their addresses have no content hash, so they are cached for a week, not
 * forever: a changed file reaches every visitor within a week (stale-while-revalidate refreshes it in the
 * background). Next.js's own /_next/static/ files are hashed and already cached for a year (immutable).
 */
const WEEK = 'public, max-age=604800, stale-while-revalidate=86400'
const STATIC_CACHE = [
  { source: '/cookie/:file*', headers: [{ key: 'Cache-Control', value: WEEK }] },
  { source: '/img/:file*', headers: [{ key: 'Cache-Control', value: WEEK }] },
  { source: '/favicon.ico', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }] },
]

/**
 * Security headers on every response. Vercel already sends Strict-Transport-Security (max-age=63072000).
 * The Content-Security-Policy is deliberately not a script allowlist: Google Tag Manager loads scripts from
 * many providers (Google Ads, Meta, Clarity, Silktide), so it only blocks framing by other sites, <base> and
 * plugin injection, and upgrades stray http:// requests. Permissions-Policy turns off browser features the
 * site never uses, for the page and every iframe in it (LeadConnector forms, Google Maps).
 */
const SECURITY_HEADERS = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), usb=(), browsing-topics=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; upgrade-insecure-requests" },
]

const nextConfig: NextConfig = {
  trailingSlash: true,
  // Next.js's own trailing-slash redirect runs before custom redirects, so an old address typed without its
  // slash took two hops (add the slash, then the Studio redirect). It is switched off here and the same two
  // rules are appended after the Studio redirects in config() below (TRAILING_SLASH), so every address
  // reaches its final URL in one 308.
  skipTrailingSlashRedirect: true,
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
    return [
      { source: '/(.*)', headers: SECURITY_HEADERS },
      ...STATIC_CACHE,
      ...(INDEXABLE ? [] : [{ source: '/(.*)', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }]),
    ]
  },
}

// The rules Next.js uses with trailingSlash: page addresses get a trailing slash, files (a dot in the
// last segment: sitemap.xml, robots.txt, favicon.ico) lose one. /.well-known/ and /_next/ are left alone.
// Next.js makes every custom source's trailing slash optional, so (?!.*/$) keeps the first rule off
// addresses that already end in a slash (it would loop otherwise).
const TRAILING_SLASH = [
  { source: '/:file((?!\\.well-known(?:/.*)?)(?!_next/)(?:[^/]+/)*[^/]+\\.\\w+)/', destination: '/:file', permanent: true },
  { source: '/:notfile((?!.*/$)(?!\\.well-known(?:/.*)?)(?!_next/)(?:[^/]+/)*[^/\\.]+)', destination: '/:notfile/', permanent: true },
]

/**
 * The bare domain (refocushub.co.uk) 301s to the www address in one hop, straight to the final URL: through a
 * Studio redirect, with the trailing slash added, or the same path. These rules run only when the bare domain
 * is attached to the project without Vercel's domain-level redirect (Vercel → Domains → refocushub.co.uk →
 * "Connect to an environment: Production", no redirect); with that redirect on, Vercel answers first. Plain
 * http:// is always sent to https:// on the same host by Vercel itself (308, can't be changed) before this.
 */
const APEX = [{ type: 'host' as const, value: 'refocushub.co.uk' }]
const WWW = 'https://www.refocushub.co.uk'
const toWww = (rule: { source: string; destination: string }) => ({
  source: rule.source,
  destination: rule.destination.startsWith('/') ? WWW + rule.destination : rule.destination,
  has: APEX,
  statusCode: 301 as const,
})

export default async function config(): Promise<NextConfig> {
  const redirects = await loadRedirects()
  // A Studio rule's "from" matches with or without its trailing slash (/booking and /booking/), in one hop.
  const rules = redirects.map((r) => ({ ...r, source: r.source.length > 1 ? r.source.replace(/\/$/, '') : r.source }))
  const apex = [...rules, ...TRAILING_SLASH, { source: '/:path(.*)', destination: '/:path' }].map(toWww)
  return {
    ...nextConfig,
    env: { REDIRECTS_BUILD_HASH: redirectsHash(redirects) },
    redirects: async () => [...apex, ...rules, ...TRAILING_SLASH],
  }
}

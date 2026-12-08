/**
 * Public site URL, used for canonical tags, og:url, the sitemap, llms.txt and structured data.
 * Every Vercel deployment (production and previews) declares the live domain, www.refocushub.co.uk (refocushub.co.uk redirects there), so each
 * page's canonical is already its final address; local builds use localhost. NEXT_PUBLIC_SITE_URL overrides it.
 */
export const LIVE_URL = 'https://www.refocushub.co.uk'
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL ? LIVE_URL : 'http://localhost:3000')).replace(/\/$/, '')
export const abs = (path: string) => `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`

/**
 * Search engines may index the site only on the production deployment, and only once the owner has
 * launched: set ALLOW_INDEXING=true in Vercel's Production environment on launch day. Preview
 * deployments and every vercel.app host stay noindexed regardless (see vercel.json).
 */
export const INDEXABLE = process.env.ALLOW_INDEXING === 'true' && process.env.VERCEL_ENV === 'production'

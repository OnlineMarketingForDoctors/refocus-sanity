/**
 * Public site URL, used for canonical tags, the sitemap and structured data.
 * On Vercel it follows the project's production domain automatically: today the vercel.app URL,
 * refocushub.co.uk once that domain is connected and set as primary. NEXT_PUBLIC_SITE_URL overrides it.
 */
const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || (vercelProd ? `https://${vercelProd}` : 'http://localhost:3000')).replace(/\/$/, '')
export const abs = (path: string) => `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`

/**
 * Search engines may index the site only on the production deployment, and only once the owner has
 * launched: set ALLOW_INDEXING=true in Vercel's Production environment on launch day. Preview
 * deployments and every vercel.app host stay noindexed regardless (see vercel.json).
 */
export const INDEXABLE = process.env.ALLOW_INDEXING === 'true' && process.env.VERCEL_ENV === 'production'

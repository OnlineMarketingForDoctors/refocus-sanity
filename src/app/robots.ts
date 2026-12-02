import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/site'

/**
 * robots.txt never blocks the site's pages: a blocked crawler cannot see a page's noindex, and could
 * still list the bare URL. Until launch the noindex tags and headers keep pages out of search results.
 * Only the Studio and API routes are excluded.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/studio/', '/api/'] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  }
}

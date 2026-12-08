import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/site'

/**
 * robots.txt never blocks the site's pages: a blocked crawler cannot see a page's noindex, and could
 * still list the bare URL. Pages that must stay out of search results (thank-you pages, previews)
 * carry noindex instead. Only the Studio and API routes are excluded.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/studio/', '/api/'] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
  }
}

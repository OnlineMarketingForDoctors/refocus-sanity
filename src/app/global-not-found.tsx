import type { Metadata } from 'next'
import SiteLayout, { generateMetadata as siteMetadata } from './(site)/layout'
import NotFound from './(site)/not-found'
import { notFoundMetadata } from '@/components/RoutePage'

/**
 * The 404 for addresses that no route matches, such as /404/ itself (Next.js reserves it). The site has
 * more than one root layout (the site and the Studio), so Next.js needs this file for them; it renders
 * the same page as `(site)/not-found.tsx` inside the site's layout.
 */
export async function generateMetadata(): Promise<Metadata> {
  return { ...(await siteMetadata()), ...(await notFoundMetadata()) }
}

export default function GlobalNotFound() {
  return (
    <SiteLayout>
      <NotFound />
    </SiteLayout>
  )
}

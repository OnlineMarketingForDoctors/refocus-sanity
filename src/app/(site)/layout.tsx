import type { Metadata, Viewport } from 'next'
import { Figtree, Newsreader, Outfit, Playfair_Display } from 'next/font/google'
import { HeaderClient, type HeaderNavItem } from '@/components/client/HeaderClient'
import { ToTop } from '@/components/client/ToTop'
import { Footer } from '@/components/Footer'
import { Sprite } from '@/components/Sprite'
import { HeadCode } from '@/components/HeadCode'
import { getSettings } from '@/sanity/lib/data'
import { imageDimensions, urlFor } from '@/sanity/lib/image'
import type { SanityImage } from '@/sanity/types'
import { INDEXABLE, SITE_URL } from '@/lib/site'
import '@/styles/globals.css'

const figtree = Figtree({ subsets: ['latin'], weight: ['400', '500', '600', '700', '800'], variable: '--font-figtree', display: 'swap' })
// Variable font with the optical-size axis, as the static site loaded it (glyph widths depend on opsz).
const newsreader = Newsreader({ subsets: ['latin'], style: ['normal', 'italic'], axes: ['opsz'], variable: '--font-newsreader', display: 'swap' })

// The holiday banner's fonts (.rfx-xmas, src/styles/holiday.css). Not preloaded: the browser downloads them
// only on a page that shows the banner.
const playfair = Playfair_Display({ subsets: ['latin'], weight: ['500', '600'], style: ['normal', 'italic'], variable: '--font-playfair', display: 'swap', preload: false })
const outfit = Outfit({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-outfit', display: 'swap', preload: false })

export const revalidate = 60

export const viewport: Viewport = { themeColor: '#001331' }

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings()
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: s.defaultSeo?.title || s.title || 'Refocus', template: s.titleTemplate || `%s | ${s.title}` },
    description: s.defaultSeo?.description,
    // Out of search engines until launch: INDEXABLE needs ALLOW_INDEXING=true on the production
    // deployment. This is code and an environment setting, never a CMS toggle.
    robots: INDEXABLE ? { index: true, follow: true } : { index: false, follow: false, googleBot: { index: false, follow: false } },
    openGraph: { siteName: s.title, locale: 'en_GB', type: 'website' },
    // Twitter/X falls back to each page's openGraph title, description and image.
    twitter: { card: 'summary_large_image' },
    icons: s.favicon?.asset
      ? {
          icon: [32, 192].map((n) => ({ url: urlFor(s.favicon!).width(n).height(n).format('png').url(), sizes: `${n}x${n}`, type: 'image/png' })),
          apple: { url: urlFor(s.favicon).width(180).height(180).format('png').url(), sizes: '180x180' },
        }
      : undefined,
  }
}

const logoProps = (img?: SanityImage) => {
  if (!img?.asset) return undefined
  const { width, height } = imageDimensions(img)
  return { src: urlFor(img).width(400).url(), w: 400, h: Math.round((height / width) * 400), alt: img.alt }
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings()
  // Links to hidden pages resolve to no href; drop them rather than render dead menu entries. An item with a
  // dropdown but no page of its own (ADHD, ASD) stays, and its label opens the dropdown.
  const nav: HeaderNavItem[] = (s.mainNav ?? []).filter((n) => n.link?.href || n.groups?.some((g) => g.links?.some((l) => l.href))).map((n) => ({
    key: n._key,
    link: { label: n.link?.label, href: n.link?.href },
    overview: n.overviewLink?.href ? { label: n.overviewLink.label, href: n.overviewLink.href } : undefined,
    groups: (n.groups ?? []).map((g) => ({ key: g._key, heading: g.heading, links: (g.links ?? []).filter((l) => l.href).map((l) => ({ key: l._key, label: l.label, href: l.href })) })),
  }))
  return (
    <html lang="en-GB" className={`js ${figtree.variable} ${newsreader.variable} ${playfair.variable} ${outfit.variable}`}>
      <head>
        <HeadCode code={s.headCode} />
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <Sprite />
        <HeaderClient
          siteName={s.title ?? ''}
          logo={logoProps(s.logo)}
          logoLight={logoProps(s.logoLight)}
          nav={nav}
          phone={s.phone}
          phoneLabel={s.phoneLabel}
          cta={s.headerCta?.link ? { label: s.headerCta.link.label, href: s.headerCta.link.href } : undefined}
        />
        <main id="main">{children}</main>
        <Footer settings={s} />
        <ToTop />
      </body>
    </html>
  )
}

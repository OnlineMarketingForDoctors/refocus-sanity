import { CmsLink } from './CmsLink'
import { RichText } from './RichText'
import { SanityImage } from './SanityImage'
import type { SiteSettings } from '@/sanity/types'
import { EXTERNAL_LINK } from '@/lib/links'

const SOCIAL_ICONS: Record<string, React.ReactNode> = {
  facebook: <svg viewBox="0 0 24 24" fill="currentColor"><path d="M14 8.5V6.8c0-.8.2-1.3 1.4-1.3H17V2.3c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2.2H8v3.6h2.6V22H14v-9.9h2.7l.4-3.6z" /></svg>,
  instagram: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg>,
  tiktok: <svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.6 3c.3 2.3 1.6 3.8 3.9 4v3.2c-1.4.1-2.6-.4-3.9-1.1v5.6c0 7.2-7.8 9.4-11 4.3-2-3.3-.8-9.1 5.7-9.3v3.4c-.5.1-1 .2-1.5.4-1.4.5-2.2 1.4-2 3 .4 3 6 3.9 5.5-2V3z" /></svg>,
  linkedin: <svg viewBox="0 0 24 24" fill="currentColor"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4V21H3zM9.5 9.5h3.8v1.6h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5.1c0-1.2 0-2.8-1.7-2.8s-2 1.3-2 2.7V21h-4z" /></svg>,
  youtube: <svg viewBox="0 0 24 24" fill="currentColor"><path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.8 15.1V8.9l5.4 3.1z" /></svg>,
  x: <svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.8 3h3.1l-6.8 7.7 8 10.3h-6.3l-4.9-6.4L5.3 21H2.2l7.2-8.3L1.7 3h6.4l4.4 5.8zm-1.1 16.2h1.7L7.4 4.7H5.6z" /></svg>,
}

const label = (n?: string) => (n ? n.charAt(0).toUpperCase() + n.slice(1) : '')
const tel = (p: string) => `tel:${p.replace(/[^\d+]/g, '').replace(/^0/, '+44')}`

export function Footer({ settings: s }: { settings: SiteSettings }) {
  const year = String(new Date().getFullYear())
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-grid">
          <div>
            <SanityImage image={s.logoLight} width={400} className="logo" alt={s.logoLight?.alt || s.title} />
            {s.footerBlurb && <p>{s.footerBlurb}</p>}
            {!!s.social?.length && (
              <div className="socials">
                {s.social.map((so) => (
                  <a key={so._key} href={so.url} {...EXTERNAL_LINK} aria-label={`${s.title} on ${label(so.network)}`}>
                    {SOCIAL_ICONS[so.network ?? '']}
                  </a>
                ))}
              </div>
            )}
          </div>
          {s.footerColumns?.map((col) => (
            <div key={col._key}>
              <h3>{col.heading}</h3>
              <ul className="footer-links">
                {col.links?.filter((l) => l.href).map((l) => (
                  <li key={l._key}>
                    <CmsLink link={l} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div>
            <h3>Visit or call</h3>
            {s.address && (
              <address>
                {s.address.street}
                <br />
                {[s.address.locality, s.address.postcode].filter(Boolean).join(' ')}
              </address>
            )}
            <p>
              {s.phone && <a href={tel(s.phone)}>{s.phone}</a>}
              {s.phone && s.email && <br />}
              {s.email && <a href={`mailto:${s.email}`}>{s.email}</a>}
            </p>
            {!!s.openingHoursText?.length && (
              <p>
                {s.openingHoursText.map((line, i) => (
                  <span key={i}>
                    {i > 0 && <br />}
                    {line}
                  </span>
                ))}
              </p>
            )}
          </div>
        </div>
        {!!s.disclaimer?.length && (
          <div className="disclaimer">
            <RichText value={s.disclaimer} />
          </div>
        )}
        <div className="footer-bottom">
          <span>{(s.copyright ?? '').replace('{year}', year)}</span>
          {!!s.legalLinks?.length && (
            <nav className="footer-legal" aria-label="Policies">
              {s.legalLinks.filter((l) => l.href).map((l) => (
                <CmsLink key={l._key} link={l} />
              ))}
            </nav>
          )}
          {s.poweredBy?.url && (
            <a className="powered" href={s.poweredBy.url} {...EXTERNAL_LINK}>
              <SanityImage image={s.poweredBy.logo} width={18} height={18} alt={s.poweredBy.logo?.alt ?? ''} />
              {s.poweredBy.label}
            </a>
          )}
        </div>
      </div>
    </footer>
  )
}

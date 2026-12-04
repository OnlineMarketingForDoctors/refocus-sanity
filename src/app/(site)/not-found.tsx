import { CmsLink, Ctas, Icon } from '@/components/CmsLink'
import { getSettings } from '@/sanity/lib/data'
import { notFoundMetadata } from '@/components/RoutePage'

export const generateMetadata = notFoundMetadata

/**
 * The 404 page, for any address that does not resolve. Its text, buttons and suggested pages come from
 * Site settings → Page not found (404); the phone number and email from Brand & contact. Next.js sends
 * the 404 status and a noindex robots tag with it.
 */
export default async function NotFound() {
  const s = await getSettings()
  const nf = s.notFound ?? {}
  const tel = s.phone ? `tel:${s.phone.replace(/[^\d+]/g, '')}` : undefined
  return (
    <>
      <section className="lg-hero nf-hero on-dark" aria-labelledby="nf-title">
        <div className="wrap nf-hero-inner">
          <div className="nf-copy">
            {nf.kicker && <p className="kicker">{nf.kicker}</p>}
            <h1 id="nf-title">{nf.heading}</h1>
            {nf.text && <p className="lede">{nf.text}</p>}
            <Ctas ctas={nf.ctas} extra="btn-lg" />
          </div>
          <p className="nf-code" aria-hidden="true">
            4<span className="nf-o">0</span>4
          </p>
        </div>
      </section>
      {!!nf.links?.length && (
        <section className="section nf-links" aria-labelledby={nf.linksHeading ? 'nf-links-title' : undefined}>
          <div className="wrap">
            {(nf.linksHeading || nf.linksText) && (
              <div className="section-head center">
                {nf.linksHeading && <h2 id="nf-links-title">{nf.linksHeading}</h2>}
                {nf.linksText && <p className="lede">{nf.linksText}</p>}
              </div>
            )}
            <ul className="ct-cards nf-cards">
              {nf.links.map((l) => (
                <li key={l._key}>
                  <CmsLink link={l.link} className="ct-card">
                    {l.icon && (
                      <span className="ico">
                        <Icon id={l.icon} />
                      </span>
                    )}
                    {l.kicker && <span className="ct-k">{l.kicker}</span>}
                    <strong>{l.title}</strong>
                    {l.description && <span>{l.description}</span>}
                  </CmsLink>
                </li>
              ))}
            </ul>
            {(nf.helpText || s.phone || s.email) && (
              <p className="nf-help">
                {nf.helpText}{' '}
                {s.phone && <a href={tel}>{s.phone}</a>}
                {s.phone && s.email && ' or '}
                {s.email && <a href={`mailto:${s.email}`}>{s.email}</a>}
              </p>
            )}
          </div>
        </section>
      )}
    </>
  )
}

import { toPlainText } from 'next-sanity'
import { CtaLink, Icon } from '../CmsLink'
import { RichText } from '../RichText'
import { SanityImage } from '../SanityImage'
import { AccordionItem } from '../client/AccordionItem'
import { Carousel } from '../client/Carousel'
import { ParallaxImage } from '../client/Parallax'
import { Body, Flow, TeamList } from '../flow/Flow'
import { PostFeed } from '../blog'
import { SiteMap } from './SiteMap'
import { Breadcrumbs, type Crumb } from '../Breadcrumbs'
import { Deco, SectionHead, Shell, titleId } from './Shell'
import { getSettings, getTeam, getTestimonials } from '@/sanity/lib/data'
import { imageDimensions, urlFor } from '@/sanity/lib/image'
import type { Section } from '@/sanity/types'

/* eslint-disable @typescript-eslint/no-explicit-any */

const tel = (p: string) => `tel:${p.replace(/[^\d+]/g, '').replace(/^0/, '+44')}`

/**
 * The hero image covers a box at least one screen tall (100svh, scaled 1.04), so on a screen narrower than the
 * image's proportions it is shown at screen height and wider than the screen. Its `sizes` says so; "100vw"
 * made phones download a ~480px image and stretch it to fill the screen.
 */
const coverSizes = (w: number, h: number) => `(max-aspect-ratio: ${w}/${h}) ${Math.ceil((104 * w) / h)}vh, 104vw`

/** srcset for a hero image, in the widths the loader uses, up to the original's width. */
const HERO_WIDTHS = [480, 640, 750, 828, 960, 1080, 1200, 1440, 1600, 1920, 2048, 2400]
const heroSrcSet = (image: any) => {
  const { width } = imageDimensions(image)
  const widths = [...HERO_WIDTHS.filter((x) => x < width), Math.min(width, 2400)]
  return widths.map((x) => `${urlFor(image).width(x).quality(75).format('webp').url()} ${x}w`).join(', ')
}

function Hero({ s, first, crumbs }: { s: Section; first: boolean; crumbs?: Crumb[] }) {
  const img = s.image
  const dims = imageDimensions(img)
  const mobile = s.imageMobile?.asset ? s.imageMobile : null
  const mDims = mobile ? imageDimensions(mobile) : null
  const heroImg = img?.asset && (
    <SanityImage
      image={img}
      width={2400}
      height={Math.round((dims.height / dims.width) * 2400)}
      className={mobile ? 'pg-hero-img has-mobile' : 'pg-hero-img'}
      priority={first}
      sizes={coverSizes(dims.width, dims.height)}
      style={
        mobile
          ? ({ '--pos': s.imagePosition || '70% center', '--pos-m': s.imagePositionMobile || 'center 20%' } as React.CSSProperties)
          : { objectPosition: s.imagePosition || '70% center' }
      }
    />
  )
  return (
    <section className="pg-hero on-dark" aria-labelledby="pg-title">
      {heroImg && mobile && mDims ? (
        // Phones get the portrait image; the <img> (desktop image) keeps the alt text, priority and styling.
        <picture>
          <source media="(max-width: 760px)" type="image/webp" srcSet={heroSrcSet(mobile)} sizes={coverSizes(mDims.width, mDims.height)} />
          {heroImg}
        </picture>
      ) : (
        heroImg
      )}
      <div className="pg-hero-inner">
        <div className="pg-hero-copy">
          {s.eyebrow && <p className="kicker">{s.eyebrow}</p>}
          <h1 id="pg-title" className={s.longHeading ? 'is-long' : undefined}>
            {s.h1Rich?.length ? <Body value={s.h1Rich} /> : s.h1}
          </h1>
          {s.sub && <p className="pg-hero-sub">{s.sub}</p>}
          {!!s.ctas?.length && (
            <div className="btn-row">
              {s.ctas.map((c: any, i: number) => (
                <CtaLink key={c._key ?? i} c={c} />
              ))}
            </div>
          )}
          <Breadcrumbs crumbs={crumbs} />
        </div>
      </div>
      <a className="pg-scroll" href="#start" aria-label="Scroll down">
        <Icon id="i-down" />
      </a>
    </section>
  )
}

async function Talk({ s }: { s: Section }) {
  const settings = await getSettings()
  const img = s.image
  const dims = imageDimensions(img)
  return (
    <section className="dx-talk on-dark" aria-labelledby={titleId(s)}>
      {img?.asset && <ParallaxImage src={urlFor(img).width(1600).url()} width={1600} height={Math.round((dims.height / dims.width) * 1600)} alt={img.alt ?? ''} />}
      <div className="wrap dx-talk-inner">
        <div>
          {s.eyebrow && <p className="kicker">{s.eyebrow}</p>}
          <h2 id={titleId(s)}>{s.heading}</h2>
          {s.lede && <p className="lede">{s.lede}</p>}
          {s.smallPrint && <p className="pg-small dx-talk-small">{s.smallPrint}</p>}
        </div>
        <div className="dx-talk-actions">
          {(s.ctas ?? []).map((c: any, i: number) => (
            <CtaLink key={c._key ?? i} c={c} />
          ))}
          {s.showPhone !== false && settings.phone && (
            <a className="dx-talk-link" href={tel(settings.phone)}>
              <Icon id="i-phone" />
              <span>
                <small>Ring Refocus</small>
                {settings.phone}
              </span>
            </a>
          )}
          {s.showEmail && settings.email && (
            <a className="dx-talk-link" href={`mailto:${settings.email}`}>
              <Icon id="i-mail" />
              <span>
                <small>Email us</small>
                {settings.email}
              </span>
            </a>
          )}
        </div>
      </div>
    </section>
  )
}

const AVATAR_COLOURS = ['#2e7d32', '#1565c0', '#6a1b9a', '#c62828', '#00838f', '#ef6c00', '#4527a0', '#ad1457']
const Stars = ({ label }: { label?: string }) => (
  <span className="stars" {...(label ? { 'aria-label': label } : { 'aria-hidden': true })}>
    {[0, 1, 2, 3, 4].map((i) => (
      <svg key={i}>
        <use href="#i-star" />
      </svg>
    ))}
  </span>
)

async function Testimonials({ s }: { s: Section }) {
  const [all, settings] = await Promise.all([getTestimonials(), getSettings()])
  let list = all
  if (s.source === 'byTag' && s.tags?.length) list = all.filter((t) => t.tags?.some((x) => s.tags.includes(x)))
  if (s.source === 'picked' && s.testimonials?.length) list = s.testimonials
  const rating = settings.rating
  return (
    <section className="section reviews" id={s.anchorId || 'reviews'} aria-labelledby={titleId(s)}>
      <Deco kind={s.decoration ?? 'waves-corner'} />
      <div className="wrap">
        <div className="reviews-head">
          <div>
            {s.eyebrow && <p className="kicker">{s.eyebrow}</p>}
            <h2 id={titleId(s)}>{s.heading}</h2>
          </div>
          {s.showAggregate !== false && rating?.value && (
            <div className="rating-line">
              <svg className="g-logo" width="28" height="28" aria-hidden="true">
                <use href="#i-google" />
              </svg>
              <Stars />
              <span>
                Rated {rating.value.toFixed(1)} on {rating.source || 'Google'}
              </span>
            </div>
          )}
        </div>
        <Carousel label="Google reviews" autoplay={6000}>
          {list.map((t: any, i: number) => (
            <article className="review-card" key={t._id ?? i}>
              <svg className="g-logo" aria-label="Google review" role="img">
                <use href="#i-google" />
              </svg>
              <div className="review-meta">
                <span className="avatar" style={{ background: AVATAR_COLOURS[i % AVATAR_COLOURS.length] }}>
                  {t.author?.charAt(0)}
                </span>
                <div className="review-name">{t.author}</div>
              </div>
              <Stars label={`${t.rating ?? 5} out of 5 stars`} />
              <p className="review-text">
                {String(t.quote ?? '')
                  .split('\n')
                  .map((line: string, j: number) => (
                    <span key={j}>
                      {j > 0 && <br />}
                      {line}
                    </span>
                  ))}
              </p>
              <button className="read-more" type="button" hidden aria-expanded="false">
                Read more
              </button>
            </article>
          ))}
        </Carousel>
      </div>
    </section>
  )
}

async function LogoStrip({ s }: { s: Section }) {
  const settings = await getSettings()
  const strip = settings.regulatorStrip
  return (
    <section className="regulated" aria-label="Regulated and recognised by">
      <div className="wrap">
        {s.heading && <p>{s.heading}</p>}
        {strip?.asset && <SanityImage image={strip} width={1620} sizes="(min-width: 1200px) 1100px, 100vw" />}
      </div>
    </section>
  )
}

async function Accordion({ s }: { s: Section }) {
  const settings = await getSettings()
  return (
    <section className="section faq" id={s.anchorId || undefined} aria-labelledby={titleId(s)}>
      <div className="wrap faq-grid">
        <div className="faq-aside">
          {s.eyebrow && <p className="kicker">{s.eyebrow}</p>}
          <h2 id={titleId(s)}>{s.heading}</h2>
          {s.lede && <p className="lede">{s.lede}</p>}
          {s.showContactCard !== false && (
            <div className="help">
              <div>
                <strong>Talk to us</strong>
                <br />
                {settings.phone && <a href={tel(settings.phone)}>{settings.phone}</a>}
                <br />
                {settings.email && <a href={`mailto:${settings.email}`}>{settings.email}</a>}
              </div>
            </div>
          )}
        </div>
        <div className="accordion" data-accordion>
          {(s.items ?? []).map((q: any) => (
            <AccordionItem key={q._key} question={q.question}>
              <Body value={q.answer} />
            </AccordionItem>
          ))}
        </div>
      </div>
    </section>
  )
}

async function Team({ s }: { s: Section }) {
  let people = s.people ?? []
  if (s.source === 'homepage' || s.source === 'all') {
    const all = await getTeam()
    people = s.source === 'all' ? all : all.filter((p) => p.showOnHomepage)
  }
  return (
    <Shell s={s} defaultClass="dx-team-sec">
      <TeamList people={people} />
    </Shell>
  )
}

function Unsupported({ s }: { s: Section }) {
  if (process.env.NODE_ENV !== 'production') {
    return <div style={{ padding: 24, border: '2px dashed #c00', margin: 24 }}>Section type “{s._type}” has no renderer yet.</div>
  }
  return null
}

/**
 * One-off heroes (a Content section kept whole, e.g. About) get the trail added to their copy block
 * (the group whose class ends in "-hero-copy"), after the buttons. Nothing is stored in Sanity.
 */
function withCrumbs(s: Section, crumbs: Crumb[]): Section {
  let done = false
  const visit = (blocks: any[]): any[] =>
    blocks.map((b) => {
      if (done || !b || b._type !== 'group') return b
      if (/(^|\s)[\w-]*hero-copy(\s|$)/.test(b.className ?? '')) {
        done = true
        return { ...b, body: [...(b.body ?? []), { _type: 'breadcrumbs', _key: 'breadcrumbs', crumbs }] }
      }
      return b.body ? { ...b, body: visit(b.body) } : b
    })
  return { ...s, body: visit(s.body ?? []) }
}

export function SectionRenderer({ sections, crumbs }: { sections?: Section[]; crumbs?: Crumb[] }) {
  return (
    <>
      {(sections ?? []).map((s0, i) => {
        const s = i === 0 && crumbs?.length && s0._type === 'richTextSection' && s0.noWrap ? withCrumbs(s0, crumbs) : s0
        switch (s._type) {
          case 'heroSection':
            return <Hero key={s._key} s={s} first={i === 0} crumbs={i === 0 ? crumbs : undefined} />
          case 'richTextSection':
            return (
              <Shell key={s._key} s={s}>
                <Flow value={s.body} />
              </Shell>
            )
          case 'teamSection':
            return <Team key={s._key} s={s} />
          case 'testimonialSection':
            return <Testimonials key={s._key} s={s} />
          case 'logoStripSection':
            return <LogoStrip key={s._key} s={s} />
          case 'accordionSection':
            return <Accordion key={s._key} s={s} />
          case 'ctaSection':
            return <Talk key={s._key} s={s} />
          case 'postFeedSection':
            return <PostFeed key={s._key} s={s} />
          case 'sitemapSection':
            return <SiteMap key={s._key} s={s} />
          default:
            return <Unsupported key={s._key} s={s} />
        }
      })}
    </>
  )
}

export { SectionHead, toPlainText }

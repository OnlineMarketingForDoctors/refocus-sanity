import { categoryPath } from '@/sanity/lib/queries'
import { Breadcrumbs, type Crumb } from './Breadcrumbs'
import { CmsLink, CtaLink, Icon } from './CmsLink'
import { RichText, blockText, slugify } from './RichText'
import { SanityImage } from './SanityImage'
import { Body } from './flow/Flow'
import { Deco, titleId } from './sections/Shell'
import { getCategories, getPosts, getSettings } from '@/sanity/lib/data'
import { getRouteMap } from '@/sanity/lib/resolve'
import { abs } from '@/lib/site'
import { EXTERNAL_LINK, linkAttrs } from '@/lib/links'
import type { RoutedDoc, Section } from '@/sanity/types'

/* eslint-disable @typescript-eslint/no-explicit-any */

export type PostCardData = {
  _id: string
  title: string
  excerpt?: string
  publishedAt?: string
  href?: string
  coverImage?: any
  category?: { title: string; slug?: string }
}

const cardDate = (iso?: string) => (iso ? new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }) : '')
const longDate = (iso?: string) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '')
const isoDay = (iso?: string) => iso?.slice(0, 10)

function Meta({ p }: { p: PostCardData }) {
  return (
    <div className="bl-meta">
      {p.category && <span className="bl-cat">{p.category.title}</span>}
      {p.publishedAt && <time dateTime={isoDay(p.publishedAt)}>{cardDate(p.publishedAt)}</time>}
    </div>
  )
}

export function PostCard({ p }: { p: PostCardData }) {
  return (
    <article className="bl-card" data-cat={p.category?.title}>
      <a className="bl-img" href={p.href} {...linkAttrs(p.href)} aria-hidden="true" tabIndex={-1}>
        <SanityImage image={p.coverImage} width={800} alt={p.coverImage?.alt || p.title} sizes="(min-width: 1100px) 360px, (min-width: 700px) 50vw, 100vw" />
      </a>
      <div className="bl-body">
        <Meta p={p} />
        <h3>
          <a href={p.href} {...linkAttrs(p.href)}>{p.title}</a>
        </h3>
        {p.excerpt && <p>{p.excerpt}</p>}
        <a className="text-link" href={p.href} {...linkAttrs(p.href)}>
          Read more<span className="sr-only">: {p.title}</span> <Icon id="i-right" />
        </a>
      </div>
    </article>
  )
}

function SplitHead({ s, children }: { s: { eyebrow?: string; heading?: string; _key?: string }; children?: React.ReactNode }) {
  return (
    <div className="split-head">
      <div>
        {s.eyebrow && <p className="kicker">{s.eyebrow}</p>}
        {s.heading && <h2 id={`${s._key}-title`}>{s.heading}</h2>}
      </div>
      {children}
    </div>
  )
}

/** Blog feed section: featured post, filterable grid, or latest posts. */
export async function PostFeed({ s }: { s: Section }) {
  const all = (await getPosts()) as PostCardData[]
  let posts = all
  if (s.source === 'picked' && s.posts?.length) posts = s.posts
  if (s.source === 'category' && s.category?._id) posts = all.filter((p) => p.category?.title === s.category.title)
  posts = posts.slice(s.skip ?? 0)

  if (s.variant === 'featured') {
    const p = posts[0]
    if (!p) return null
    return (
      <section className="section bl-featured-sec" id={s.anchorId || undefined} aria-labelledby={titleId(s)}>
        <div className="wrap">
          <article className="bl-feature" data-cat={p.category?.title}>
            <a className="bl-img" href={p.href} {...linkAttrs(p.href)} aria-hidden="true" tabIndex={-1}>
              <SanityImage image={p.coverImage} width={1400} alt={p.coverImage?.alt || p.title} sizes="(min-width: 1100px) 640px, 100vw" />
            </a>
            <div className="bl-body">
              {s.pill && <span className="pill">{s.pill}</span>}
              <Meta p={p} />
              <h2 id={titleId(s)}>
                <a href={p.href} {...linkAttrs(p.href)}>{p.title}</a>
              </h2>
              {p.excerpt && <p>{p.excerpt}</p>}
              <a className="btn btn-primary" href={p.href} {...linkAttrs(p.href)}>
                {s.cardCta || 'Read the article'}
              </a>
            </div>
          </article>
        </div>
      </section>
    )
  }

  const shown = s.count ? posts.slice(0, s.count) : posts
  const latest = s.variant === 'latest'
  // Topic chips link to the category pages (/neuro-blog/category/<slug>/); "All" links to the blog index.
  const categories = s.showFilter ? (await getCategories()).filter((c) => c.slug && all.some((p) => p.category?.title === c.title)) : []
  const blogPath = s.showFilter ? ((await getRouteMap()).get('page-neuro-blog')?.path ?? '/neuro-blog/') : '/neuro-blog/'
  const chips = [{ title: 'All', href: blogPath, slug: '' }, ...categories.map((c) => ({ title: c.title, href: categoryPath(c.slug as string), slug: c.slug as string }))]
  const active = (s.activeCategory as string | undefined) ?? ''
  return (
    <section className={latest ? 'section ln-latest' : 'section bl-list'} id={s.anchorId || undefined} aria-labelledby={titleId(s)}>
      <Deco kind={s.decoration} top={s.decorationTop} />
      <div className="wrap">
        <SplitHead s={s}>
          {s.showFilter && (
            <nav className="ab-filter bl-filter" aria-label="Browse articles by topic">
              {chips.map((c) => (
                <a key={c.title} href={c.href} aria-current={c.slug === active ? 'page' : undefined}>
                  {c.title}
                </a>
              ))}
            </nav>
          )}
          {(s.ctas ?? []).map((c: any, i: number) => (
            <CtaLink key={c._key ?? i} c={c} />
          ))}
        </SplitHead>
        <div className="bl-grid">
          {shown.map((p) => (
            <PostCard key={p._id} p={p} />
          ))}
        </div>
        {!shown.length && s.emptyText && <p className="bl-empty">{s.emptyText}</p>}
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ post template */

function wordCount(body: any[] = []) {
  let n = 0
  const walk = (o: any) => {
    if (Array.isArray(o)) o.forEach(walk)
    else if (o && typeof o === 'object') {
      if (o._type === 'span' && typeof o.text === 'string') n += o.text.split(/\s+/).filter(Boolean).length
      else if (typeof o.text === 'string') n += o.text.split(/\s+/).filter(Boolean).length
      Object.values(o).forEach((v) => typeof v === 'object' && walk(v))
    }
  }
  walk(body)
  return n
}

const articleComponents = {
  block: {
    normal: ({ children }: any) => <p>{children}</p>,
    lead: ({ children }: any) => <p className="ar-lede">{children}</p>,
    h2: ({ children, value }: any) => <h2 id={slugify(value)}>{children}</h2>,
    h3: ({ children }: any) => <h3>{children}</h3>,
    h4: ({ children }: any) => <h4>{children}</h4>,
    blockquote: ({ children }: any) => (
      <blockquote className="ar-quote">
        <p>{children}</p>
      </blockquote>
    ),
  },
  list: {
    bullet: ({ children }: any) => <ul>{children}</ul>,
    number: ({ children }: any) => <ol>{children}</ol>,
    check: ({ children }: any) => <ul className="check-list">{children}</ul>,
  },
  marks: {
    link: ({ children, value }: any) => <CmsLink link={value}>{children}</CmsLink>,
  },
  types: {
    imageWithAlt: ({ value }: any) => (
      <figure className="ar-fig">
        <SanityImage image={value} width={1400} sizes="(min-width: 1100px) 760px, 100vw" />
        {value.caption && <figcaption>{value.caption}</figcaption>}
      </figure>
    ),
    keyTakeaways: ({ value }: any) => (
      <aside className="ar-takeaways" aria-label="Key takeaways">
        <p className="ar-k">{value.label || 'In short'}</p>
        <ul>
          {(value.items ?? []).map((t: string, i: number) => (
            <li key={i}>{t}</li>
          ))}
        </ul>
      </aside>
    ),
    inlineCards: ({ value }: any) => (
      <div className={`ar-cards ar-cards-${value.columns ?? 2}`}>
        {(value.cards ?? []).map((c: any) => {
          const H = (c.headingLevel || 'h3') as 'h3'
          return (
            <article className="ar-card" key={c._key}>
              {c.icon && (
                <span className="ico">
                  <Icon id={c.icon} />
                </span>
              )}
              <H>{c.title}</H>
              <RichText value={c.body} components={articleComponents as any} />
            </article>
          )
        })}
      </div>
    ),
    callout: ({ value }: any) => (
      <aside className="ar-callout">
        {value.label && <p className="ar-k">{value.label}</p>}
        <RichText value={value.body} components={articleComponents as any} />
      </aside>
    ),
    articleTable: ({ value }: any) => {
      const rows: any[] = value.rows ?? []
      const head = value.headerRow !== false && rows.length > 1 ? rows[0] : null
      const bodyRows = head ? rows.slice(1) : rows
      const cell = (c: any) => <RichText value={c.body} components={articleComponents as any} />
      return (
        <div className="ar-table-wrap">
          <table className="ar-table">
            {value.caption && <caption>{value.caption}</caption>}
            {head && (
              <thead>
                <tr>
                  {(head.cells ?? []).map((c: any) => (
                    <th key={c._key} scope="col">
                      {cell(c)}
                    </th>
                  ))}
                </tr>
              </thead>
            )}
            <tbody>
              {bodyRows.map((r: any) => (
                <tr key={r._key}>
                  {(r.cells ?? []).map((c: any) => (
                    <td key={c._key}>{cell(c)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    },
    pullQuote: ({ value }: any) => (
      <blockquote className="ar-quote">
        <p>{value.text}</p>
      </blockquote>
    ),
    ctaBox: ({ value }: any) => (
      <aside className="ar-cta on-dark">
        {value.eyebrow && <p className="kicker">{value.eyebrow}</p>}
        {value.title && <p className="ar-cta-t">{value.title}</p>}
        {value.body && <p>{value.body}</p>}
        {!!value.ctas?.length && (
          <div className="btn-row">
            {value.ctas.map((c: any, i: number) => (
              <CtaLink key={c._key ?? i} c={c} />
            ))}
          </div>
        )}
      </aside>
    ),
  },
}

function AuthorBox({ person, heading }: { person: any; heading?: string }) {
  if (!person?.name) return null
  return (
    <aside className="ar-author" aria-labelledby="author-name">
      {person.photo?.asset && <SanityImage image={person.photo} width={240} height={240} alt={person.photo?.alt || person.name} className="ar-author-photo" sizes="96px" />}
      <div>
        <p className="ar-k">{heading || 'About the author'}</p>
        <p className="ar-author-name" id="author-name">
          {person.name}
        </p>
        {person.role && <p className="ar-author-role">{person.role}</p>}
        {person.credentials && <p className="ar-author-creds">{person.credentials}</p>}
        {person.shortBio && <p className="ar-author-bio">{person.shortBio}</p>}
        {person.profileLink?.href && (
          <CmsLink link={person.profileLink} className="text-link">
            {person.profileLink.label || 'Read full profile'} <Icon id="i-right" />
          </CmsLink>
        )}
      </div>
    </aside>
  )
}

function Share({ url, title }: { url: string; title: string }) {
  const u = encodeURIComponent(url)
  const t = encodeURIComponent(title)
  return (
    <div className="ar-share" aria-label="Share this article">
      <span>Share</span>
      <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${u}`} {...EXTERNAL_LINK} aria-label="Share on LinkedIn">
        in
      </a>
      <a href={`https://www.facebook.com/sharer/sharer.php?u=${u}`} {...EXTERNAL_LINK} aria-label="Share on Facebook">
        f
      </a>
      <a href={`https://x.com/intent/post?url=${u}&text=${t}`} {...EXTERNAL_LINK} aria-label="Share on X">
        X
      </a>
      <a href={`mailto:?subject=${t}&body=${u}`} aria-label="Share by email">
        <Icon id="i-mail" />
      </a>
      <button type="button" aria-label="Copy link" data-copy={url}>
        <Icon id="i-doc" />
        <span className="ar-copied" role="status" />
      </button>
    </div>
  )
}

export async function PostTemplate({ doc, blogPath, SectionRenderer }: { doc: RoutedDoc; blogPath: string; SectionRenderer: (p: { sections?: Section[] }) => React.ReactNode }) {
  const settings: any = await getSettings()
  const category = doc.categories?.[0]
  const toc = (doc.body ?? []).filter((b: any) => b._type === 'block' && b.style === 'h2')
  const minutes = doc.readingTime || Math.max(1, Math.round(wordCount(doc.body) / 220))
  const url = abs(doc.path)
  const promo = settings.postPromo
  const rel = settings.postRelatedHeading ?? {}
  const related = (doc.related ?? []) as PostCardData[]
  return (
    <>
      <div className="ar-progress" aria-hidden="true">
        <span />
      </div>
      <section className="pg-hero on-dark" aria-labelledby="pg-title">
        <SanityImage image={doc.heroImage ?? doc.coverImage} width={2400} alt={(doc.heroImage ?? doc.coverImage)?.alt || doc.title} className="pg-hero-img" priority sizes="100vw" style={{ objectPosition: doc.heroImagePosition || '72% center' }} />
        <div className="pg-hero-inner">
          <div className="pg-hero-copy">
            <p className="kicker">Neuro blog{category ? ` · ${category.title}` : ''}</p>
            <h1 id="pg-title" className={doc.title.length > 40 ? 'is-long' : undefined}>
              {doc.title}
            </h1>
            {doc.subtitle && <p className="pg-hero-sub">{doc.subtitle}</p>}
            {!!settings.postHeroCtas?.length && (
              <div className="btn-row">
                {settings.postHeroCtas.map((c: any, i: number) => (
                  <CtaLink key={c._key ?? i} c={c} />
                ))}
              </div>
            )}
          </div>
        </div>
        <a className="pg-scroll" href="#start" aria-label="Scroll down">
          <Icon id="i-down" />
        </a>
      </section>
      <section className="ar-meta-bar" id="start" aria-label="Article details">
        <div className="wrap ar-meta-inner">
          <nav className="ar-crumbs" aria-label="Breadcrumb">
            <a href="/">Home</a>
            <span aria-hidden="true">/</span>
            <a href={blogPath}>Neuro Blog</a>
            {category && (
              <>
                <span aria-hidden="true">/</span>
                <a href={category.slug ? categoryPath(category.slug) : `${blogPath}?topic=${encodeURIComponent(category.title)}`}>{category.title}</a>
              </>
            )}
          </nav>
          <p className="ar-dates">
            <span>{doc.author?.name ? `By ${doc.author.name}` : doc.authorLabel || 'By the Refocus team'}</span>
            {doc.publishedAt && (
              <span>
                Published <time dateTime={isoDay(doc.publishedAt)}>{longDate(doc.publishedAt)}</time>
              </span>
            )}
            {doc.updatedAt && (
              <span>
                Updated <time dateTime={isoDay(doc.updatedAt)}>{longDate(doc.updatedAt)}</time>
              </span>
            )}
            <span>{minutes} min read</span>
          </p>
        </div>
      </section>
      <section className="section ar-sec" aria-label="Article">
        <Deco kind="waves-right" top="80px" />
        <div className="wrap ar-layout">
          <aside className="ar-toc" aria-labelledby="toc-title">
            {!!toc.length && (
              <details open>
                <summary id="toc-title">In this article</summary>
                <ol>
                  {toc.map((h: any) => (
                    <li key={h._key}>
                      <a href={`#${slugify(h)}`}>{blockText(h)}</a>
                    </li>
                  ))}
                </ol>
              </details>
            )}
            {promo?.title && (
              <aside className="ar-promo on-dark" aria-labelledby="promo-title">
                <SanityImage image={promo.image} width={700} sizes="320px" />
                <div className="ar-promo-body">
                  {promo.eyebrow && <p className="ar-k">{promo.eyebrow}</p>}
                  <p className="ar-promo-t" id="promo-title">
                    {promo.title}
                  </p>
                  <Body value={promo.body} />
                </div>
              </aside>
            )}
          </aside>
          <article className="ar-body">
            <RichText value={doc.body} components={articleComponents as any} />
            <AuthorBox person={doc.author} heading={settings.postAuthorHeading} />
            <footer className="ar-foot">
              {!!settings.postDisclaimer?.length && (
                <RichText value={settings.postDisclaimer} components={{ block: { normal: ({ children }: any) => <p className="ar-disclaimer">{children}</p> } } as any} />
              )}
              {settings.postShowShare !== false && <Share url={url} title={doc.title} />}
            </footer>
          </article>
        </div>
      </section>
      {!!related.length && (
        <section className="section ar-related" aria-labelledby="rel-title">
          <div className="wrap">
            <div className="split-head">
              <div>
                {rel.eyebrow && <p className="kicker">{rel.eyebrow}</p>}
                <h2 id="rel-title">{rel.heading || 'Related articles'}</h2>
              </div>
              {rel.link?.href && (
                <CmsLink link={rel.link} className="text-link">
                  {rel.link.label} <Icon id="i-right" />
                </CmsLink>
              )}
            </div>
            <div className="bl-grid">
              {related.map((p) => (
                <PostCard key={p._id} p={p} />
              ))}
            </div>
          </div>
        </section>
      )}
      <SectionRenderer sections={settings.postSections} />
    </>
  )
}

/* ------------------------------------------------------------------ legal / text page template */

const legalDate = (iso?: string) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '')

/** Policies, terms and simple text pages: a navy heading band, then the text in the article style. */
export function LegalTemplate({ doc, crumbs, children }: { doc: RoutedDoc; crumbs?: Crumb[]; children?: React.ReactNode }) {
  return (
    <>
      <section className="lg-hero on-dark" aria-labelledby="pg-title">
        <div className="wrap">
          <h1 id="pg-title">{doc.title}</h1>
          {doc.intro && <p className="lede">{doc.intro}</p>}
          {doc.lastUpdated && (
            <p className="lg-updated">
              Last updated <time dateTime={doc.lastUpdated}>{legalDate(doc.lastUpdated)}</time>
            </p>
          )}
          <Breadcrumbs crumbs={crumbs} />
        </div>
      </section>
      {!!doc.body?.length && (
        <section className="section lg-sec" aria-label={doc.title}>
          <div className="wrap">
            <article className="ar-body lg-body">
              <RichText value={doc.body} components={articleComponents as any} />
            </article>
          </div>
        </section>
      )}
      {children}
    </>
  )
}

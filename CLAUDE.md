# refocus-sanity

Next.js (App Router, RSC) + Sanity + Tailwind rebuild of the Refocus site (static original: `OnlineMarketingForDoctors/refocus-hub`). The Sanity Studio is embedded at `/studio`.

## Search indexing: this site must stay no-indexed

Until the owner explicitly says the site is ready to launch:

- Indexing is controlled by one switch, `INDEXABLE` in `src/lib/site.ts` (mirrored in `next.config.ts`): true only when `ALLOW_INDEXING=true` is set in Vercel's Production environment and the deployment is production. While it is false (now), the root layout sets `robots: { index: false, follow: false }` on every page, the Studio layout carries the same meta tag, and `next.config.ts` sends `X-Robots-Tag: noindex, nofollow` on every path. Never set `ALLOW_INDEXING` before the owner launches. This lives in code and environment settings, never in a CMS toggle.
- `vercel.json` sends `X-Robots-Tag: noindex, nofollow` on every host except refocushub.co.uk, so vercel.app URLs and preview deployments stay noindexed even after launch. Keep it; merge new `vercel.json` settings into the existing file.
- A page's SEO → "Hide this page from search engines" (`seo.noIndex`) keeps that page noindexed after launch too (the consultation thank-you page uses it).
- `src/app/robots.ts` and `src/app/sitemap.ts` (added with the owner's approval, migration plan Launch Requirements) serve `/robots.txt` and `/sitemap.xml`. robots.txt must never disallow the site's pages, only `/studio/` and `/api/`: a blocked crawler never sees a page's noindex. The sitemap lists published, visible pages, written posts and category pages, and leaves out hidden pages, posts without a body and pages with `seo.noIndex`. Do not submit it to Search Console before launch.
- Every page has a self-referencing canonical (`SITE_URL` + path). `SITE_URL` follows Vercel's production domain (`VERCEL_PROJECT_PRODUCTION_URL`), so it switches to refocushub.co.uk once that domain is connected; `NEXT_PUBLIC_SITE_URL` overrides it.
- Launch day: connect refocushub.co.uk as the primary production domain, set `ALLOW_INDEXING=true` for Production, redeploy.

## Publishing

Push every change straight to `main`.

## Sanity rules

- Sanity is the single source of truth. Never keep a copy of content in code as a fallback.
- The read client (`src/sanity/lib/client.ts`) uses `SANITY_API_READ_TOKEN`, `useCdn: false` and `perspective: 'published'`. The build fails if the token is missing; keep it that way.
- All media goes through Sanity's image CDN and `next/image` (custom loader in `src/sanity/lib/imageLoader.ts`). Never set `images.unoptimized`. Only the decorative wave SVGs in `public/img/` are design-system assets. Raster images are served as WebP (`fm=webp` in the loader); SVG assets are served unchanged. `SanityImage` builds its own srcset in small steps up to the original's width, and lazy images use `sizes="auto, <fallback>"` so the browser downloads the file for the width the image is actually shown at; eager (priority) images get `fetchpriority="high"` and rely on their `sizes`. Non-lazy images render through the `EagerImg` client component and `SanityImage` never calls `preload()`: React adds preload hints for non-lazy images to the RSC payload, and Next.js prefetches linked pages' payloads, so every linked page's hero would otherwise download on the current page. Open Graph and schema images stay JPEG/PNG for social networks. Images below the fold are lazy-loaded (`loading="eager"` in an image's attributes opts out, as the home hero's side image does). CMS iframes (maps) default to `loading="lazy"`, but the GoHighLevel/LeadConnector forms and calendar (`FormEmbed`) must not be lazy: their embed script hides a form iframe offscreen until it loads, so a lazy one never loads.
- JSON-LD is generated from content in `src/components/JsonLd.tsx`: the clinic as LocalBusiness/MedicalClinic (address, geo, hours, profiles) plus WebSite on the home page only; every other page carries a short Organization node with the same `@id`, a BreadcrumbList and its own page node: WebPage (pages, hubs, legal), CollectionPage (category pages), MedicalWebPage + MedicalProcedure (services), WebPage + Article (posts). FAQPage wherever an `accordionSection` opts in. `AggregateRating` is emitted only when `siteSettings.rating.emitSchema` is switched on.
- Every page is prerendered (`generateStaticParams`) with ISR (`revalidate = 60`). `/api/revalidate` takes Sanity's webhook and revalidates by tag.
- Links to other websites open in a new tab with `rel="nofollow noopener noreferrer"`, set in code for every link (`linkAttrs`/`isExternalHref` in `src/lib/links.ts`, used by `CmsLink`, groups, the footer and blog cards), so editors don't have to. refocushub.co.uk and the site's own host count as internal.
- Client components stay at the leaves (`src/components/client/`). `LegacyBehaviors` runs the static site's page scripts (`legacy.ts`, ported unchanged) against the same markup; React owns the header, review carousel, FAQ accordions and steps (`data-managed`).

## Routing

One catch-all route (`src/app/(site)/[...path]/page.tsx`) resolves `page | hub | service | post`. A document's URL is `/{parent.slug}/{slug}/`, or `/{slug}/` without a parent; `hub` on a service is its category and does not change the URL. The home page is the `page` with slug `home`. A `page` or `hub` with `hidePage` on is a URL folder only: its own URL returns 404, it is left out of the build, breadcrumbs skip it and internal links to it render as plain text, while its children keep their URLs. Use it instead of Unpublish for a parent page (the Care hub, `/care-main-page/`, is hidden this way); unpublishing a parent breaks its children's URLs. Keep `PATH` in `src/sanity/lib/queries.ts` and `isPathUnique` in `src/sanity/schemaTypes/documents.ts` in sync.

## llms.txt

`/llms.txt` (`src/app/llms.txt/route.ts`, llmstxt.org format) is built from Sanity with ISR: the clinic's name, default SEO description, footer blurb and contact details from Site settings, then every page and article with its SEO description, in the same groups as the sitemap page (`getSiteGroups` in `src/lib/siteGroups.ts`, shared with the Sitemap section). It updates itself when content is published.

## Breadcrumbs

Every page but the home page shows a breadcrumb trail (`src/components/Breadcrumbs.tsx`) in small type at the bottom of its hero: Home › parent page (or the category hub, when the parent is hidden) › page. It is built in `crumbs()` in `src/components/RoutePage.tsx`, the same trail as the BreadcrumbList JSON-LD, so the two always match. A step's name is the page's "Name in breadcrumbs" (`breadcrumbTitle`), else its short name, else its title. One-off heroes (About) get the trail appended to their `*-hero-copy` group at render time; legal pages show it in their heading band; posts show Home › Neuro Blog › topic in their meta bar; category pages show Home › Neuro Blog › topic. A page's "Hide breadcrumbs" setting hides the visible trail only.

## Redirects

Redirects are `redirect` documents in the Studio (from, to, permanent). `next.config.ts` loads them at build time, so they run in Vercel's routing layer as one-hop 308s before any page; the build fails if they cannot be loaded. Publishing a redirect needs a redeploy to take effect. The migration plan's section 3 (32 rules, including the `/2026/:path*` date archives) is in `migration/launch_plan.py`.

## Content model

Pages are built from `sections`. The generic "Content" section (`richTextSection`) has a `body` of type `flow`: Portable Text plus design-system blocks (`split`, `cards`, `box`, `steps`, `timeline`, `contrast`, `team`, `priceBox`, `collage`, `buttons`, `textLink`, `group`). Paragraph and list styles map to the static site's CSS classes (see `src/components/RichText.tsx`). One-off layouts (most of Home, About, Prices, Contact, At-home) use the generic `group` block: it keeps the original tag, class and attributes, with editable text, links, images and icons inside, so they render exactly as designed. A Content section can also carry its own `baseClass`, `sectionTag`, `attrs` and `background`. Phase 2 replaces groups with dedicated components. Sanity limits documents to 20 levels of nesting, which is why groups store plain text in `text` and `<svg><use>` icons in `icon`. Shared documents: `person`, `testimonial`, `priceItem`, `priceGroup`, `category`, `promo`, `redirect`, plus the `siteSettings` singleton.

## Blog

Each article card on the site is a `post` document. A post without a `body` is not a page yet: it is left out of the build and its card links to `externalUrl` (the live article) until the article is written in the Studio, then it gets its own URL at `/{slug}/`. Feeds are `postFeedSection` (variants `featured`, `grid` with topic filter, `latest`). The post template (`src/components/blog.tsx`) builds the hero, meta bar, contents list (from H2s), body, related posts and share links from the post; the hero buttons, sidebar promo, disclaimer and the sections under every article live in Site settings → Blog. The "About the author" box shows the post's author, or Site settings → Blog → Default author (Dr Miriana Vrajitoriu) when the post has none; it uses the person's photo, role, credentials, short bio and profile link. Its styles are in `src/styles/blog.css`. Article bodies were imported from the live WordPress site with `migration/wp_posts.py` (REST API): paragraphs, H2–H4, lists, links rewritten to our routes, and tables (`articleTable`). It only fills posts that have no body, so re-running it never overwrites Studio edits.

## Site map page

`/sitemap/` is the `page` with slug `sitemap`: a hero plus a "Sitemap" section (`sitemapSection`, rendered by `src/components/sections/SiteMap.tsx`). It is not the XML sitemap. It lists every page and written post live from Sanity, grouped like Site settings → Main menu, then blog articles, blog topics, policies (`legal` template) and other pages. Hidden pages, `seo.noIndex` pages (thank-you pages) and the section's "Leave out these pages" are skipped, so it updates itself when pages are published or the menu changes.

## Legal and category pages

Policies (terms, privacy, complaints, safeguarding, confidentiality) and the consultation thank-you page are `page` documents with template `legal`: a navy heading band, then the `body` text in the article style (`LegalTemplate` in `src/components/blog.tsx`). Their text was imported from the live WordPress pages. Blog category pages are `/category/<slug>/` (`src/app/(site)/category/[slug]/page.tsx`): the Neuro Blog page's sections with the hero retitled from the category document (heading, intro, SEO) and the grid filtered to the category. Topic chips on the blog link to these pages, and `category` is a link target.

## Styles

Phase 1 (current): the static site's `styles.css`, `pages.css` and `about.css` are ported verbatim into `src/styles/legacy/` and loaded in a `legacy` cascade layer below Tailwind's utilities. `about.css` is scoped with `:where(.tpl-about)` because the static site loaded it only on the About page; `RoutePage` wraps each page in a `display: contents` element with a `tpl-<template>` class for that. Because that wrapper has no box, `RoutePage` and the category page render an empty zero-height `div` before it: Next.js scrolls a new page to the top only when the page's first element has a box, so without it client-side navigation kept the previous scroll position. Keep it first. Tailwind's preflight is not loaded. Components reproduce the static markup and class names, so visual parity holds. Phase 2 refactors to Tailwind section by section; don't restyle and replatform at once.

## Migration

`migration/migrate.py` imports the built static pages (`--site ../refocus-hub`) with BeautifulSoup: it uploads images to Sanity and writes documents with deterministic ids (`service-<slug>`, `hub-<slug>`, `page-<slug>`, `person-<key>`, `price-<service>-<n>`). Steps (`--only`, comma-separated): `stubs,settings,people,reviews,services,hubs,pages,blog`. Route stubs are created only if missing. A document that is unpublished in the Studio is re-imported as a draft only, and `hidePage` is kept. Re-running a step replaces the documents it writes, so don't re-run a step whose documents the client has since edited in the Studio (the women's ADHD service has a Studio edit). It needs a Sanity write token (`SANITY_WRITE_TOKEN`, or a proxy that injects one). After an import, run `migration/labels.py`: it gives generic sections and groups readable Studio labels (from their headings and text) where none is set, with key-addressed patches that touch nothing else. After a schema change, run `npx sanity schema validate`, `npx sanity documents validate` and `npx sanity exec migration/unknown-fields.ts --with-user-token` (the last finds stored fields the schema no longer defines, which the Studio shows as "Unknown field found", and references whose weak/strong setting differs from the schema, shown as "Reference strength mismatch"; `migration/weak_links.py` fixes link references). Link references and Related posts are weak, so they can point at unpublished documents.

## Local development

Copy `.env.example` to `.env.local` and fill in the tokens. Behind an HTTPS proxy, Node's fetch needs `NODE_USE_ENV_PROXY=1`.

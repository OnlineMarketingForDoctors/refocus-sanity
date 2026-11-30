"""Import the static Refocus site (OnlineMarketingForDoctors/refocus-hub) into Sanity.

Usage:
  python3 -I migration/migrate.py --site ../refocus-hub [--only settings,people,reviews,stubs,services] [--dry-run]

Reads the generated HTML pages, uploads images to Sanity's asset pipeline and writes documents with
deterministic ids (re-running replaces them). Route stubs are only created if missing, so later
steps (hubs, pages) are never overwritten by an empty stub.
"""
import argparse
import html
import json
import pathlib
import re
import sys

from bs4 import BeautifulSoup

sys.path.insert(0, str(pathlib.Path(__file__).parent))
import sanity_api as api  # noqa: E402
from convert import Ctx, key, text  # noqa: E402

# ------------------------------------------------------------------ inventory (26 routed documents)
HUBS = ['diagnosis-main-page', 'neuroscience-main-page', 'care-main-page', 'learning-page']
SERVICES = {
    # path: (hub, parent, specialty)
    '/diagnosis-main-page/child-adolescent-adhd/': ('diagnosis-main-page', 'diagnosis-main-page', 'Psychiatric'),
    '/diagnosis-main-page/child-adolescent-autism-asd/': ('diagnosis-main-page', 'diagnosis-main-page', 'Psychiatric'),
    '/diagnosis-main-page/combined-adhd-asd/': ('diagnosis-main-page', 'diagnosis-main-page', 'Psychiatric'),
    '/diagnosis-main-page/child-adolescent-psychiatric/': ('diagnosis-main-page', 'diagnosis-main-page', 'Psychiatric'),
    '/adult-adhd-assessment/': ('diagnosis-main-page', None, 'Psychiatric'),
    '/adult-autism-assessment/': ('diagnosis-main-page', None, 'Psychiatric'),
    '/care-main-page/adhd-assessments-for-women-approaching-perimenopause/': ('diagnosis-main-page', 'care-main-page', 'Psychiatric'),
    '/neuroscience-main-page/qeeg-brain-mapping/': ('neuroscience-main-page', 'neuroscience-main-page', 'Neurologic'),
    '/neuroscience-main-page/exomind/': ('neuroscience-main-page', 'neuroscience-main-page', 'Neurologic'),
    '/neuroscience-main-page/neurofeedback/': ('neuroscience-main-page', 'neuroscience-main-page', 'Neurologic'),
    '/neuroscience-main-page/photobiomodulation/': ('neuroscience-main-page', 'neuroscience-main-page', 'Neurologic'),
}
PAGES = {
    # path: (template, parent)
    '/': ('home', None), '/about-us/': ('about', None), '/prices/': ('prices', None), '/contact/': ('contact', None),
    '/free-consultation/': ('standard', None), '/at-home-brain-therapy-2/': ('standard', None), '/neurohormone-clinic/': ('standard', None),
    '/care-main-page/adhd-medication-treatment-pathway/': ('standard', 'care-main-page'),
    '/care-main-page/hrt-treatment-pathway/': ('standard', 'care-main-page'), '/neuro-blog/': ('blogIndex', None),
}
POSTS = ['/can-hormone-therapy-improve-neurodivergent-symptoms/']


def slug_of(path):
    return 'home' if path == '/' else path.strip('/').split('/')[-1]


def doc_id(kind, path):
    return f'{kind}-{slug_of(path)}'


def ref(_id, weak=False):
    r = {'_type': 'reference', '_ref': _id}
    if weak:
        r['_weak'] = True
    return r


def slug(s):
    return {'_type': 'slug', 'current': s}


class Site:
    def __init__(self, root):
        self.root = pathlib.Path(root).resolve()
        self.paths = {f'/{h}/': f'hub-{h}' for h in HUBS}
        self.paths.update({p: doc_id('service', p) for p in SERVICES})
        self.paths.update({p: doc_id('page', p) for p in PAGES})
        self.paths.update({p: doc_id('post', p) for p in POSTS})
        self.menu_labels = {}

    def soup(self, path):
        f = self.root / path.strip('/') / 'index.html' if path != '/' else self.root / 'index.html'
        return BeautifulSoup(f.read_text(), 'lxml')


# ------------------------------------------------------------------ steps
def step_stubs(site, ctx):
    """Create every routed document (title, slug, parent) if it does not exist yet, so links resolve."""
    muts = []
    for path, _id in site.paths.items():
        s = site.soup(path)
        h1 = s.find('h1')
        title = text(h1) if h1 else text(s.find('title')).split('|')[0].strip()
        kind = _id.split('-', 1)[0]
        doc = {'_id': _id, '_type': kind, 'title': title, 'slug': slug(slug_of(path))}
        parent = None
        if kind == 'service':
            parent = SERVICES[path][1]
            doc['hub'] = ref(f'hub-{SERVICES[path][0]}', weak=True)
        elif kind == 'page':
            doc['template'] = PAGES[path][0]
            parent = PAGES[path][1]
        elif kind == 'post':
            doc['publishedAt'] = '2026-01-01T09:00:00Z'
        if parent:
            doc['parent'] = ref(f'hub-{parent}', weak=True)
        muts.append({'createIfNotExists': doc})
    return muts


def nav_from_header(site, ctx):
    s = site.soup('/')
    items = []
    for li in s.select('#main-nav > ul > li'):
        a = li.find('a', recursive=False)
        item = {'_type': 'navItem', '_key': key(), 'link': ctx.link(a['href'], text(a))}
        site.menu_labels.setdefault(a['href'], text(a))
        sub = li.find(class_='sub')
        if sub:
            item['groups'] = []
            for col in sub.select('.sub-col'):
                links = []
                for x in col.select('a'):
                    links.append({**ctx.link(x['href'], text(x)), '_key': key()})
                    site.menu_labels[x['href']] = text(x)
                h = col.find(class_='sub-heading')
                g = {'_type': 'navGroup', '_key': key(), 'links': links}
                if h:
                    g['heading'] = text(h)
                item['groups'].append(g)
            ov = sub.find(class_='sub-overview')
            if ov:
                item['overviewLink'] = ctx.link(ov['href'], text(ov).replace('→', '').strip())
        items.append(item)
    return items


def step_settings(site, ctx):
    s = site.soup('/')
    foot = s.find('footer')
    cols = []
    for col in foot.select('.footer-grid > div')[1:]:
        h = col.find('h3')
        links = col.select('ul.footer-links a')
        if not links:
            continue
        cols.append({'_type': 'footerColumn', '_key': key(), 'heading': text(h), 'links': [{**ctx.link(a['href'], text(a)), '_key': key()} for a in links]})
    contact_col = foot.select('.footer-grid > div')[-1]
    hours = [p for p in contact_col.find_all('p') if not p.find('a')]
    hours_lines = [t.strip() for t in hours[0].get_text('\n').split('\n') if t.strip()] if hours else []
    social = []
    for a in foot.select('.socials a'):
        net = re.search(r'on (\w+)', a.get('aria-label', ''))
        social.append({'_type': 'socialLink', '_key': key(), 'network': net.group(1).lower() if net else 'link', 'url': a['href']})
    contact = site.soup('/contact/')
    iframe = contact.find('iframe')
    disclaimer = foot.select_one('.disclaimer p')
    powered = foot.find('a', class_='powered')
    head = s.find('head')
    cta = s.select_one('.header-actions .btn-primary')
    doc = {
        '_id': 'siteSettings', '_type': 'siteSettings',
        'title': 'Refocus The Brain Hub', 'legalName': 'Refocus The Brain Hub Ltd',
        'logo': ctx.image('/img/logo.webp', 'Refocus The Brain Hub'),
        'logoLight': ctx.image('/img/logo-white.webp', 'Refocus The Brain Hub'),
        'favicon': {k: v for k, v in ctx.image('/favicon.png', '').items() if k != '_type'} | {'_type': 'image'},
        'phone': '0161 470 7093', 'phoneLabel': 'Call us now', 'email': 'hello@refocushub.co.uk',
        'address': {'street': '6 Oxford Place', 'locality': 'Manchester', 'region': 'Greater Manchester', 'postcode': 'M14 5RZ', 'country': 'GB'},
        'openingHoursText': hours_lines,
        'openingHours': ['Mo-Fr 09:00-18:00', 'Sa 10:00-14:00'],
        'mapEmbedUrl': iframe['src'] if iframe else None,
        'mapLink': 'https://maps.app.goo.gl/cz7nrZcHDH2zS1cA6',
        'social': social,
        'headerCta': {'_type': 'cta', 'style': 'primary', 'link': ctx.link(cta['href'], text(cta))},
        'mainNav': nav_from_header(site, ctx),
        'footerColumns': cols,
        'footerBlurb': text(foot.select_one('.footer-grid > div > p')),
        'legalLinks': [{**ctx.link(a['href'], text(a)), '_key': key()} for a in foot.select('.footer-legal a')],
        'disclaimer': [ctx.block(disclaimer)],
        'copyright': '© {year} Refocus The Brain Hub Ltd. All rights reserved.',
        'poweredBy': {'label': text(powered), 'url': powered['href'], 'logo': ctx.image('/img/omd.webp', '')},
        'rating': {'value': 5.0, 'source': 'Google', 'emitSchema': False},
        'regulatorStrip': ctx.image(s.select_one('.regulated img')),
        'defaultSeo': {'_type': 'seo', 'title': text(head.find('title')), 'description': head.find('meta', attrs={'name': 'description'})['content']},
        'titleTemplate': '%s',
    }
    return [{'createOrReplace': {k: v for k, v in doc.items() if v is not None}}]


def load_team(site):
    src = (site.root / 'tools' / 'build_diagnosis.py').read_text()
    block = re.search(r'TEAM = \{(.*?)\n\}', src, re.S).group(1)
    team = {}
    for m in re.finditer(r"'(\w+)': \('([^']*)', '([^']*)', '([^']*)'\)", block):
        team[m.group(1)] = tuple(html.unescape(x) for x in m.groups()[1:])
    return team


def step_people(site, ctx):
    muts = []
    for n, (k, (name, role, creds)) in enumerate(load_team(site).items()):
        doc = {'_id': f'person-{k}', '_type': 'person', 'name': name, 'slug': slug(re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')),
               'role': role, 'credentials': creds, 'order': (n + 1) * 10}
        photo = site.root / 'img' / f'team-{k}.webp'
        if photo.exists():
            doc['photo'] = ctx.image(f'/img/team-{k}.webp', name)
        muts.append({'createOrReplace': doc})
    return muts


def step_reviews(site, ctx):
    s = site.soup('/')
    muts = []
    for n, card in enumerate(s.select('section.reviews .review-card')):
        t = card.find(class_='review-text')
        quote = '\n'.join(x.strip() for x in t.get_text('\n').split('\n')).strip()
        quote = re.sub(r'\n{2,}', '\n\n', quote)
        author = text(card.find(class_='review-name'))
        muts.append({'createOrReplace': {'_id': f'review-{re.sub(r"[^a-z0-9]+", "-", author.lower()).strip("-")}', '_type': 'testimonial',
                                          'author': author, 'quote': quote, 'rating': 5, 'source': 'Google', 'order': (n + 1) * 10}})
    return muts


def seo_of(soup):
    head = soup.find('head')
    d = head.find('meta', attrs={'name': 'description'})
    return {'_type': 'seo', 'title': text(head.find('title')), 'description': d['content'] if d else ''}


def step_services(site, ctx):
    muts = []
    for path, (hub, parent, specialty) in SERVICES.items():
        s = site.soup(path)
        _id = doc_id('service', path)
        ctx.service_id = _id
        before = len(ctx.warnings)
        sections = [x for x in (ctx.section(sec) for sec in s.select('main > section')) if x]
        doc = {
            '_id': _id, '_type': 'service', 'title': text(s.find('h1')), 'slug': slug(slug_of(path)),
            'hub': ref(f'hub-{hub}'), 'medicalSpecialty': specialty, 'sections': sections, 'seo': seo_of(s),
        }
        label = site.menu_labels.get(path)
        if label:
            doc['shortTitle'] = label
        if parent:
            doc['parent'] = ref(f'hub-{parent}')
        muts.append({'createOrReplace': doc})
        for w in ctx.warnings[before:]:
            print(f'  ! {path}: {w}')
    muts = [{'createOrReplace': p} for p in ctx.prices] + muts
    ctx.prices = []
    return muts


def step_routed(site, ctx, kind, paths):
    """Hubs and pages: every top-level block of <main> becomes a section.

    Keeps editor decisions: a document that only exists as a draft (unpublished in the Studio) is
    written to its draft and stays unpublished, and `hidePage` is preserved.
    """
    muts = []
    for path in paths:
        s = site.soup(path)
        _id = site.paths[path]
        existing = api.query('{"pub": *[_id == $id][0]{hidePage}, "draft": defined(*[_id == $d][0]._id)}', {'id': _id, 'd': f'drafts.{_id}'})
        before = len(ctx.warnings)
        ctx.service_id = _id
        ctx.page_dir = site.root / path.strip('/') if path != '/' else site.root
        blocks = s.select('main > *') + s.select('body > dialog')  # dialogs (About profile) sit after <main>
        sections = [x for x in (ctx.section(sec) for sec in blocks) if x]
        h1 = s.find('h1')
        doc = {'_id': _id, '_type': kind, 'title': text(h1) if h1 else text(s.find('title')).split('|')[0].strip(),
               'slug': slug(slug_of(path)), 'sections': sections, 'seo': seo_of(s)}
        if kind == 'page':
            doc['template'], parent = PAGES[path]
        else:
            parent = None
        if parent:
            doc['parent'] = ref(f'hub-{parent}')
        label = site.menu_labels.get(path)
        if label:
            doc['shortTitle'] = label
        if (existing['pub'] or {}).get('hidePage'):
            doc['hidePage'] = True
        if existing['pub'] is None and existing['draft']:
            doc['_id'] = f'drafts.{_id}'
            print(f'  {path}: unpublished in the Studio, written as a draft only')
        muts.append({'createOrReplace': doc})
        for w in ctx.warnings[before:]:
            print(f'  ! {path}: {w}')
    muts = [{'createOrReplace': p} for p in ctx.prices] + muts
    ctx.prices = []
    return muts


def step_hubs(site, ctx):
    return step_routed(site, ctx, 'hub', [f'/{h}/' for h in HUBS if h != 'learning-page'])


def step_pages(site, ctx):
    return step_routed(site, ctx, 'page', [p for p in PAGES if p != '/neuro-blog/'])


def post_body(ctx, nodes):
    """Article body (static ar-body) -> postBody Portable Text."""
    out = []
    for el in nodes:
        if not getattr(el, 'name', None):
            continue
        c = el.get('class') or []
        if el.name == 'p':
            out.append(ctx.block(el, 'lead' if 'ar-lede' in c else 'normal'))
        elif el.name in ('h2', 'h3', 'h4'):
            out.append(ctx.block(el, el.name))
        elif el.name in ('ul', 'ol'):
            li = 'check' if 'check-list' in c else ('number' if el.name == 'ol' else 'bullet')
            out += [ctx.block(x, 'normal', li) for x in el.find_all('li', recursive=False)]
        elif 'ar-takeaways' in c:
            out.append({'_type': 'keyTakeaways', '_key': key(), 'label': text(el.find(class_='ar-k')), 'items': [text(x) for x in el.find_all('li')]})
        elif 'ar-cards' in c:
            cols = next((int(x.rsplit('-', 1)[1]) for x in c if re.match(r'ar-cards-\d', x)), 2)
            cards = []
            for card in el.find_all('article', recursive=False):
                use = card.select_one('.ico use')
                h = card.find(['h3', 'h4'])
                item = {'_type': 'inlineCard', '_key': key(), 'title': text(h), 'body': [ctx.block(x) for x in card.find_all('p', recursive=False)]}
                if use:
                    item['icon'] = use['href'].lstrip('#')
                if h is not None and h.name != 'h3':
                    item['headingLevel'] = h.name
                cards.append(item)
            out.append({'_type': 'inlineCards', '_key': key(), 'columns': cols, 'cards': cards})
        elif el.name == 'figure':
            img = ctx.image(el.find('img'))
            cap = el.find('figcaption')
            if cap:
                img['caption'] = text(cap)
            img.pop('className', None)
            out.append({**img, '_key': key()})
        elif 'ar-cta' in c:
            plain = [x for x in el.find_all('p', recursive=False) if not x.get('class')]
            out.append({'_type': 'ctaBox', '_key': key(), 'eyebrow': text(el.find(class_='kicker')), 'title': text(el.find(class_='ar-cta-t')),
                        'body': text(plain[0]) if plain else '', 'ctas': [ctx.cta(a) for a in el.select('.btn-row a')]})
        elif 'ar-callout' in c:
            out.append({'_type': 'callout', '_key': key(), 'tone': 'info', 'label': text(el.find(class_='ar-k')),
                        'body': [ctx.block(x) for x in el.find_all('p', recursive=False) if 'ar-k' not in (x.get('class') or [])]})
        elif el.name == 'blockquote':
            out.append({'_type': 'pullQuote', '_key': key(), 'text': text(el)})
        elif el.name == 'footer':
            continue  # disclaimer and share links come from Site settings
        else:
            ctx.warnings.append(f'unhandled article block <{el.name} class="{" ".join(c)}">')
    return out


def step_blog(site, ctx):
    from bs4 import Tag
    muts = []
    index = site.soup('/neuro-blog/')
    # categories, in filter order
    cats = [b['data-filter'] for b in index.select('.bl-filter button') if b['data-filter'] != 'All']
    for card in index.select('[data-cat]'):
        if card['data-cat'] not in cats:
            cats.append(card['data-cat'])
    cat_id = {c: f"category-{re.sub(r'[^a-z0-9]+', '-', c.lower()).strip('-')}" for c in cats}
    for n, c in enumerate(cats):
        muts.append({'createOrReplace': {'_id': cat_id[c], '_type': 'category', 'title': c, 'slug': slug(cat_id[c][9:]), 'order': (n + 1) * 10}})
    # posts, from the index cards
    post_ids = {}
    ctx.page_dir = site.root / 'neuro-blog'
    for card in index.select('article.bl-feature, article.bl-card'):
        a = card.select_one('h2 a, h3 a')
        href = a['href']
        sl = href.rstrip('/').split('/')[-1]
        pid = f'post-{sl}'
        if pid in {m['createOrReplace']['_id'] for m in muts}:
            continue
        post_ids[href] = pid
        doc = {'_id': pid, '_type': 'post', 'title': text(a), 'slug': slug(sl), 'excerpt': text(card.select_one('.bl-body > p')),
               'publishedAt': card.find('time')['datetime'] + 'T09:00:00Z', 'categories': [{'_type': 'reference', '_ref': cat_id[card['data-cat']], '_key': key()}],
               'authorLabel': 'By the Refocus team'}
        img = ctx.image(card.select_one('.bl-img img'))
        if img:
            img.pop('className', None)
            doc['coverImage'] = img
        if href.startswith('http'):
            doc['externalUrl'] = href
        muts.append({'createOrReplace': doc})
    # the locally built article(s): full content
    for m in list(muts):
        d = m.get('createOrReplace')
        if not d or d['_type'] != 'post' or d.get('externalUrl'):
            continue
        path = f"/{d['slug']['current']}/"
        art = site.soup(path)
        ctx.page_dir = site.root / d['slug']['current']
        hero = art.select_one('section.pg-hero')
        hi = hero.find('img', class_='pg-hero-img')
        d['subtitle'] = text(hero.find(class_='pg-hero-sub'))
        d['heroImage'] = {k: v for k, v in ctx.image(hi).items() if k not in ('className', 'attrs')}
        pos = re.search(r'object-position:\s*([^;]+)', hi.get('style', ''))
        if pos:
            d['heroImagePosition'] = pos.group(1).strip()
        times = art.select('.ar-dates time')
        if len(times) > 1:
            d['updatedAt'] = times[1]['datetime'] + 'T09:00:00Z'
        by = art.select_one('.ar-dates span')
        if by:
            d['authorLabel'] = text(by)
        before = len(ctx.warnings)
        d['body'] = post_body(ctx, art.select_one('article.ar-body').children)
        d['related'] = [{'_type': 'reference', '_ref': post_ids[x['href']], '_key': key(), '_weak': True}
                        for x in art.select('section.ar-related .bl-card h3 a') if x['href'] in post_ids]
        d['seo'] = seo_of(art)
        for w in ctx.warnings[before:]:
            print(f'  ! {path}: {w}')
        # shared article furniture -> Site settings (patched, so other settings are untouched)
        promo = art.select_one('aside.ar-promo')
        pbody = promo.select_one('.ar-promo-body')
        rest = [k for k in pbody.children if isinstance(k, Tag) and not set(k.get('class') or []) & {'ar-k', 'ar-promo-t'}]
        rel = art.select_one('section.ar-related .split-head')
        rel_link = rel.find('a', recursive=False)
        settings = {
            'postHeroCtas': [ctx.cta(x) for x in hero.select('.btn-row a')],
            'postPromo': {'image': {k: v for k, v in ctx.image(promo.find('img')).items() if k not in ('className',)}, 'eyebrow': text(pbody.find(class_='ar-k')),
                          'title': text(pbody.find(class_='ar-promo-t')), 'body': ctx.flow(rest, False)},
            'postDisclaimer': [ctx.block(art.select_one('.ar-disclaimer'))],
            'postShowShare': bool(art.select_one('.ar-share')),
            'postRelatedHeading': {'eyebrow': text(rel.find(class_='kicker')), 'heading': text(rel.find('h2')),
                                   'link': ctx.link(rel_link['href'], text(rel_link)) if rel_link else None},
            'postSections': [ctx.section(x) for x in art.select('main > section.pg-news, main > section.closing')],
        }
        muts.append({'patch': {'id': 'siteSettings', 'set': settings}})
    # the blog index page
    ctx.page_dir = site.root / 'neuro-blog'
    secs = []
    for sec in index.select('main > *'):
        c = sec.get('class') or []
        if 'bl-featured-sec' in c:
            pill = sec.select_one('.pill')
            btn = sec.select_one('.bl-body > a.btn')
            secs.append({'_type': 'postFeedSection', '_key': key(), 'variant': 'featured', 'source': 'latest', 'anchorId': sec.get('id'),
                         'pill': text(pill) if pill else None, 'cardCta': text(btn) if btn else None})
        elif 'bl-list' in c:
            head = sec.select_one('.split-head > div')
            b = ctx.base(sec)
            empty = sec.select_one('.bl-empty')
            secs.append({'_type': 'postFeedSection', '_key': key(), 'variant': 'grid', 'source': 'latest', 'skip': 1, 'showFilter': True, 'count': 0,
                         'eyebrow': text(head.find(class_='kicker')), 'heading': text(head.find('h2')), 'decoration': b.get('decoration'), 'decorationTop': b.get('decorationTop'),
                         'emptyText': empty.find(string=True, recursive=False).strip() if empty else None})
        else:
            secs.append(ctx.section(sec))
    page = {'_id': 'page-neuro-blog', '_type': 'page', 'title': text(index.find('h1')), 'slug': slug('neuro-blog'), 'template': 'blogIndex',
            'shortTitle': site.menu_labels.get('/neuro-blog/'), 'sections': [x for x in secs if x], 'seo': seo_of(index)}
    muts.append({'createOrReplace': {k: v for k, v in page.items() if v is not None}})
    # the learning hub
    hubsoup = site.soup('/learning-page/')
    ctx.page_dir = site.root / 'learning-page'
    secs = []
    for sec in hubsoup.select('main > *'):
        if 'ln-latest' in (sec.get('class') or []):
            head = sec.select_one('.split-head > div')
            btn = sec.select_one('.split-head > a')
            secs.append({'_type': 'postFeedSection', '_key': key(), 'variant': 'latest', 'source': 'latest', 'anchorId': sec.get('id'),
                         'count': len(sec.select('.bl-card')), 'eyebrow': text(head.find(class_='kicker')), 'heading': text(head.find('h2')),
                         'ctas': [ctx.cta(btn)] if btn else []})
        else:
            secs.append(ctx.section(sec))
    hub = {'_id': 'hub-learning-page', '_type': 'hub', 'title': text(hubsoup.find('h1')), 'slug': slug('learning-page'),
           'shortTitle': site.menu_labels.get('/learning-page/'), 'sections': [x for x in secs if x], 'seo': seo_of(hubsoup)}
    muts.append({'createOrReplace': {k: v for k, v in hub.items() if v is not None}})
    for p in ctx.prices:
        muts.insert(0, {'createOrReplace': p})
    ctx.prices = []
    return muts


STEPS = {'stubs': step_stubs, 'settings': step_settings, 'people': step_people, 'reviews': step_reviews, 'services': step_services,
         'hubs': step_hubs, 'pages': step_pages, 'blog': step_blog}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--site', default=str(pathlib.Path(__file__).resolve().parents[2] / 'refocus-hub'))
    ap.add_argument('--only', required=True, help='comma-separated steps: ' + ','.join(STEPS))
    ap.add_argument('--dry-run', action='store_true')
    ap.add_argument('--dump', action='store_true', help='write mutations to migration/out/*.json')
    args = ap.parse_args()
    site = Site(args.site)
    people = {name: f'person-{k}' for k, (name, _, _) in load_team(site).items()}
    ctx = Ctx(site.root, api.upload, site.paths, people)
    nav_from_header(site, ctx)  # fills menu labels used as short titles
    for name in args.only.split(','):
        muts = STEPS[name](site, ctx)
        if args.dump:
            (api.OUT / f'{name}.json').write_text(json.dumps(muts, indent=1, ensure_ascii=False))
        api.mutate(muts, dry_run=args.dry_run)
        print(f'{name}: {len(muts)} mutations{" (dry run)" if args.dry_run else ""}')
    unknown = sorted({w for w in ctx.warnings if 'unknown internal link' in w})
    if unknown:
        print('Unknown internal links:', *unknown, sep='\n  ')


if __name__ == '__main__':
    main()

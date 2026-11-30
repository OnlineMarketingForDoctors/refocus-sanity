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


STEPS = {'stubs': step_stubs, 'settings': step_settings, 'people': step_people, 'reviews': step_reviews, 'services': step_services,
         'hubs': step_hubs, 'pages': step_pages}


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

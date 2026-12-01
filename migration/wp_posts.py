"""Import blog article bodies from the live WordPress site (https://refocushub.co.uk) into Sanity.

Usage: python3 -I migration/wp_posts.py [--dry-run] [--only slug,slug]

For each live post whose Sanity `post` has no body yet: converts the WordPress content to the
article body (Portable Text: paragraphs, H2–H4, lists, links, tables), sets the hero image from the
featured image when it is large enough, the updated date, SEO and related posts, and clears
`externalUrl` so the card links to the new page. Existing fields (title, excerpt, card image,
category, publish date) are kept, and posts that already have a body are skipped.
"""
import argparse
import pathlib
import re
import sys
import tempfile

import requests
from bs4 import BeautifulSoup, NavigableString, Tag

sys.path.insert(0, str(pathlib.Path(__file__).parent))
import sanity_api as api  # noqa: E402
from convert import Ctx, key, text  # noqa: E402

WP = 'https://refocushub.co.uk/wp-json/wp/v2'
HOST = re.compile(r'^https?://(www\.)?refocushub\.co\.uk', re.I)
MIN_HERO_WIDTH = 1200
web = requests.Session()  # separate from the Sanity session: never send the Sanity token here
web.verify = api.CA
web.headers['User-Agent'] = 'refocus-migration'

PATH = '''select(_type == "page" && slug.current == "home" => "/", defined(parent) => "/" + parent->slug.current + "/" + slug.current + "/", "/" + slug.current + "/")'''


def clean(html):
    """Strip the Google-Docs styling WordPress kept: spans, inline styles; normalise b/i and links."""
    soup = BeautifulSoup(html, 'html.parser')
    for t in soup.find_all(['span', 'font']):
        t.unwrap()
    for t in soup.find_all(True):
        for a in list(t.attrs):
            if a in ('style', 'aria-level', 'dir', 'data-sheets-value', 'data-sheets-userformat') or a.startswith('data-'):
                del t[a]
        if t.name == 'b':
            t.name = 'strong'
        if t.name == 'i':
            t.name = 'em'
        if t.name == 'a' and t.get('href'):
            t['href'] = HOST.sub('', t['href']) or '/'
    return soup


def is_empty(el):
    return not el.get_text().replace('\xa0', ' ').strip() and not el.find(['img', 'table'])


def cell_body(ctx, td):
    out = []
    for ch in td.children:
        if isinstance(ch, NavigableString):
            if ch.strip():
                holder = BeautifulSoup('<p></p>', 'html.parser').p
                holder.append(str(ch))
                out.append(ctx.block(holder))
        elif ch.name in ('ul', 'ol'):
            for li in ch.find_all('li', recursive=False):
                out.append(ctx.block(li, 'normal', 'bullet' if ch.name == 'ul' else 'number'))
        elif ch.name == 'p' or ch.name in ('strong', 'em', 'a'):
            if not is_empty(ch):
                out.append(ctx.block(ch))
        elif not is_empty(ch):
            out.append(ctx.block(ch))
    if not out:  # plain text cell
        out.append(ctx.block(td))
    return out


def table_block(ctx, table):
    rows = []
    for tr in table.find_all('tr'):
        cells = [{'_type': 'tableCell', '_key': key(), 'body': cell_body(ctx, td)} for td in tr.find_all(['td', 'th'], recursive=False)]
        rows.append({'_type': 'tableRow2', '_key': key(), 'cells': cells})
    first = table.find('tr')
    header = bool(first and (first.find('th') or all(
        td.find('strong') and text(td.find('strong')) == text(td) for td in first.find_all(['td', 'th'], recursive=False))))
    out = {'_type': 'articleTable', '_key': key(), 'headerRow': header, 'rows': rows}
    cap = table.find_parent('figure').find('figcaption') if table.find_parent('figure') else None
    if cap:
        out['caption'] = text(cap)
    return out


def convert_body(ctx, soup, title, warnings):
    out = []
    lead_done = [False]

    def walk(nodes):
        for el in nodes:
            if isinstance(el, NavigableString):
                if el.strip():
                    warnings.append(f'stray text: {el.strip()[:50]}')
                continue
            if not isinstance(el, Tag):
                continue
            n = el.name
            if n in ('div', 'section', 'article') or (n == 'figure' and not el.find('table')):
                walk(el.children)
            elif n == 'figure' or n == 'table':
                t = el if n == 'table' else el.find('table')
                out.append(table_block(ctx, t))
            elif n == 'p':
                if is_empty(el):
                    continue
                out.append(ctx.block(el, 'normal' if lead_done[0] else 'lead'))
                lead_done[0] = True
            elif n in ('h1', 'h2', 'h3', 'h4', 'h5', 'h6'):
                if is_empty(el) or (n == 'h1' and text(el).lower() == title.lower()):
                    continue
                style = {'h1': 'h2', 'h5': 'h4', 'h6': 'h4'}.get(n, n)
                out.append(ctx.block(el, style))
            elif n in ('ul', 'ol'):
                for li in el.find_all('li', recursive=False):
                    if not is_empty(li):
                        out.append(ctx.block(li, 'normal', 'bullet' if n == 'ul' else 'number'))
            elif n == 'blockquote':
                out.append({'_type': 'pullQuote', '_key': key(), 'text': text(el)})
            elif n in ('hr', 'br', 'script', 'style'):
                continue
            else:
                warnings.append(f'unhandled <{n}>: {text(el)[:50]}')
    walk(soup.children)
    return out


def seo_description(body):
    first = next((b for b in body if b.get('_type') == 'block' and b.get('style') in ('lead', 'normal')), None)
    t = ''.join(c.get('text', '') for c in (first or {}).get('children', []))
    t = re.sub(r'\s+', ' ', t).strip()
    if len(t) <= 158:
        return t
    cut = t[:155].rsplit(' ', 1)[0].rstrip(',;:')
    return cut + '…'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--dry-run', action='store_true')
    ap.add_argument('--only', default='')
    args = ap.parse_args()
    only = {s for s in args.only.split(',') if s}

    wp_posts = web.get(f'{WP}/posts', params={'per_page': 100, '_fields': 'id,slug,date,modified,title,content,featured_media'}, timeout=60).json()
    media_ids = ','.join(str(p['featured_media']) for p in wp_posts if p['featured_media'])
    media = {m['id']: m for m in web.get(f'{WP}/media', params={'include': media_ids, 'per_page': 100, '_fields': 'id,source_url,alt_text'}, timeout=60).json()}

    sanity_posts = {d['slug']: d for d in api.query('*[_type == "post"]{_id, title, "slug": slug.current, "hasBody": defined(body), publishedAt, "cat": categories[0]._ref}')}
    routes = api.query(f'*[_type in ["page", "hub", "service", "post"] && defined(slug.current)]{{_id, "path": {PATH}}}')
    paths = {r['path']: r['_id'] for r in routes}
    ctx = Ctx(None, api.upload, paths, {})

    from PIL import Image
    muts = []
    for wp in wp_posts:
        slug = wp['slug']
        doc = sanity_posts.get(slug)
        if only and slug not in only:
            continue
        if not doc:
            print(f'- {slug}: no matching Sanity post, skipped')
            continue
        if doc['hasBody']:
            print(f'- {slug}: already has a body, skipped')
            continue
        warnings = []
        before = len(ctx.warnings)
        body = convert_body(ctx, clean(wp['content']['rendered']), doc['title'], warnings)
        warnings += ctx.warnings[before:]
        sets = {'body': body, 'updatedAt': wp['modified'][:19] + 'Z' if wp['modified'][:10] != wp['date'][:10] else None,
                'seo': {'_type': 'seo', 'title': f"{doc['title']} | Refocus" if len(doc['title']) <= 58 else doc['title'], 'description': seo_description(body)}}
        sets = {k: v for k, v in sets.items() if v is not None}
        m = media.get(wp['featured_media'])
        if m:
            tmp = pathlib.Path(tempfile.mkdtemp()) / m['source_url'].split('/')[-1]
            tmp.write_bytes(web.get(m['source_url'], timeout=120).content)
            width = Image.open(tmp).size[0]
            if 'screenshot' in m['source_url'].lower():
                warnings.append('featured image is a screenshot (baked-in frame): hero falls back to the card image')
            elif width >= MIN_HERO_WIDTH:
                img = {'_type': 'imageWithAlt', 'asset': {'_type': 'reference', '_ref': api.upload(tmp)}}
                if m.get('alt_text'):
                    img['alt'] = m['alt_text']
                sets['heroImage'] = img
                sets['heroImagePosition'] = 'center center'
            else:
                warnings.append(f'featured image only {width}px wide: hero falls back to the card image')
        # related: same category first, newest first
        others = sorted((p for s, p in sanity_posts.items() if s != slug), key=lambda p: p['publishedAt'] or '', reverse=True)
        rel = [p for p in others if p['cat'] == doc['cat']][:3]
        rel += [p for p in others if p not in rel][:3 - len(rel)]
        sets['related'] = [{'_type': 'reference', '_ref': p['_id'], '_key': key(), '_weak': True} for p in rel]
        muts.append({'patch': {'id': doc['_id'], 'set': sets, 'unset': ['externalUrl']}})
        kinds = {}
        for b in body:
            k = b.get('listItem') or b.get('style') or b['_type']
            kinds[k] = kinds.get(k, 0) + 1
        print(f'+ {slug}: {len(body)} blocks {kinds}')
        for w in warnings:
            print(f'    ! {w}')
    api.mutate(muts, dry_run=args.dry_run)
    print(f'{len(muts)} posts {"checked (dry run)" if args.dry_run else "imported"}')


if __name__ == '__main__':
    main()

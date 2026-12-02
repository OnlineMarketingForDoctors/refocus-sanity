"""Turn absolute refocushub.co.uk links into internal links, and blog topic links into category links.

Usage: python3 -I migration/relative_links.py [--dry-run]

- href "https://refocushub.co.uk/<path>" -> internal link to the document at <path> (when it exists)
- internal link to the Neuro Blog with ?topic=<Category> -> internal link to that category page
Patches only the top-level fields that change, guarded by ifRevisionID.
"""
import argparse
import copy
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).parent))
import sanity_api as api  # noqa: E402

HOST = re.compile(r'^https?://(www\.)?refocushub\.co\.uk', re.I)
PATH = '''select(_type == "page" && slug.current == "home" => "/", _type == "category" => "/category/" + slug.current + "/",
  defined(parent) => "/" + parent->slug.current + "/" + slug.current + "/", "/" + slug.current + "/")'''


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--dry-run', action='store_true')
    args = ap.parse_args()
    routes = {r['path']: r['_id'] for r in api.query(f'*[_type in ["page","hub","service","post","category"] && defined(slug.current)]{{_id, "path": {PATH}}}')}
    cats = {c['title'].lower(): c['_id'] for c in api.query('*[_type == "category"]{_id, title}')}
    missing = set()

    def fix(o):
        n = 0
        if isinstance(o, list):
            return sum(fix(x) for x in o)
        if not isinstance(o, dict):
            return 0
        href = o.get('href')
        if isinstance(href, str) and HOST.match(href) and (o.get('kind') in (None, 'external', 'internal') or o.get('_type') == 'link'):
            rest = HOST.sub('', href) or '/'
            path, _, anchor = rest.partition('#')
            path, _, query = path.partition('?')
            path = path if path.endswith('/') else path + '/'
            target = routes.get(path)
            if target:
                o.pop('href', None)
                o.pop('openInNewTab', None)
                o.update(kind='internal', internal={'_type': 'reference', '_ref': target, '_weak': True})
                if anchor:
                    o['anchor'] = anchor
                if query:
                    o['query'] = query
                n += 1
            else:
                o['href'] = rest  # still relative, never the old domain
                missing.add(path)
                n += 1
        ref = (o.get('internal') or {}).get('_ref')
        m = re.fullmatch(r'topic=([^&]+)', o.get('query') or '')
        if ref == 'page-neuro-blog' and m and m.group(1).replace('+', ' ').lower() in cats:
            o['internal'] = {'_type': 'reference', '_ref': cats[m.group(1).replace('+', ' ').lower()], '_weak': True}
            o.pop('query')
            n += 1
        for k, v in o.items():
            if isinstance(v, (list, dict)):
                n += fix(v)
        return n

    muts = []
    for d in api.query('*[!(_type match "sanity.*") && !(_type match "system.*")]'):
        sets, total = {}, 0
        for field, value in d.items():
            if field.startswith('_') or not isinstance(value, (list, dict)):
                continue
            new = copy.deepcopy(value)
            n = fix(new)
            if n:
                sets[field] = new
                total += n
        if sets:
            muts.append({'patch': {'id': d['_id'], 'ifRevisionID': d['_rev'], 'set': sets}})
            print(f"{d['_id']}: {total} links")
    api.mutate(muts, dry_run=args.dry_run)
    if missing:
        print('No page for (kept as relative links):', sorted(missing))
    print(f'{len(muts)} documents {"checked (dry run)" if args.dry_run else "updated"}')


if __name__ == '__main__':
    main()

"""Give generic sections and groups readable Studio labels (only where a label is missing).

Usage: python3 -I migration/labels.py [--dry-run]

Writes key-addressed patches (`sections[_key=="…"].body[_key=="…"].label`), so no other field of a
document is touched, including edits made in the Studio since the import.
"""
import argparse
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).parent))
import sanity_api as api  # noqa: E402

SKIP = {'section', 'dx', 'wrap', 'on-dark', 'is-reverse'}
# CSS abbreviations -> words editors recognise
WORDS = {'svc': 'service', 'ben': 'benefits', 'q': 'question', 'cd': 'countdown', 'ico': 'icon', 'img': 'image', 'k': 'label',
         'cta': 'call to action', 'prod': 'product', 'res': 'resources', 'dur': 'duration', 'inc': 'included', 'cols3': 'three columns',
         'cols': 'columns', 'lb': 'lightbox', 't': 'title', 'p': 'price', 'pc': 'price card', 'nav': 'navigation', 'btn': 'button', 'ln': 'learning'}
PHRASES = {'sr only': 'hidden heading (screen readers)', 'split head': 'heading row', 'pm': 'plus/minus icon', 'help': 'help box'}


def humanize(cls):
    first = next((c for c in str(cls or '').split() if c not in SKIP), '')
    words = re.sub(r'^(ab|dx|nc|pr|ct|ah|ln|bl|fc|ar|pg)-', '', first).replace('-', ' ').strip()
    words = ' '.join(WORDS.get(w, w) for w in words.split())
    words = PHRASES.get(words, words)
    return words[:1].upper() + words[1:]


def text_of(node, limit=60):
    """First readable text inside a node."""
    found = []

    def walk(o):
        if found:
            return
        if isinstance(o, list):
            for x in o:
                walk(x)
        elif isinstance(o, dict):
            if o.get('_type') == 'span' and o.get('text', '').strip():
                found.append(o['text'].strip())
                return
            if o.get('_type') == 'group' and (o.get('text') or '').strip():
                found.append(o['text'].strip())
                return
            for k in ('body', 'children', 'copy', 'media', 'items'):
                if k in o:
                    walk(o[k])
    walk(node)
    t = re.sub(r'\s+', ' ', found[0]) if found else ''
    return t if len(t) <= limit else t[:limit - 1].rstrip() + '…'


def heading_of(node):
    """Text of the first heading (h1–h3 group, or H2/H3/kicker block) inside a node."""
    order = []

    def walk(o):
        if isinstance(o, list):
            for x in o:
                walk(x)
        elif isinstance(o, dict):
            if o.get('_type') == 'group' and o.get('tag') in ('h1', 'h2', 'h3'):
                order.append((int(o['tag'][1]), text_of(o)))
            elif o.get('_type') == 'block' and o.get('style') in ('h2', 'h3', 'subhead'):
                order.append((2 if o['style'] == 'h2' else 3, text_of(o)))
            for k in ('body', 'copy', 'media'):
                if k in o:
                    walk(o[k])
    walk(node)
    order = [x for x in order if x[1]]
    return min(order, key=lambda x: x[0])[1] if order else ''


def collect(doc):
    sets = {}

    def walk_groups(arr, path):
        for item in arr or []:
            if not isinstance(item, dict) or '_key' not in item:
                continue
            p = f'{path}[_key=="{item["_key"]}"]'
            if item.get('_type') == 'group' and not item.get('label'):
                style = humanize(item.get('className'))
                snip = text_of(item) if item.get('tag') not in ('svg', 'img', 'input', 'source') else ''
                label = ': '.join(x for x in (style, snip) if x)
                if label:
                    sets[f'{p}.label'] = label
            for k in ('body', 'copy', 'media'):
                if isinstance(item.get(k), list):
                    walk_groups(item[k], f'{p}.{k}')

    for field in ('sections', 'postSections'):
        for sec in doc.get(field) or []:
            p = f'{field}[_key=="{sec["_key"]}"]'
            if sec.get('_type') == 'richTextSection' and not sec.get('label') and not sec.get('heading'):
                label = heading_of(sec.get('body')) or humanize(sec.get('baseClass') or sec.get('layoutClass'))
                if label:
                    sets[f'{p}.label'] = label
            for k in ('body', 'background'):
                walk_groups(sec.get(k), f'{p}.{k}')
    return sets


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--dry-run', action='store_true')
    args = ap.parse_args()
    docs = api.query('*[_type in ["page", "hub", "service", "post", "siteSettings"]]')
    muts = []
    for d in docs:
        sets = collect(d)
        if sets:
            muts.append({'patch': {'id': d['_id'], 'set': sets}})
            sample = list(sets.values())[:4]
            print(f"{d['_id']}: {len(sets)} labels, e.g. {sample}")
    api.mutate(muts, dry_run=args.dry_run)
    print(f'{len(muts)} documents patched{" (dry run)" if args.dry_run else ""}')


if __name__ == '__main__':
    main()

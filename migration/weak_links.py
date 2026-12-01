"""Make every internal-link reference weak, as the `link` schema defines it.

Usage: python3 -I migration/weak_links.py [--dry-run]

Early imports stored some link references as strong; the Studio then shows "Reference strength
mismatch". Each changed document gets a patch of only the top-level fields that changed, guarded by
`ifRevisionID`, so nothing edited in the Studio in the meantime can be overwritten.
"""
import argparse
import copy
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).parent))
import sanity_api as api  # noqa: E402


def fix(node):
    changed = 0
    if isinstance(node, list):
        for x in node:
            changed += fix(x)
    elif isinstance(node, dict):
        ref = node.get('internal')
        if isinstance(ref, dict) and ref.get('_ref') and not ref.get('_weak'):
            ref['_weak'] = True
            changed += 1
        for k, v in node.items():
            if not k.startswith('_') or k == '_weak':
                changed += fix(v) if isinstance(v, (list, dict)) else 0
    return changed


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--dry-run', action='store_true')
    args = ap.parse_args()
    docs = api.query('*[!(_type match "sanity.*") && !(_type match "system.*")]')
    muts = []
    for d in docs:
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
            print(f"{d['_id']}: {total} link references made weak ({', '.join(sets)})")
    api.mutate(muts, dry_run=args.dry_run)
    print(f'{len(muts)} documents {"checked (dry run)" if args.dry_run else "updated"}')


if __name__ == '__main__':
    main()

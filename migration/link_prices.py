"""Make every price on the site come from the Prices documents (priceItem). Owner request, December 2026.

1. Adult autism: offer prices (owner decision); new Prices for the adult combined ADHD + ASD assessment and the
   two at-home helmets, which had no Price document.
2. Prices page: each price-card option (a `pc-opt` group with typed amounts) becomes a `priceOption` block that
   references its Price. Label and button are kept; the amounts are checked against the Price before replacing.
3. Amounts in running text (offer line, FAQ, Diagnosis hub, at-home page, service pages) get a "Price from Prices"
   mark (`priceLink`), so the site shows the Price's current amount.

Run with --apply to write; without it, prints what it would do. Safe to re-run: options and marks already linked
are skipped. Each document is patched with ifRevisionID.
"""
import copy
import re
import sys
import uuid

sys.path.insert(0, __file__.rsplit('/', 1)[0])
import sanity_api as A  # noqa: E402

APPLY = '--apply' in sys.argv
key = lambda: uuid.uuid4().hex[:12]  # noqa: E731
ref = lambda i: {'_type': 'reference', '_ref': i}  # noqa: E731
P = 'price-service-'

NEW_ITEMS = [
    {'_id': 'price-adult-combined-adhd-asd-1', 'name': 'Virtual ADHD + ASD assessment (adults)', 'price': 1700, 'wasPrice': 1900},
    {'_id': 'price-adult-combined-adhd-asd-2', 'name': 'Face-to-face ADHD + ASD assessment (adults)', 'price': 2000, 'wasPrice': 2200},
    {'_id': 'price-at-home-core-810', 'name': 'Refocus CORE 810 tPBM helmet, for personal home use', 'price': 1490},
    {'_id': 'price-at-home-deep-1070', 'name': 'Refocus DEEP 1070 tPBM helmet, for personal home use', 'price': 1690},
]
UPDATES = {  # owner decision: adult autism has the same offer as the Prices page showed
    P + 'adult-autism-assessment-1': {'price': 1300, 'wasPrice': 1500},
    P + 'adult-autism-assessment-2': {'price': 1500, 'wasPrice': 1800},
}

# Price card title on the Prices page → the Price of each option, in order.
CARDS = {
    'Child & Adolescent ADHD Assessments': [P + 'child-adolescent-adhd-1', P + 'child-adolescent-adhd-2'],
    'Child & Adolescent Autism (ASD) Assessments': [P + 'child-adolescent-autism-asd-1', P + 'child-adolescent-autism-asd-2'],
    'Combined ADHD + ASD Assessments': [P + 'combined-adhd-asd-1', P + 'combined-adhd-asd-2'],
    'Child & Adolescent Psychiatric Assessments': [P + 'child-adolescent-psychiatric-1'],
    'Adult ADHD Assessments': [P + 'adult-adhd-assessment-1', P + 'adult-adhd-assessment-2'],
    'Adult Autism (ASD) Assessments': [P + 'adult-autism-assessment-1', P + 'adult-autism-assessment-2'],
    'Adult Combined ADHD + ASD Assessments': ['price-adult-combined-adhd-asd-1', 'price-adult-combined-adhd-asd-2'],
    'Women’s ADHD & Perimenopause Pathway': [P + 'adhd-assessments-for-women-approaching-perimenopause-1', P + 'adhd-assessments-for-women-approaching-perimenopause-2'],
    'Brain Mapping': [P + 'qeeg-brain-mapping-1'],
    'Neuromodulation': [P + 'exomind-1', P + 'exomind-2'],
    'Brain Training': [P + 'neurofeedback-1', P + 'neurofeedback-2'],
    'Neuro-biological Support': [P + 'photobiomodulation-1', P + 'photobiomodulation-2'],
    'At-Home Brain Therapy': ['price-at-home-core-810', 'price-at-home-deep-1070'],
}

QEEG2 = P + 'qeeg-brain-mapping-2'
# (document, text the block contains, amount, nth occurrence in that block, Price, show)
MARKS = [
    ('page-prices', 'any Refocus service £350', '£350', 0, QEEG2, 'wasPrice'),
    ('page-prices', 'any Refocus service £350', '£200', 0, QEEG2, 'price'),
    ('page-prices', 'Also £200 if you go on', '£200', 0, QEEG2, 'price'),
    ('page-prices', 'on a 6-session Exomind course', '£800', 0, P + 'exomind-2', 'saving'),
    ('page-prices', 'costs £200 instead of £350', '£200', 0, QEEG2, 'price'),
    ('page-prices', 'costs £200 instead of £350', '£350', 0, QEEG2, 'wasPrice'),
    ('hub-diagnosis-main-page', 'Assessments from £890', '£890', 0, P + 'child-adolescent-adhd-1', 'wasPrice'),
    ('hub-diagnosis-main-page', 'Assessments from £1,500', '£1,500', 0, P + 'child-adolescent-autism-asd-1', 'wasPrice'),
    ('hub-diagnosis-main-page', 'Assessments from £1,900', '£1,900', 0, P + 'combined-adhd-asd-1', 'wasPrice'),
    ('hub-diagnosis-main-page', 'Assessments from £500', '£500', 0, P + 'child-adolescent-psychiatric-1', 'wasPrice'),
    ('page-at-home-brain-therapy-2', '£1,490', '£1,490', 0, 'price-at-home-core-810', 'price'),
    ('page-at-home-brain-therapy-2', '£1,690', '£1,690', 0, 'price-at-home-deep-1070', 'price'),
    ('service-adult-adhd-assessment', 'at the reduced rate of £200', '£200', 0, QEEG2, 'price'),
    ('service-adult-autism-assessment', 'at the reduced rate of £200', '£200', 0, QEEG2, 'price'),
    ('service-child-adolescent-adhd', 'at the reduced rate of £200', '£200', 0, QEEG2, 'price'),
    ('service-exomind', 'costs £200 instead of £350', '£200', 0, QEEG2, 'price'),
    ('service-exomind', 'costs £200 instead of £350', '£350', 0, QEEG2, 'wasPrice'),
]

gbp = lambda n: f'£{n:,}'  # noqa: E731


def amount(item, show):
    if show == 'wasPrice':
        return gbp(item.get('wasPrice') or item['price'])
    if show == 'saving':
        return gbp(item['wasPrice'] - item['price'])
    return gbp(item['price'])


def walk(o, fn, parent=None):
    if isinstance(o, dict):
        fn(o, parent)
        for v in o.values():
            walk(v, fn, o)
    elif isinstance(o, list):
        for v in o:
            walk(v, fn, parent)


def text(o):
    out = []
    walk(o, lambda n, _: out.append(n['text']) if isinstance(n.get('text'), str) else None)
    return ' '.join(out)


def main():
    muts, log = [], []
    items = {d['_id']: d for d in A.query('*[_type == "priceItem"]{_id, _rev, name, price, wasPrice, priceText}')}

    for doc in NEW_ITEMS:
        if doc['_id'] not in items:
            muts.append({'createIfNotExists': {'_type': 'priceItem', **doc}})
            log.append(f"create {doc['_id']}")
        items[doc['_id']] = {**items.get(doc['_id'], {}), **doc}
    for i, vals in UPDATES.items():
        if any(items[i].get(k) != v for k, v in vals.items()):
            muts.append({'patch': {'id': i, 'ifRevisionID': items[i]['_rev'], 'set': vals}})
            log.append(f'update {i}: {vals}')
        items[i].update(vals)

    docs = {}

    def doc(i):
        if i not in docs:
            d = A.query('*[_id == $i][0]', {'i': i})
            docs[i] = (d, copy.deepcopy(d))
        return docs[i][1]

    # 2. Price cards on the Prices page
    prices = doc('page-prices')
    problems = []

    def cards(card, _):
        if card.get('_type') != 'group' or card.get('className') != 'pc' or not (card.get('label') or '').startswith('Price card: '):
            return
        title = card['label'][len('Price card: '):]
        ids = CARDS.get(title)
        if ids is None:
            log.append(f'skip card {title!r} (no Prices mapped)')
            return
        opts_group = next(b for b in card['body'] if b.get('className') == 'pc-opts')
        opts = [b for b in opts_group['body'] if b.get('_type') == 'group' and b.get('className') == 'pc-opt']
        if len(opts) != len(ids):
            problems.append(f'{title}: {len(opts)} options, {len(ids)} Prices')
            return
        for opt, pid in zip(opts, ids):
            label_g = next(b for b in opt['body'] if b.get('className') == 'pc-label')
            price_g = next(b for b in opt['body'] if b.get('className') == 'pc-price')
            btn = next((b for b in opt['body'] if b.get('tag') == 'a'), None)
            label = label_g.get('text') or next((c['text'] for b in label_g.get('body', []) for c in b.get('children', [])), '')
            shown = re.findall(r'£[\d,]+', text(price_g))
            it = items[pid]
            want = [gbp(it['price'])] + ([gbp(it['wasPrice'])] if it.get('wasPrice') else [])
            if shown != want:
                problems.append(f'{title} / {label}: page shows {shown}, Price {pid} gives {want}')
                continue
            new = {'_key': opt['_key'], '_type': 'priceOption', 'price': ref(pid)}
            if label.strip() != it['name']:
                new['label'] = label.strip()
            if btn:
                new['button'] = {**(btn.get('link') or {'_type': 'link'}), 'label': btn.get('text') or ''}
            opt.clear()
            opt.update(new)
            log.append(f'option {title} / {label} → {pid}')

    walk(prices['sections'], cards)

    # 3. Amounts in running text
    for doc_id, ctx, amt, nth, pid, show in MARKS:
        d = doc(doc_id)
        hits = []
        walk(d, lambda n, _: hits.append(n) if n.get('_type') == 'block' and ctx in ''.join(c.get('text', '') for c in n.get('children', [])) else None)
        if not hits:
            # A group holding plain text: turn the text into an inline block so the amount can be marked.
            groups = []
            walk(d, lambda n, _: groups.append(n) if n.get('_type') == 'group' and ctx in (n.get('text') or '') and not n.get('body') else None)
            for g in groups:
                g['body'] = [{'_key': key(), '_type': 'block', 'style': 'inline', 'markDefs': [], 'children': [{'_key': key(), '_type': 'span', 'marks': [], 'text': g.pop('text')}]}]
                hits.append(g['body'][0])
        if len(hits) != 1:
            problems.append(f'{doc_id}: {len(hits)} blocks contain {ctx!r}')
            continue
        block = hits[0]
        defs = block.setdefault('markDefs', [])
        linked = {m['_key'] for m in defs if m.get('_type') == 'priceLink' and m['price']['_ref'] == pid and m.get('show') == show}
        if any(set(c.get('marks', [])) & linked and c.get('text') == amt for c in block['children']):
            continue  # already linked
        if amount(items[pid], show) != amt:
            problems.append(f'{doc_id} {ctx!r}: text says {amt}, Price {pid} ({show}) gives {amount(items[pid], show)}')
            continue
        seen = 0
        for i, c in enumerate(block['children']):
            if c.get('_type') != 'span' or amt not in c['text'] or set(c.get('marks', [])) & {m['_key'] for m in defs if m.get('_type') == 'priceLink'}:
                continue
            if seen < nth:
                seen += 1
                continue
            mk = key()
            defs.append({'_key': mk, '_type': 'priceLink', 'price': ref(pid), 'show': show})
            before, after = c['text'].split(amt, 1)
            parts = []
            if before:
                parts.append({**c, '_key': key(), 'text': before})
            parts.append({**c, '_key': c['_key'], 'text': amt, 'marks': [*c.get('marks', []), mk]})
            if after:
                parts.append({**c, '_key': key(), 'text': after})
            block['children'][i:i + 1] = parts
            log.append(f'mark {doc_id}: {amt} in {ctx!r} → {pid} ({show})')
            break

    if problems:
        print('PROBLEMS (nothing written):')
        print('\n'.join('  ' + p for p in problems))
        sys.exit(1)

    for i, (old, new) in docs.items():
        changed = {k: new[k] for k in new if not k.startswith('_') and new[k] != old.get(k)}
        if changed:
            muts.append({'patch': {'id': i, 'ifRevisionID': old['_rev'], 'set': changed}})
    print('\n'.join(log))
    print(f'{len(muts)} mutations')
    if APPLY and muts:
        print(A.mutate(muts))


if __name__ == '__main__':
    main()

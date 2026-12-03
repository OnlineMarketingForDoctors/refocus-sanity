"""Apply the content side of the Refocus migration plan (Dev Migration Plan sheet).

Usage: python3 -I migration/launch_plan.py [--dry-run]

Idempotent: each step checks the current state first, and edits to existing documents are patches
guarded by ifRevisionID, so edits made in the Studio are never overwritten.
"""
import argparse
import html
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).parent))
import sanity_api as api  # noqa: E402
from convert import Ctx, key  # noqa: E402
from wp_posts import WP, clean, convert_body, web  # noqa: E402


def weak(_id):
    return {'_type': 'reference', '_ref': _id, '_weak': True}


def internal(label, _id, **extra):
    return {'_type': 'link', 'label': label, 'kind': 'internal', 'internal': weak(_id), **extra}


def get(_id):
    return api.query('*[_id == $id][0]', {'id': _id})


LEGAL = ['terms-conditions', 'privacy-policy', 'complaints-policy', 'safeguarding-policy', 'confidentiality-policy']

CATEGORY_COPY = {
    'adhd': 'Articles on ADHD in children and adults, from masking and burnout to assessment, medication and day-to-day support.',
    'mindfulness': 'Practical articles on stress, anxiety and emotional wellbeing, with simple techniques you can use every day.',
    'neuroscience': 'How the brain works and how it can change: neurofeedback, brain stimulation and the science behind neurodivergence.',
    'qeeg': 'Articles on qEEG brain mapping: what it measures, how it works and how it can guide personalised care.',
}

# Section 3 of the plan: old path -> new path (all permanent, one hop).
REDIRECTS = [
    ('/at-home-brain-therapy-2/', '/at-home-brain-therapy/', 'Old URL of the at-home therapy page'),
    ('/product/refocus-core-810/', '/at-home-brain-therapy/', ''),
    ('/product/refocus-deep-1070/', '/at-home-brain-therapy/', ''),
    ('/product/brain-training-10-sessions/', '/at-home-brain-therapy/', 'Confirmed by the client: at-home therapy'),
    ('/product/brain-training-20-sessions/', '/at-home-brain-therapy/', 'Confirmed by the client: at-home therapy'),
    ('/care-main-page/hrt-treatment-pathway/', '/neurohormone-clinic/', 'Remove when the HRT pathway relaunches after CQC registration'),
    ('/product/women-neurohormone/', '/neurohormone-clinic/', ''),
    ('/product/women-complex-adhdneurohormone/', '/care-main-page/adhd-assessments-for-women-approaching-perimenopause/', ''),
    ('/care-main-page/', '/care-main-page/adhd-medication-treatment-pathway/', 'Care hub removed from the build'),
    ('/product/adult-adhd-assessment-face-to-face/', '/adult-adhd-assessment/', ''),
    ('/product/adult-adhd-assessment-online-copy/', '/adult-adhd-assessment/', ''),
    ('/product/child-adolescent-adhd-face-to-face/', '/diagnosis-main-page/child-adolescent-adhd/', ''),
    ('/product/child-adolescent-adhd-online/', '/diagnosis-main-page/child-adolescent-adhd/', ''),
    ('/product/child-adolescent-autism-asd-face-to-face/', '/diagnosis-main-page/child-adolescent-autism-asd/', ''),
    ('/product/child-adolescent-autism-asd-online/', '/diagnosis-main-page/child-adolescent-autism-asd/', ''),
    ('/product/child-combined-adhdasd-face-to-face/', '/diagnosis-main-page/combined-adhd-asd/', ''),
    ('/product/child-combined-adhdasd-online/', '/diagnosis-main-page/combined-adhd-asd/', ''),
    ('/diagnosis-main-page/adult-adhd-asd/', '/diagnosis-main-page/combined-adhd-asd/', ''),
    ('/product/child-camhs-psychiatry/', '/diagnosis-main-page/child-adolescent-psychiatric/', ''),
    ('/product/neuromodulation/', '/neuroscience-main-page/', ''),
    ('/product/neuromodulation-6-sessions/', '/neuroscience-main-page/', ''),
    ('/product/photobiomodulation-10-sessions/', '/neuroscience-main-page/photobiomodulation/', ''),
    ('/product/photobiomodulation-20-sessions/', '/neuroscience-main-page/photobiomodulation/', ''),
    ('/product/qeeg-brain-mapping/', '/neuroscience-main-page/qeeg-brain-mapping/', ''),
    ('/prices-and-booking/', '/prices/', 'Highest-value old URL being redirected'),
    ('/shop/', '/prices/', 'Was a 302 on the old site'),
    ('/cart/', '/prices/', ''),
    ('/product-category/uncategorized/', '/prices/', ''),
    ('/booking/', '/free-consultation/', 'Build /booking/ instead if paid bookings need their own page'),
    ('/booking-thank-you/', '/free-consultation/', ''),
    ('/2026/:path*', '/neuro-blog/', 'Date archives /2026/02/02/ … /2026/06/25/'),
    ('/html-sitemap/', '/sitemap/', 'Replaced by the /sitemap/ page (owner request; the plan had /)'),
]


def first_text(body):
    for b in body:
        if b.get('_type') == 'block' and b.get('style') in ('normal', 'lead'):
            t = re.sub(r'\s+', ' ', ''.join(c.get('text', '') for c in b['children'])).strip()
            if len(t) > 40:
                return t if len(t) <= 158 else t[:155].rsplit(' ', 1)[0].rstrip(',;:') + '…'
    return ''


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--dry-run', action='store_true')
    args = ap.parse_args()
    muts, log = [], []

    # 1. NeuroHormone Clinic: publish (the plan keeps it live and adds it to the menu).
    pub, draft = get('page-neurohormone-clinic'), get('drafts.page-neurohormone-clinic')
    if not pub and draft:
        doc = {k: v for k, v in draft.items() if k not in ('_rev', '_createdAt', '_updatedAt')}
        doc['_id'] = 'page-neurohormone-clinic'
        muts += [{'createOrReplace': doc}, {'delete': {'id': 'drafts.page-neurohormone-clinic'}}]
        log.append('published the NeuroHormone Clinic page')

    # 2. At-home page moves to /at-home-brain-therapy/ (links are references, so they follow).
    ah = get('page-at-home-brain-therapy-2')
    if ah and ah['slug']['current'] != 'at-home-brain-therapy':
        muts.append({'patch': {'id': ah['_id'], 'ifRevisionID': ah['_rev'], 'set': {'slug': {'_type': 'slug', 'current': 'at-home-brain-therapy'}}}})
        log.append('at-home page slug: at-home-brain-therapy-2 -> at-home-brain-therapy')

    # 3. Legal pages, from the live WordPress pages.
    paths = {r['path']: r['_id'] for r in api.query('''*[_type in ["page","hub","service","post"] && defined(slug.current)]{_id, "path": select(slug.current == "home" => "/", defined(parent) => "/" + parent->slug.current + "/" + slug.current + "/", "/" + slug.current + "/")}''')}
    for s in LEGAL:
        paths[f'/{s}/'] = f'page-{s}'
    paths['/free-consultation-thank-you/'] = 'page-free-consultation-thank-you'
    ctx = Ctx(None, api.upload, paths, {})
    for s in LEGAL:
        _id = f'page-{s}'
        if get(_id):
            continue
        wp = web.get(f'{WP}/pages', params={'slug': s, '_fields': 'title,modified,content'}, timeout=60).json()[0]
        title = html.unescape(wp['title']['rendered'])
        warnings = []
        body = convert_body(ctx, clean(wp['content']['rendered']), title, warnings)
        for b in body:  # policies have no lead paragraph
            if b.get('style') == 'lead':
                b['style'] = 'normal'
        muts.append({'createOrReplace': {
            '_id': _id, '_type': 'page', 'title': title, 'slug': {'_type': 'slug', 'current': s}, 'template': 'legal',
            'body': body, 'sections': [],  # the policy text carries its own "Last updated" date
            'seo': {'_type': 'seo', 'title': f'{title} | Refocus The Brain Hub', 'description': first_text(body)},
        }})
        log.append(f'legal page /{s}/: {len(body)} blocks' + (f' ({len(warnings)} warnings: {warnings[:2]})' if warnings else ''))

    # 4. Consultation thank-you page (form success page; never indexed).
    if not get('page-free-consultation-thank-you'):
        def p(t):
            return {'_type': 'block', '_key': key(), 'style': 'normal', 'markDefs': [], 'children': [{'_type': 'span', '_key': key(), 'text': t, 'marks': []}]}
        muts.append({'createOrReplace': {
            '_id': 'page-free-consultation-thank-you', '_type': 'page', 'title': 'Thank you', 'slug': {'_type': 'slug', 'current': 'free-consultation-thank-you'},
            'template': 'legal', 'intro': 'We have received your request for a free 15-minute consultation.',
            'body': [p('A member of our team will be in touch to arrange a time for your call.'),
                     p('If you need to reach us sooner, call 0161 470 7093 or email hello@refocushub.co.uk.')],
            'sections': [], 'seo': {'_type': 'seo', 'title': 'Thank you | Refocus The Brain Hub', 'noIndex': True},
        }})
        log.append('thank-you page /free-consultation-thank-you/ (noindex)')

    # 5. Category pages: intro and SEO where missing.
    for c in api.query('*[_type == "category"]{_id, _rev, title, "slug": slug.current, description, heading, seo}'):
        sets = {}
        if not c.get('description') and c['slug'] in CATEGORY_COPY:
            sets['description'] = CATEGORY_COPY[c['slug']]
        if not c.get('heading'):
            sets['heading'] = f"{c['title']} articles"
        if not c.get('seo'):
            sets['seo'] = {'_type': 'seo', 'title': f"{c['title']} Articles | Refocus Neuro Blog", 'description': CATEGORY_COPY.get(c['slug'], '')}
        if sets:
            muts.append({'patch': {'id': c['_id'], 'ifRevisionID': c['_rev'], 'set': sets}})
            log.append(f"category /category/{c['slug']}/: {', '.join(sets)}")

    api.mutate(muts, dry_run=args.dry_run)
    muts = []

    # 6. Menu: NeuroHormone Clinic in the Mental Health dropdown; footer: Confidentiality policy.
    st = get('siteSettings')
    nav = st['mainNav']
    changed = []
    for item in nav:
        if (item.get('link') or {}).get('label', '').lower() == 'mental health':
            links = item['groups'][0]['links']
            if not any((l.get('internal') or {}).get('_ref') == 'page-neurohormone-clinic' for l in links):
                links.append({**internal('Neurohormone Clinic (Perimenopause)', 'page-neurohormone-clinic'), '_key': key()})
                changed.append('mainNav')
    legal = st.get('legalLinks') or []
    if not any('confidentiality' in (l.get('href') or '') + str((l.get('internal') or {}).get('_ref', '')) for l in legal):
        legal.append({**internal('Confidentiality', 'page-confidentiality-policy'), '_key': key()})
        changed.append('legalLinks')
    if changed:
        muts.append({'patch': {'id': 'siteSettings', 'ifRevisionID': st['_rev'], 'set': {'mainNav': nav, 'legalLinks': legal}}})
        log.append(f'site settings: {", ".join(changed)}')

    # 7. Women's ADHD page: in-page link to the NeuroHormone Clinic, after the "holistic" statement.
    w = get('service-adhd-assessments-for-women-approaching-perimenopause')
    flat = str(w)
    if 'page-neurohormone-clinic' not in flat:
        for sec in w['sections']:
            for b in sec.get('body') or []:
                txt = ''.join(c.get('text', '') for c in b.get('children', []))
                if b.get('style') == 'statement' and 'menopause-informed' in txt:
                    muts.append({'patch': {'id': w['_id'], 'ifRevisionID': w['_rev'], 'insert': {
                        'after': f'sections[_key=="{sec["_key"]}"].body[_key=="{b["_key"]}"]',
                        'items': [{'_type': 'textLink', '_key': key(),
                                   'link': internal('Explore the Refocus NeuroHormone Clinic™ for perimenopause and menopause assessments', 'page-neurohormone-clinic')}],
                    }}})
                    log.append("women's ADHD page: link to the NeuroHormone Clinic")

    # 8. Redirects (section 3).
    existing = {r['from'] for r in api.query('*[_type == "redirect"]{from}')}
    for frm, to, note in REDIRECTS:
        if frm in existing:
            continue
        rid = 'redirect-' + (re.sub(r'[^a-z0-9]+', '-', frm.lower()).strip('-') or 'root')
        doc = {'_id': rid, '_type': 'redirect', 'from': frm, 'to': to, 'permanent': True}
        if note:
            doc['note'] = note
        muts.append({'createOrReplace': doc})
    if any('redirect' in str(m) for m in muts):
        log.append(f'{sum(1 for m in muts if m.get("createOrReplace", {}).get("_type") == "redirect")} redirects')

    api.mutate(muts, dry_run=args.dry_run)
    print('\n'.join(log) or 'nothing to do')


if __name__ == '__main__':
    main()

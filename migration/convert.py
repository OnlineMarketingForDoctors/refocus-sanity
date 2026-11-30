"""Convert the static site's generated HTML into Sanity Portable Text and page-builder sections.

The static pages were generated from a small set of Python helpers, so every component has a
stable class name. Each class maps to one schema block (see src/sanity/schemaTypes/blocks.ts) and
the React renderer maps it back to the same markup.
"""
import hashlib
import itertools
import re

from bs4 import NavigableString, Tag

_counter = itertools.count()


def key():
    return hashlib.md5(str(next(_counter)).encode()).hexdigest()[:12]


def cls(el):
    return el.get('class') or [] if isinstance(el, Tag) else []


def has(el, c):
    return c in cls(el)


def text(el):
    return re.sub(r'\s+', ' ', el.get_text(' ', strip=True)).strip() if el else ''


class Ctx:
    """Shared state: asset uploader, path → document id map, person name → id map, price items."""

    def __init__(self, site_root, upload, paths, people):
        self.site_root = site_root
        self.upload = upload
        self.paths = paths            # '/prices/' -> 'page-prices'
        self.people = people          # 'Dr Helen Walsh' -> 'person-walsh'
        self.prices = []              # priceItem docs created while converting
        self.service_id = None
        self.warnings = []

    # ---------------------------------------------------------------- media
    def image(self, img, alt=None):
        src = img.get('src') if isinstance(img, Tag) else img
        if not src or src.startswith('data:') or src.startswith('http'):
            return None
        asset = self.upload(self.site_root / src.lstrip('/').split('?')[0])
        out = {'_type': 'imageWithAlt', 'asset': {'_type': 'reference', '_ref': asset}}
        a = alt if alt is not None else (img.get('alt', '') if isinstance(img, Tag) else '')
        if a:
            out['alt'] = a
        return out

    # ---------------------------------------------------------------- links
    def link(self, href, label=None, new_tab=False):
        href = (href or '').strip()
        out = {'_type': 'link'}
        if label:
            out['label'] = label
        if href.startswith('tel:'):
            out.update(kind='tel', href=href)
        elif href.startswith('mailto:'):
            out.update(kind='mailto', href=href)
        elif href.startswith('#'):
            out.update(kind='anchor', href=href)
        elif href.startswith('/'):
            path, _, anchor = href.partition('#')
            if not path.endswith('/'):
                path += '/'
            doc = self.paths.get(path)
            if doc:
                out.update(kind='internal', internal={'_type': 'reference', '_ref': doc})
                if anchor:
                    out['anchor'] = anchor
            else:
                self.warnings.append(f'unknown internal link {href}')
                out.update(kind='external', href=href)
        else:
            out.update(kind='external', href=href)
            if new_tab:
                out['openInNewTab'] = True
        return out

    def cta(self, a, style=None):
        c = cls(a)
        if style is None:
            style = 'ghost' if 'btn-ghost' in c else 'text' if 'text-link' in c else 'primary'
        out = {'_type': 'cta', '_key': key(), 'style': style, 'link': self.link(a.get('href'), text(a), a.get('target') == '_blank')}
        if 'btn-lg' in c:
            out['size'] = 'large'
        return out

    # ---------------------------------------------------------------- inline → spans
    def spans(self, el, mark_defs, marks=()):
        out = []
        for ch in el.children:
            if isinstance(ch, NavigableString):
                t = str(ch)
                if t:
                    out.append({'_type': 'span', '_key': key(), 'text': t, 'marks': list(marks)})
            elif isinstance(ch, Tag):
                if ch.name == 'br':
                    out.append({'_type': 'span', '_key': key(), 'text': '\n', 'marks': list(marks)})
                elif ch.name in ('strong', 'b'):
                    out += self.spans(ch, mark_defs, marks + ('strong',))
                elif ch.name in ('em', 'i'):
                    out += self.spans(ch, mark_defs, marks + ('em',))
                elif ch.name == 'small':
                    out += self.spans(ch, mark_defs, marks + ('small',))
                elif ch.name == 'a':
                    k = key()
                    mark_defs.append({'_key': k, **self.link(ch.get('href'), None, ch.get('target') == '_blank')})
                    out += self.spans(ch, mark_defs, marks + (k,))
                elif ch.name in ('svg', 'img', 'button'):
                    continue
                else:
                    out += self.spans(ch, mark_defs, marks)
        # normalise whitespace at the edges of the block
        while out and not out[0]['text'].strip() and out[0]['text'] != '\n':
            out.pop(0)
        while out and not out[-1]['text'].strip():
            out.pop()
        if out:
            out[0]['text'] = out[0]['text'].lstrip()
            out[-1]['text'] = out[-1]['text'].rstrip()
        for s in out:
            s['text'] = re.sub(r'[ \t\r\n]+', ' ', s['text']) if s['text'] != '\n' else '\n'
        return out or [{'_type': 'span', '_key': key(), 'text': '', 'marks': []}]

    def block(self, el, style='normal', list_item=None):
        mark_defs = []
        b = {'_type': 'block', '_key': key(), 'style': style, 'markDefs': mark_defs, 'children': self.spans(el, mark_defs)}
        if list_item:
            b['listItem'] = list_item
            b['level'] = 1
        return b

    # ---------------------------------------------------------------- flow
    P_STYLES = {'lede': 'lead', 'dx-note': 'note', 'pg-small': 'small', 'dx-statement': 'statement', 'ab-pull': 'pull',
                'dx-how-extra': 'extra', 'kicker': 'kicker'}
    LISTS = {'check-list': 'check', 'dx-tick-list': 'tick', 'dx-x-list': 'cross', 'dx-cards-list': 'cards', 'dx-cond': 'cond', 'dx-q': 'terms'}
    BOXES = {'dx-includes': 'includes', 'dx-right': 'right', 'dx-important': 'important', 'dx-safety': 'safety',
             'dx-observer': 'observer', 'dx-promises': 'promises', 'dx-how-copy': 'howCopy'}

    def flow(self, nodes, allow_split=True):
        out = []
        nodes = [n for n in nodes if isinstance(n, Tag) or (isinstance(n, NavigableString) and str(n).strip())]
        i = 0
        while i < len(nodes):
            el = nodes[i]
            i += 1
            if isinstance(el, NavigableString):
                self.warnings.append(f'stray text: {str(el).strip()[:60]}')
                continue
            c = cls(el)
            name = el.name
            if name == 'p':
                style = next((self.P_STYLES[x] for x in c if x in self.P_STYLES), 'normal')
                if 'dx-contrast-note' in c:
                    continue  # merged into the preceding contrast block
                out.append(self.block(el, style))
            elif name in ('h2', 'h3', 'h4'):
                out.append(self.block(el, 'subhead' if 'dx-sub' in c else name))
            elif name in ('ul', 'ol') and not (set(c) & {'dx-feat', 'dx-team', 'dx-timeline'}):
                if 'dx-chips' in c:
                    li = 'chipsLg' if 'dx-chips-lg' in c else 'chips'
                else:
                    li = next((self.LISTS[x] for x in c if x in self.LISTS), 'number' if name == 'ol' else 'bullet')
                for item in el.find_all('li', recursive=False):
                    out.append(self.block(item, 'normal', li))
            elif name == 'a' and 'text-link' in c:
                out.append({'_type': 'textLink', '_key': key(), 'link': self.link(el.get('href'), text(el))})
            elif name == 'a' and 'btn' in c:
                out.append({'_type': 'buttons', '_key': key(), 'ctas': [self.cta(el)], 'wrap': False})
            elif 'btn-row' in c:
                out.append({'_type': 'buttons', '_key': key(), 'ctas': [self.cta(a) for a in el.find_all('a', recursive=False)]})
            elif name == 'img':
                im = self.image(el)
                if im:
                    out.append({**im, '_key': key()})
            elif 'dx-collage' in c:
                main = el.find('img', class_='main')
                sat = el.find('img', class_='satellite')
                b = {'_type': 'collage', '_key': key(), 'main': self.image(main)}
                if sat:
                    b['satellite'] = self.image(sat)
                out.append(b)
            elif set(c) & set(self.BOXES):
                variant = next(self.BOXES[x] for x in c if x in self.BOXES)
                kids = [k for k in el.children if isinstance(k, Tag)]
                title = None
                if kids and kids[0].name == 'h3':
                    title = text(kids[0])
                    kids = kids[1:]
                b = {'_type': 'box', '_key': key(), 'variant': variant, 'body': self.flow(kids, False)}
                if title:
                    b['title'] = title
                out.append(b)
            elif 'dx-feat' in c:
                cols = next((int(x.rsplit('-', 1)[1]) for x in c if re.match(r'dx-feat-\d', x)), 3)
                items = []
                for li in el.find_all('li', recursive=False):
                    use = li.select_one('.ico use')
                    body_nodes = [k for k in (li.find('div') or li).children if isinstance(k, Tag) and k.name != 'h3']
                    items.append({'_type': 'cardItem', '_key': key(), 'icon': use.get('href', '').lstrip('#') if use else None,
                                  'title': text(li.find('h3')), 'body': self.flow(body_nodes, False)})
                b = {'_type': 'cards', '_key': key(), 'variant': 'feature', 'columns': cols, 'items': items}
                extra = [x for x in c if x != 'dx-feat' and not re.match(r'dx-feat-\d', x)]
                if extra:
                    b['className'] = ' '.join(extra)
                out.append(b)
            elif set(c) & {'dx-inc-grid', 'dx-cols3', 'nc-two', 'dx-tools'}:
                variant = 'included' if 'dx-inc-grid' in c else 'columns' if 'dx-cols3' in c else 'stage' if 'nc-two' in c else 'tool'
                items = []
                for card in [k for k in el.children if isinstance(k, Tag)]:
                    use = card.select_one('.ico use')
                    it = {'_type': 'cardItem', '_key': key()}
                    if use:
                        it['icon'] = use.get('href', '').lstrip('#')
                    if variant == 'stage':
                        it['label'] = text(card.find(class_='nc-stage-k'))
                        img = card.find('img', recursive=False)
                        if img:
                            it['image'] = self.image(img)
                        inner = card.find('div', recursive=False) or card
                        it['title'] = text(inner.find('h3'))
                        it['body'] = self.flow([k for k in inner.children if isinstance(k, Tag) and k.name != 'h3'], False)
                    elif variant == 'tool':
                        it['label'] = text(card.find(class_='dx-tool-name'))
                        it['sub'] = text(card.find(class_='dx-tool-sub'))
                        it['body'] = self.flow([k for k in card.children if isinstance(k, Tag) and not has(k, 'dx-tool-head')], False)
                    else:
                        it['title'] = text(card.find('h3'))
                        it['body'] = self.flow([k for k in card.children if isinstance(k, Tag) and k.name != 'h3' and not has(k, 'ico')], False)
                    items.append(it)
                b = {'_type': 'cards', '_key': key(), 'variant': variant, 'items': items}
                extra = [x for x in c if x not in ('dx-inc-grid', 'dx-cols3', 'nc-two', 'dx-tools')]
                if extra:
                    b['className'] = ' '.join(extra)
                out.append(b)
            elif 'dx-contrast' in c:
                a, b = el.find(class_='dx-without'), el.find(class_='dx-with')
                blk = {'_type': 'contrast', '_key': key(), 'withoutTitle': text(a.find('h3')), 'withoutItems': [text(x) for x in a.find_all('li')],
                       'withTitle': text(b.find('h3')), 'withItems': [text(x) for x in b.find_all('li')]}
                if i < len(nodes) and has(nodes[i], 'dx-contrast-note'):
                    blk['note'] = text(nodes[i])
                out.append(blk)
            elif 'dx-steps-wrap' in c:
                img = el.select_one('.dx-steps-media img')
                items = []
                for li in el.select('.dx-step'):
                    btn = li.find(class_='dx-step-btn')
                    label = text(btn.find('small'))
                    spans = btn.find_all('span', recursive=False)
                    title_span = spans[1] if len(spans) > 1 else btn
                    small = title_span.find('small')
                    title = text(title_span).replace(label, '', 1).strip() if small else text(title_span)
                    panel = li.select_one('.dx-step-panel > div')
                    items.append({'_type': 'stepItem', '_key': key(), 'label': label, 'title': title, 'body': self.flow(list(panel.children), False)})
                b = {'_type': 'steps', '_key': key(), 'items': items}
                if img:
                    b['image'] = self.image(img)
                out.append(b)
            elif 'dx-timeline' in c:
                items = []
                for li in el.find_all('li', recursive=False):
                    d = li.find('div')
                    dur = d.find(class_='dx-dur')
                    it = {'_type': 'timelineItem', '_key': key(), 'title': text(d.find('h3'))}
                    if dur:
                        it['duration'] = text(dur).replace('Duration:', '').strip()
                    it['body'] = self.flow([k for k in d.children if isinstance(k, Tag) and k.name != 'h3' and not has(k, 'dx-dur')], False)
                    items.append(it)
                out.append({'_type': 'timeline', '_key': key(), 'items': items})
            elif 'dx-team' in c:
                out.append({'_type': 'team', '_key': key(), 'people': self.people_refs(el)})
            elif 'dx-price' in c:
                out.append(self.price_box(el))
            elif set(c) & {'dx-split', 'dx-solo'}:
                if not allow_split:
                    self.warnings.append('nested split flattened')
                    out += self.flow(list(el.children), False)
                    continue
                extra = ' '.join(x for x in c if x not in ('dx-split', 'dx-solo', 'is-reverse')) or None
                if 'dx-solo' in c:
                    media, copy = [], self.flow(list(el.children), False)
                else:
                    media = self.flow(list(el.find(class_='dx-split-media').children), False)
                    copy = self.flow(list(el.find(class_='dx-split-copy').children), False)
                b = {'_type': 'split', '_key': key(), 'media': media, 'copy': copy, 'reverse': 'is-reverse' in c}
                if extra:
                    b['className'] = extra
                out.append(b)
            elif name == 'div' and not c and allow_split:
                out.append({'_type': 'group', '_key': key(), 'body': self.flow(list(el.children), False)})
            elif name == 'div' and not c:
                out += self.flow(list(el.children), False)
            else:
                self.warnings.append(f'unhandled <{name} class="{" ".join(c)}">: {text(el)[:60]}')
        return out

    def people_refs(self, ul):
        refs = []
        for h in ul.select('.dx-person h3'):
            pid = self.people.get(text(h))
            if pid:
                refs.append({'_type': 'reference', '_ref': pid, '_key': key()})
            else:
                self.warnings.append(f'unknown person {text(h)}')
        return refs

    @staticmethod
    def money(s):
        m = re.fullmatch(r'£\s?([\d,]+(?:\.\d+)?)', s.strip())
        return float(m.group(1).replace(',', '')) if m else None

    def price_box(self, el):
        title = text(el.find(class_='dx-price-k'))
        refs = []
        for n, li in enumerate(el.select('ul > li')):
            spans = li.find_all('span', recursive=False)
            label = text(spans[0])
            offer = text(spans[1].find('strong')) if len(spans) > 1 else ''
            full = text(spans[1].find('s')) if len(spans) > 1 and spans[1].find('s') else ''
            pid = f'price-{self.service_id}-{n + 1}'
            doc = {'_id': pid, '_type': 'priceItem', 'name': label}
            if self.money(offer) is not None:
                doc['price'] = self.money(offer)
            else:
                doc['priceText'] = offer
            if full and self.money(full) is not None:
                doc['wasPrice'] = self.money(full)
            if self.service_id:
                doc['service'] = {'_type': 'reference', '_ref': self.service_id}
            self.prices.append(doc)
            refs.append({'_type': 'reference', '_ref': pid, '_key': key()})
        note = el.find(class_='pg-small')
        b = {'_type': 'priceBox', '_key': key(), 'title': title, 'items': refs}
        if note:
            b['note'] = text(note)
        row = el.find(class_='btn-row')
        if row:
            b['ctas'] = [self.cta(a) for a in row.find_all('a', recursive=False)]
        return b

    # ---------------------------------------------------------------- sections
    def base(self, sec, head=None):
        c = cls(sec)
        s = {'_key': key()}
        layout = [x for x in c if x not in ('section', 'dx', 'on-dark')]
        if layout:
            s['layoutClass'] = ' '.join(layout)
        if 'on-dark' in c:
            s['theme'] = 'navy'
        if sec.get('id'):
            s['anchorId'] = sec['id']
        deco = sec.find('img', class_='deco-waves', recursive=False)
        if deco:
            style = deco.get('style', '')
            if 'waves-corner' in deco.get('src', ''):
                s['decoration'] = 'waves-corner'
            else:
                s['decoration'] = 'waves-left' if 'left:0' in style.replace(' ', '') else 'waves-right'
                m = re.search(r'top:\s*([^;]+)', style)
                if m:
                    s['decorationTop'] = m.group(1).strip()
        wrap = sec.find(class_='wrap', recursive=False)
        if wrap and len(cls(wrap)) > 1:
            s['wrapClass'] = ' '.join(x for x in cls(wrap) if x != 'wrap')
        head = head or sec.select_one('.wrap > .section-head')
        if head:
            extra = [k for k in head.children if isinstance(k, Tag) and not (set(cls(k)) & {'kicker', 'lede'}) and k.name not in ('h2', 'h3')]
            if extra:
                s['headBody'] = self.flow(extra, False)
            if 'center' in cls(head):
                s['align'] = 'center'
            k = head.find(class_='kicker')
            if k:
                s['eyebrow'] = text(k)
            h = head.find(['h2', 'h3'])
            if h:
                s['heading'] = text(h)
            l = head.find(class_='lede')
            if l:
                s['lede'] = text(l)
        return s

    def hero(self, sec):
        img = sec.find('img', class_='pg-hero-img')
        s = {'_type': 'heroSection', '_key': key(), 'variant': 'fullBleed'}
        k = sec.select_one('.pg-hero-copy .kicker')
        if k:
            s['eyebrow'] = text(k)
        s['h1'] = text(sec.find('h1'))
        if has(sec.find('h1'), 'is-long'):
            s['longHeading'] = True
        sub = sec.find(class_='pg-hero-sub')
        if sub:
            s['sub'] = text(sub)
        if img:
            s['image'] = self.image(img)
            m = re.search(r'object-position:\s*([^;]+)', img.get('style', ''))
            if m:
                s['imagePosition'] = m.group(1).strip()
        s['ctas'] = [self.cta(a) for a in sec.select('.pg-hero-copy .btn-row a')]
        if sec.find(class_='pg-hero-copy').find_next_sibling():
            self.warnings.append('hero has extra content beside the copy')
        return s

    def talk(self, sec):
        s = {'_type': 'ctaSection', '_key': key(), 'variant': 'talk'}
        copy = sec.select_one('.dx-talk-inner > div')
        for k, sel in (('eyebrow', '.kicker'), ('heading', 'h2'), ('lede', '.lede'), ('smallPrint', '.dx-talk-small')):
            el = copy.select_one(sel)
            if el:
                s[k] = text(el)
        img = sec.find('img', recursive=False)
        if img:
            s['image'] = self.image(img)
        acts = sec.find(class_='dx-talk-actions')
        s['ctas'] = [self.cta(a) for a in acts.find_all('a', class_='btn')]
        links = [a.get('href', '') for a in acts.find_all('a', class_='dx-talk-link')]
        s['showPhone'] = any(h.startswith('tel:') for h in links)
        s['showEmail'] = any(h.startswith('mailto:') for h in links)
        return s

    def reviews(self, sec):
        s = {'_type': 'testimonialSection', '_key': key(), 'source': 'all', 'showAggregate': bool(sec.find(class_='rating-line'))}
        head = sec.select_one('.reviews-head > div')
        s.update({k: v for k, v in self.base(sec, head).items() if k in ('eyebrow', 'heading', 'anchorId', 'decoration')})
        return s

    def faq(self, sec):
        s = {'_type': 'accordionSection', '_key': key(), 'emitFaqSchema': True}
        aside = sec.find(class_='faq-aside')
        for k, sel in (('eyebrow', '.kicker'), ('heading', 'h2'), ('lede', '.lede')):
            el = aside.select_one(sel)
            if el:
                s[k] = text(el)
        s['showContactCard'] = bool(aside.find(class_='help'))
        if sec.get('id'):
            s['anchorId'] = sec['id']
        items = []
        for it in sec.select('.acc-item'):
            q = text(it.find(class_='acc-btn'))
            panel = it.select_one('.acc-panel > div')
            items.append({'_type': 'faqItem', '_key': key(), 'question': q, 'answer': self.flow(list(panel.children), False)})
        s['items'] = items
        return s

    def section(self, sec):
        c = cls(sec)
        if 'pg-hero' in c:
            return self.hero(sec)
        if 'dx-talk' in c:
            return self.talk(sec)
        if 'reviews' in c:
            return self.reviews(sec)
        if 'regulated' in c:
            return {'_type': 'logoStripSection', '_key': key(), 'heading': text(sec.find('p'))}
        if 'faq' in c:
            return self.faq(sec)
        if 'dx' in c:
            wrap = sec.find(class_='wrap', recursive=False)
            body_nodes = [k for k in wrap.children if isinstance(k, Tag) and not has(k, 'section-head')]
            s = self.base(sec)
            if len(body_nodes) == 1 and has(body_nodes[0], 'dx-team'):
                s.update(_type='teamSection', source='picked', people=self.people_refs(body_nodes[0]))
                if s.get('layoutClass') == 'dx-team-sec':
                    del s['layoutClass']
                return s
            s.update(_type='richTextSection', body=self.flow(body_nodes))
            return s
        self.warnings.append(f'unhandled section {" ".join(c)}')
        return None

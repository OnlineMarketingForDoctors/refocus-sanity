/** Turn HTML attributes kept from the static markup into React props. */

type Attr = { name?: string; value?: string }

const RENAME: Record<string, string> = {
  for: 'htmlFor', tabindex: 'tabIndex', readonly: 'readOnly', autocomplete: 'autoComplete', novalidate: 'noValidate',
  playsinline: 'playsInline', autoplay: 'autoPlay', fetchpriority: 'fetchPriority', crossorigin: 'crossOrigin',
  maxlength: 'maxLength', minlength: 'minLength', colspan: 'colSpan', rowspan: 'rowSpan', srcset: 'srcSet',
  allowfullscreen: 'allowFullScreen', referrerpolicy: 'referrerPolicy', enterkeyhint: 'enterKeyHint', inputmode: 'inputMode',
  viewbox: 'viewBox', 'xlink:href': 'xlinkHref', 'xml:space': 'xmlSpace', datetime: 'dateTime', frameborder: 'frameBorder',
  // SVG attributes are camelCase in React (the HTML parser lowercased them).
  preserveaspectratio: 'preserveAspectRatio', gradientunits: 'gradientUnits', gradienttransform: 'gradientTransform', patternunits: 'patternUnits',
  clippathunits: 'clipPathUnits', markerwidth: 'markerWidth', markerheight: 'markerHeight', refx: 'refX', refy: 'refY', pathlength: 'pathLength',
  stddeviation: 'stdDeviation', textlength: 'textLength', lengthadjust: 'lengthAdjust', spreadmethod: 'spreadMethod', viewtarget: 'viewTarget',
}
const BOOLEAN = new Set(['required', 'disabled', 'checked', 'hidden', 'noValidate', 'readOnly', 'multiple', 'muted', 'loop', 'playsInline',
  'autoPlay', 'controls', 'open', 'autoFocus', 'allowFullScreen', 'selected'])

const camel = (s: string) => s.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())

function styleObject(css: string): Record<string, string> {
  const out: Record<string, string> = {}
  for (const decl of css.split(';')) {
    const i = decl.indexOf(':')
    if (i < 0) continue
    const prop = decl.slice(0, i).trim()
    const val = decl.slice(i + 1).trim()
    if (prop) out[prop.startsWith('--') ? prop : camel(prop)] = val
  }
  return out
}

export function toProps(attrs?: Attr[] | null): Record<string, unknown> {
  const props: Record<string, unknown> = {}
  for (const a of attrs ?? []) {
    if (!a?.name) continue
    const raw = a.name
    const value = a.value ?? ''
    if (raw === 'style') {
      props.style = styleObject(value)
      continue
    }
    let name = RENAME[raw.toLowerCase()] ?? raw
    if (!name.startsWith('data-') && !name.startsWith('aria-') && name.includes('-')) name = camel(name)
    if (name === 'value') name = 'defaultValue'
    if (name === 'checked') name = 'defaultChecked'
    props[name] = BOOLEAN.has(name) ? value !== 'false' : value
  }
  return props
}

export const VOID_TAGS = new Set(['input', 'img', 'br', 'hr', 'source', 'meta', 'link', 'area', 'col', 'embed', 'track', 'wbr', 'use', 'path', 'circle', 'rect', 'line', 'polyline', 'polygon', 'ellipse', 'stop'])

import 'server-only'
import { cache } from 'react'
import { sanityFetch } from './client'
import { PATH } from './queries'

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Generic design blocks (groups) can nest deeper than a GROQ projection reaches, so internal links
 * and references inside them are resolved here, after the fetch, for the whole document tree.
 */

type Route = { _id: string; path: string; hidePage?: boolean }

export const getRouteMap = cache(async () => {
  const routes = await sanityFetch<Route[]>({
    query: `*[_type in ["page", "hub", "service", "post", "category"] && defined(slug.current)]{ _id, hidePage, "path": select(_type == "post" && !defined(body) => externalUrl, ${PATH}) }`,
    tags: ['page', 'hub', 'service', 'post', 'category'],
  })
  return new Map(routes.map((r) => [r._id, r]))
})

const gbp = (n?: number | null) => (n == null ? '' : `£${n.toLocaleString('en-GB')}`)

/** The amount a "Price from Prices" mark shows: the price, the full price, or the saving. */
function priceAmount(item: any, show = 'price'): string {
  if (!item) return ''
  if (show === 'wasPrice') return gbp(item.wasPrice ?? item.price)
  if (show === 'saving') return item.wasPrice != null && item.price != null ? gbp(item.wasPrice - item.price) : ''
  return item.priceText || gbp(item.price)
}

/** Site settings a group can take an attribute from: setting name → attribute. */
const SETTING_ATTRS: Record<string, string> = { mapEmbedUrl: 'src' }

function walk(node: any, visit: (o: any) => void) {
  if (Array.isArray(node)) node.forEach((n) => walk(n, visit))
  else if (node && typeof node === 'object') {
    visit(node)
    for (const v of Object.values(node)) if (v && typeof v === 'object') walk(v, visit)
  }
}

export async function resolveTree<T>(tree: T): Promise<T> {
  if (!tree) return tree
  const routes = await getRouteMap()
  const refs = new Set<string>()
  const settingGroups: any[] = []
  walk(tree, (o) => {
    // Internal links: set href from the target's current path; hidden or missing targets get none.
    if (o.kind === 'internal' && o.internal) {
      const r = routes.get(o.internal._ref ?? o.internal._id)
      o.href = r && !r.hidePage && r.path ? r.path + (o.query ? `?${o.query}` : '') + (o.anchor ? `#${o.anchor}` : '') : undefined
    }
    if ((o._type === 'team' && o.people?.some((p: any) => p._ref)) || (o._type === 'priceBox' && o.items?.some((p: any) => p._ref))) {
      for (const p of o.people ?? o.items ?? []) if (p._ref) refs.add(p._ref)
    }
    if (o._type === 'priceOption' && o.price?._ref) refs.add(o.price._ref)
    if (o._type === 'block') for (const m of o.markDefs ?? []) if (m._type === 'priceLink' && m.price?._ref) refs.add(m.price._ref)
    if (o._type === 'group' && o.attrs?.some((a: any) => a.name === 'data-setting')) settingGroups.push(o)
  })
  // Groups with a data-setting attribute take a value from Site settings (the Contact map's src = mapEmbedUrl).
  if (settingGroups.length) {
    const settings = await sanityFetch<{ mapEmbedUrl?: string } | null>({ query: `*[_id == "siteSettings"][0]{ mapEmbedUrl }`, tags: ['siteSettings'] })
    for (const g of settingGroups) {
      const key = g.attrs.find((a: any) => a.name === 'data-setting').value
      const attr = SETTING_ATTRS[key]
      const value = attr && (settings as any)?.[key]
      // The data-setting attribute becomes the real one, in the same place.
      g.attrs = g.attrs
        .filter((a: any) => a.name !== attr)
        .flatMap((a: any) => (a.name !== 'data-setting' ? [a] : value ? [{ ...a, name: attr, value }] : []))
    }
  }
  if (refs.size) {
    const docs = await sanityFetch<any[]>({ query: `*[_id in $ids]`, params: { ids: [...refs] }, tags: ['person', 'priceItem'] })
    const byId = new Map(docs.map((d) => [d._id, d]))
    walk(tree, (o) => {
      if (o._type === 'team' && o.people) o.people = o.people.map((p: any) => (p._ref ? byId.get(p._ref) ?? p : p))
      if (o._type === 'priceBox' && o.items) o.items = o.items.map((p: any) => (p._ref ? byId.get(p._ref) ?? p : p))
      if (o._type === 'priceOption' && o.price?._ref) o.price = byId.get(o.price._ref) ?? null
      // Amounts marked "Price from Prices": the span's text becomes the current amount, keeping its other styles.
      if (o._type === 'block' && o.markDefs?.some((m: any) => m._type === 'priceLink')) {
        const amounts = new Map<string, string>()
        for (const m of o.markDefs) if (m._type === 'priceLink') amounts.set(m._key, priceAmount(byId.get(m.price?._ref), m.show))
        for (const c of o.children ?? []) {
          const key = (c.marks ?? []).find((k: string) => amounts.has(k))
          if (key && amounts.get(key)) c.text = amounts.get(key)
        }
      }
    })
  }
  return tree
}

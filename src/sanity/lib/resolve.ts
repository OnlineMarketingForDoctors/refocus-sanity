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
  walk(tree, (o) => {
    // Internal links: set href from the target's current path; hidden or missing targets get none.
    if (o.kind === 'internal' && o.internal) {
      const r = routes.get(o.internal._ref ?? o.internal._id)
      o.href = r && !r.hidePage && r.path ? r.path + (o.query ? `?${o.query}` : '') + (o.anchor ? `#${o.anchor}` : '') : undefined
    }
    if ((o._type === 'team' && o.people?.some((p: any) => p._ref)) || (o._type === 'priceBox' && o.items?.some((p: any) => p._ref))) {
      for (const p of o.people ?? o.items ?? []) if (p._ref) refs.add(p._ref)
    }
  })
  if (refs.size) {
    const docs = await sanityFetch<any[]>({ query: `*[_id in $ids]`, params: { ids: [...refs] }, tags: ['person', 'priceItem'] })
    const byId = new Map(docs.map((d) => [d._id, d]))
    walk(tree, (o) => {
      if (o._type === 'team' && o.people) o.people = o.people.map((p: any) => (p._ref ? byId.get(p._ref) ?? p : p))
      if (o._type === 'priceBox' && o.items) o.items = o.items.map((p: any) => (p._ref ? byId.get(p._ref) ?? p : p))
    })
  }
  return tree
}

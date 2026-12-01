/**
 * Report fields stored in documents that the schema does not define (the Studio shows these as
 * "Unknown field found"), and references whose weak/strong setting differs from the schema
 * ("Reference strength mismatch"). Run: npx sanity exec migration/unknown-fields.ts --with-user-token
 */
import { getCliClient } from 'sanity/cli'
import { schemaTypes } from '../src/sanity/schemaTypes'

type T = { name: string; type?: string; fields?: T[]; of?: T[]; to?: unknown; weak?: boolean }
const byName = new Map<string, T>((schemaTypes as unknown as T[]).map((t) => [t.name, t]))
const BUILTIN_IMAGE = ['asset', 'crop', 'hotspot', 'media']
const BUILTIN_FILE = ['asset', 'media']

function fieldsOf(t?: T): T[] | undefined {
  let cur = t
  const extra: T[] = []
  for (let i = 0; cur && i < 10; i++) {
    if (cur.fields) return [...cur.fields, ...extra]
    if (cur.type === 'image') return [...extra, ...BUILTIN_IMAGE.map((name) => ({ name }))]
    cur = cur.type ? byName.get(cur.type) : undefined
  }
  return undefined
}

const problems = new Map<string, number>()
function report(key: string, doc: string, path: string) {
  problems.set(key, (problems.get(key) ?? 0) + 1)
  if ((problems.get(key) ?? 0) === 1) console.log(`reference strength mismatch: ${key}  (first in ${doc} at ${path})`)
}
function check(value: unknown, type: T | undefined, path: string, doc: string) {
  if (!value || typeof value !== 'object') return
  if (Array.isArray(value)) {
    const members = type?.of ?? (type?.type ? byName.get(type.type)?.of : undefined) ?? []
    for (const item of value as Record<string, unknown>[]) {
      if (!item || typeof item !== 'object') continue
      const tname = item._type as string | undefined
      const member = members.find((m) => m.name === tname || m.type === tname) ?? (tname ? byName.get(tname) : undefined)
      if (tname === 'reference' || (!tname && item._ref)) {
        const ref = members.find((m) => m.type === 'reference')
        if (ref && Boolean(item._weak) !== Boolean(ref.weak)) report(`strength:${path}`, doc, path)
        continue
      }
      if (tname === 'block' || tname === 'span') continue
      check(item, member, `${path}[]`, doc)
    }
    return
  }
  const obj = value as Record<string, unknown>
  if (obj._type === 'block' || obj._type === 'reference' || obj._type === 'slug') return
  let t = type
  if (obj._type && byName.has(obj._type as string)) t = byName.get(obj._type as string)
  let fields = fieldsOf(t)
  if (t?.type === 'file' || obj._type === 'file') fields = [...(fields ?? []), ...BUILTIN_FILE.map((name) => ({ name }))]
  if (t?.type === 'image' || obj._type === 'image') fields = [...(fields ?? []), ...BUILTIN_IMAGE.map((name) => ({ name }))]
  if (!fields) return
  for (const [k, v] of Object.entries(obj)) {
    if (k.startsWith('_')) continue
    const f = fields.find((x) => x.name === k)
    if (f?.type === 'reference' && v && typeof v === 'object' && Boolean((v as { _weak?: boolean })._weak) !== Boolean(f.weak)) {
      report(`strength:${path}.${k}`, doc, `${path}.${k}`)
      continue
    }
    if (!f) {
      const key = `${String(obj._type ?? t?.name)}.${k}`
      problems.set(key, (problems.get(key) ?? 0) + 1)
      if ((problems.get(key) ?? 0) === 1) console.log(`unknown: ${key}  (first in ${doc} at ${path})`)
      continue
    }
    check(v, f.type && byName.has(f.type) && !f.of && !f.fields ? byName.get(f.type) : f, `${path}.${k}`, doc)
  }
}

async function main() {
  const client = getCliClient({ apiVersion: '2025-01-01' })
  const docs = await client.fetch<Record<string, unknown>[]>(`*[!(_type match "sanity.*") && !(_type match "system.*")]`, {}, { perspective: 'raw' })
  for (const d of docs) check(d, byName.get(d._type as string), d._type as string, d._id as string)
  console.log(problems.size ? `${problems.size} problem kinds` : 'no unknown fields or reference mismatches')
}
main()

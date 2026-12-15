import 'server-only'
import { cache } from 'react'
import { sanityFetch } from './client'
import { resolveTree } from './resolve'
import { CATEGORIES_QUERY, DOC_BY_PATH_QUERY, PATHS_QUERY, POSTS_QUERY, SETTINGS_QUERY, TEAM_QUERY, TESTIMONIALS_QUERY } from './queries'
import type { RoutedDoc, Section, SiteSettings } from '../types'

/**
 * Drops sections outside their Schedule (Show from / Show until). Applied when a page renders, and pages
 * re-render at most every 60 seconds (ISR), so a section appears or disappears on time without a publish.
 */
export function scheduled<T>(doc: T, key: 'sections' | 'postSections' = 'sections'): T {
  const list = (doc as Record<string, unknown> | null)?.[key] as Section[] | undefined
  if (!doc || !list?.length) return doc
  const now = Date.now()
  const visible = list.filter((s) => (!s.showFrom || Date.parse(s.showFrom) <= now) && (!s.showUntil || Date.parse(s.showUntil) > now))
  return visible.length === list.length ? doc : { ...doc, [key]: visible }
}

export const getSettings = cache(async () => {
  const s = await sanityFetch<SiteSettings | null>({ query: SETTINGS_QUERY, tags: ['siteSettings'] })
  if (!s) throw new Error('Site settings document is missing in Sanity. Create it in /studio before building.')
  return scheduled(await resolveTree(s), 'postSections')
})

export const getPaths = () => sanityFetch<{ path: string }[]>({ query: PATHS_QUERY })

/** "/a/b/" → { parent: "a", slug: "b" }; "/" → home. */
export const getDocByPath = cache(async (segments: string[]) => {
  const slug = segments.length ? segments[segments.length - 1] : 'home'
  const parent = segments.length > 1 ? segments[segments.length - 2] : ''
  if (segments.length > 2) return null
  const doc = await sanityFetch<RoutedDoc | null>({ query: DOC_BY_PATH_QUERY, params: { slug, parent }, tags: ['page', 'hub', 'service', 'post'] })
  return scheduled(await resolveTree(doc))
})

export const getTestimonials = cache(() => sanityFetch<{ _id: string; author: string; quote: string; rating?: number; source?: string; tags?: string[] }[]>({ query: TESTIMONIALS_QUERY, tags: ['testimonial'] }))
export const getTeam = cache(() => sanityFetch<Record<string, any>[]>({ query: TEAM_QUERY, tags: ['person'] })) // eslint-disable-line @typescript-eslint/no-explicit-any
export const getPosts = cache(() => sanityFetch<Record<string, any>[]>({ query: POSTS_QUERY, tags: ['post'] })) // eslint-disable-line @typescript-eslint/no-explicit-any
export const getCategories = cache(() => sanityFetch<{ _id: string; _updatedAt?: string; title: string; slug?: string; heading?: string; description?: string; seo?: { title?: string; description?: string; noIndex?: boolean } }[]>({ query: CATEGORIES_QUERY, tags: ['category'] }))

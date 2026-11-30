import 'server-only'
import { createClient, type QueryParams } from 'next-sanity'
import { apiVersion, dataset, projectId } from '../env'

/**
 * The read token is mandatory. Without it a private dataset answers every query with an empty
 * result instead of an error, and the site would build "successfully" with no content.
 */
const token = process.env.SANITY_API_READ_TOKEN
if (!token) {
  throw new Error('SANITY_API_READ_TOKEN is not set. Add a Viewer token from sanity.io/manage to the environment (see .env.example).')
}

export const client = createClient({
  projectId,
  dataset,
  apiVersion,
  token,
  useCdn: false,
  perspective: 'published',
})

export const REVALIDATE_SECONDS = 60

/** Fetch with ISR (60s) and cache tags so the Sanity webhook can revalidate on publish. */
export async function sanityFetch<T>({ query, params = {}, tags = [] }: { query: string; params?: QueryParams; tags?: string[] }): Promise<T> {
  return client.fetch<T>(query, params, { next: { revalidate: REVALIDATE_SECONDS, tags: ['sanity', ...tags] } })
}

import { revalidateTag } from 'next/cache'
import { type NextRequest, NextResponse } from 'next/server'
import { parseBody } from 'next-sanity/webhook'
import { loadRedirects, redirectsHash } from '@/lib/redirects'

/**
 * Sanity webhook target. Configure in sanity.io/manage → API → Webhooks:
 * URL https://<site>/api/revalidate/ (with the slash: without it the site answers with a 308), trigger on create/update/delete, projection {_type},
 * secret = SANITY_REVALIDATE_SECRET. Every query is tagged "sanity", so any publish refreshes the site.
 * expire: 0 means the next visitor gets the new content, not one more stale copy.
 *
 * Redirects are baked into each build, so when Site settings is published and its redirects differ from the
 * running build's (REDIRECTS_BUILD_HASH), this starts a production deployment through the Vercel deploy hook
 * in VERCEL_DEPLOY_HOOK_URL. Other Site settings edits (menu, footer…) only revalidate, as before.
 */
let lastTriggered: string | undefined

async function redeployIfRedirectsChanged(): Promise<string> {
  const hook = process.env.VERCEL_DEPLOY_HOOK_URL
  if (!hook) return 'no deploy hook configured'
  const current = redirectsHash(await loadRedirects())
  if (current === process.env.REDIRECTS_BUILD_HASH) return 'redirects unchanged'
  if (current === lastTriggered) return 'deployment already started'
  const res = await fetch(hook, { method: 'POST', cache: 'no-store' })
  if (!res.ok) throw new Error(`Deploy hook failed (${res.status})`)
  lastTriggered = current
  return 'deployment started'
}
export async function POST(req: NextRequest) {
  try {
    const { isValidSignature, body } = await parseBody<{ _type?: string }>(req, process.env.SANITY_REVALIDATE_SECRET, true)
    if (!isValidSignature) return NextResponse.json({ message: 'Invalid signature' }, { status: 401 })
    revalidateTag('sanity', { expire: 0 })
    if (body?._type) revalidateTag(body._type, { expire: 0 })
    const redirects = body?._type === 'siteSettings' ? await redeployIfRedirectsChanged() : undefined
    return NextResponse.json({ revalidated: true, type: body?._type ?? null, redirects })
  } catch (err) {
    return NextResponse.json({ message: (err as Error).message }, { status: 500 })
  }
}

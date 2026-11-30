import { revalidateTag } from 'next/cache'
import { type NextRequest, NextResponse } from 'next/server'
import { parseBody } from 'next-sanity/webhook'

/**
 * Sanity webhook target. Configure in sanity.io/manage → API → Webhooks:
 * URL https://<site>/api/revalidate, trigger on create/update/delete, projection {_type},
 * secret = SANITY_REVALIDATE_SECRET. Every query is tagged "sanity", so any publish refreshes the site.
 * expire: 0 means the next visitor gets the new content, not one more stale copy.
 */
export async function POST(req: NextRequest) {
  try {
    const { isValidSignature, body } = await parseBody<{ _type?: string }>(req, process.env.SANITY_REVALIDATE_SECRET, true)
    if (!isValidSignature) return NextResponse.json({ message: 'Invalid signature' }, { status: 401 })
    revalidateTag('sanity', { expire: 0 })
    if (body?._type) revalidateTag(body._type, { expire: 0 })
    return NextResponse.json({ revalidated: true, type: body?._type ?? null })
  } catch (err) {
    return NextResponse.json({ message: (err as Error).message }, { status: 500 })
  }
}

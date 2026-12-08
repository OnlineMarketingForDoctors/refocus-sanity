import { createElement } from 'react'
import { toProps } from '@/lib/attrs'

/**
 * Site settings → Tracking → "Code at the top of <head>" (e.g. the Google Tag Manager tag), rendered as
 * the first elements of every page's <head>. The pasted HTML is split into its <script>, <noscript>,
 * <style>, <meta> and <link> tags; anything else is ignored.
 */
const TAG = /<(script|noscript|style)\b([^>]*)>([\s\S]*?)<\/\1\s*>|<(meta|link)\b([^>]*?)\/?>/gi
const ATTR = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g

function attrs(src: string) {
  return [...src.matchAll(ATTR)].map((m) => ({ name: m[1].toLowerCase(), value: m[2] ?? m[3] ?? m[4] ?? '' }))
}

export function HeadCode({ code }: { code?: string }) {
  if (!code?.trim()) return null
  return [...code.matchAll(TAG)].map((m, i) => {
    const tag = (m[1] || m[4]).toLowerCase()
    const props: Record<string, unknown> = { key: i, ...toProps(attrs(m[2] ?? m[5] ?? '')) }
    // Boolean script attributes written bare (<script async>) must stay true, not "".
    for (const b of ['async', 'defer', 'noModule']) if (props[b] === '') props[b] = true
    const body = m[3]?.trim()
    return createElement(tag, body ? { ...props, dangerouslySetInnerHTML: { __html: body } } : props)
  })
}

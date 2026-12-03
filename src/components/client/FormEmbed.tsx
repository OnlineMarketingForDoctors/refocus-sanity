'use client'

import { useEffect } from 'react'

const SCRIPT = 'https://link.msgsndr.com/js/form_embed.js'

/**
 * A LeadConnector form or booking calendar iframe. Its embed script sizes the iframe to its content,
 * but it only scans the page once when it loads, so it is added again each time the embed mounts
 * (client-side navigation included). Not lazy-loaded on purpose: the embed script moves a form iframe
 * offscreen (left: -9999px, hidden) until it has loaded, so a loading="lazy" iframe would never load.
 */
export function FormEmbed({ src, title, height, embedId }: { src?: string; title?: string; height?: number; embedId?: string }) {
  const widgetId = src?.split(/[?#]/)[0].split('/').filter(Boolean).pop() ?? ''
  const booking = !!src?.includes('/widget/booking/')
  useEffect(() => {
    if (!widgetId) return
    const s = document.createElement('script')
    s.src = SCRIPT
    s.async = true
    s.dataset.formEmbed = widgetId
    document.body.appendChild(s)
    return () => s.remove()
  }, [widgetId])
  if (!src || !widgetId) return null
  const style = { width: '100%', border: 'none', display: 'block', ...(height ? { height: `${height}px` } : {}) }
  if (booking) {
    return (
      <iframe
        src={src}
        allow="payment"
        style={{ ...style, overflow: 'hidden' }}
        scrolling="no"
        id={embedId || `${widgetId}_embed`}
        title={title}
      />
    )
  }
  const id = embedId || `inline-${widgetId}`
  return (
    <iframe
      src={src}
      style={{ ...style, height: `${height || 730}px`, borderRadius: 0 }}
      id={id}
      data-layout="{'id':'INLINE'}"
      data-trigger-type="alwaysShow"
      data-trigger-value=""
      data-activation-type="alwaysActivated"
      data-activation-value=""
      data-deactivation-type="neverDeactivate"
      data-deactivation-value=""
      data-form-name={title}
      data-height={height || 730}
      data-layout-iframe-id={id}
      data-form-id={widgetId}
      data-cookie-consent="true"
      data-cookie-consent-provider="auto"
      title={title}
    />
  )
}

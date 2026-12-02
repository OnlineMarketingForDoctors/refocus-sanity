'use client'

import { useEffect } from 'react'

const SCRIPT = 'https://link.msgsndr.com/js/form_embed.js'

/**
 * A LeadConnector form iframe. Its embed script sizes the iframe to the form's content, but it only
 * scans the page once when it loads, so it is added again each time the form mounts (client-side
 * navigation included).
 */
export function FormEmbed({ src, title, height }: { src?: string; title?: string; height?: number }) {
  const formId = src?.split('/').filter(Boolean).pop() ?? ''
  useEffect(() => {
    if (!formId) return
    const s = document.createElement('script')
    s.src = SCRIPT
    s.async = true
    s.dataset.formEmbed = formId
    document.body.appendChild(s)
    return () => s.remove()
  }, [formId])
  if (!src || !formId) return null
  const id = `inline-${formId}`
  return (
    <iframe
      src={src}
      style={{ width: '100%', height: `${height || 730}px`, border: 'none', borderRadius: 0, display: 'block' }}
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
      data-form-id={formId}
      data-cookie-consent="true"
      data-cookie-consent-provider="auto"
      title={title}
    />
  )
}

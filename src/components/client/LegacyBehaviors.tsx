'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'
import { initLegacy } from './legacy'

/** Runs the static site's page scripts on each page (renders nothing). */
export function LegacyBehaviors() {
  const pathname = usePathname()
  useEffect(() => initLegacy(), [pathname])
  return null
}

'use client'

import Image from 'next/image'
import { useEffect, useRef } from 'react'

/** Background image that drifts slightly on scroll, as data-parallax did on the static site. */
export function ParallaxImage(props: { src: string; width: number; height: number; alt?: string; sizes?: string }) {
  const ref = useRef<HTMLImageElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const tick = () => {
      const r = el.parentElement!.getBoundingClientRect()
      if (r.bottom > 0 && r.top < window.innerHeight) {
        const p = (r.top + r.height / 2 - window.innerHeight / 2) / window.innerHeight
        el.style.transform = `translate3d(0,${(p * -6).toFixed(2)}%,0)`
      }
    }
    const onScroll = () => requestAnimationFrame(tick)
    window.addEventListener('scroll', onScroll, { passive: true })
    tick()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return <Image ref={ref} src={props.src} width={props.width} height={props.height} alt={props.alt ?? ''} sizes={props.sizes ?? '100vw'} data-parallax="" />
}

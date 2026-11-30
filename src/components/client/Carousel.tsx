'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Scroll-snap carousel with arrows, dots and optional autoplay (paused on hover/focus/touch).
 * Slides are server-rendered children. Also handles "Read more" on clamped review cards.
 */
export function Carousel({ children, label, autoplay = 0, className = 'carousel' }: { children: React.ReactNode; label: string; autoplay?: number; className?: string }) {
  const root = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const [dots, setDots] = useState(0)
  const [current, setCurrent] = useState(0)
  const paused = useRef(false)

  const step = useCallback(() => {
    const t = track.current!
    const items = t.children
    return items.length > 1 ? (items[1] as HTMLElement).offsetLeft - (items[0] as HTMLElement).offsetLeft : t.clientWidth
  }, [])
  const maxIndex = useCallback(() => {
    const t = track.current!
    return Math.max(0, Math.round((t.scrollWidth - t.clientWidth) / step()))
  }, [step])
  const index = useCallback(() => Math.round(track.current!.scrollLeft / step()), [step])
  const go = useCallback(
    (i: number) => {
      const max = maxIndex()
      if (i > max) i = 0
      if (i < 0) i = max
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      track.current!.scrollTo({ left: i * step(), behavior: reduce ? 'auto' : 'smooth' })
    },
    [maxIndex, step],
  )

  useEffect(() => {
    const t = track.current!
    const r = root.current!
    const build = () => setDots(maxIndex() + 1)
    let raf = 0
    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => setCurrent(index()))
    }
    build()
    t.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', build)

    // Review cards: show "Read more" only when the text is clamped.
    const checkClamps = () =>
      r.querySelectorAll('.review-card').forEach((card) => {
        const text = card.querySelector('.review-text') as HTMLElement | null
        const btn = card.querySelector('.read-more') as HTMLButtonElement | null
        if (!text || !btn || card.classList.contains('is-expanded')) return
        btn.hidden = text.scrollHeight <= text.clientHeight + 2
      })
    const onClick = (e: MouseEvent) => {
      const btn = (e.target as Element).closest('.read-more') as HTMLButtonElement | null
      if (!btn) return
      const card = btn.closest('.review-card')!
      const open = card.classList.toggle('is-expanded')
      btn.textContent = open ? 'Read less' : 'Read more'
      btn.setAttribute('aria-expanded', String(open))
    }
    r.addEventListener('click', onClick)
    checkClamps()
    window.addEventListener('resize', checkClamps)
    document.fonts?.ready.then(checkClamps)

    // Autoplay while visible.
    let timer: ReturnType<typeof setInterval> | null = null
    const pause = () => (paused.current = true)
    const resume = () => (paused.current = false)
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let io: IntersectionObserver | null = null
    if (autoplay && !reduce) {
      ;['mouseenter', 'focusin', 'touchstart'].forEach((ev) => r.addEventListener(ev, pause, { passive: true }))
      ;['mouseleave', 'focusout'].forEach((ev) => r.addEventListener(ev, resume))
      io = new IntersectionObserver((entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting && !timer) timer = setInterval(() => !paused.current && go(index() + 1), autoplay)
          else if (!e.isIntersecting && timer) {
            clearInterval(timer)
            timer = null
          }
        }),
      )
      io.observe(r)
    }
    return () => {
      t.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', build)
      window.removeEventListener('resize', checkClamps)
      r.removeEventListener('click', onClick)
      io?.disconnect()
      if (timer) clearInterval(timer)
    }
  }, [autoplay, go, index, maxIndex])

  return (
    <div className={className} ref={root} aria-roledescription="carousel" aria-label={label} data-carousel="" data-managed="">
      <div
        className="carousel-track"
        tabIndex={0}
        ref={track}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') {
            e.preventDefault()
            go(index() + 1)
          }
          if (e.key === 'ArrowLeft') {
            e.preventDefault()
            go(index() - 1)
          }
        }}
      >
        {children}
      </div>
      <div className="carousel-controls">
        <button className="carousel-btn" type="button" aria-label="Previous" onClick={() => go(index() - 1)}>
          <svg>
            <use href="#i-left" />
          </svg>
        </button>
        <div className="carousel-dots">
          {Array.from({ length: dots }, (_, i) => (
            <button key={i} type="button" aria-label={`Go to slide ${i + 1}`} aria-current={i === current} onClick={() => go(i)} />
          ))}
        </div>
        <button className="carousel-btn" type="button" aria-label="Next" onClick={() => go(index() + 1)}>
          <svg>
            <use href="#i-right" />
          </svg>
        </button>
      </div>
    </div>
  )
}

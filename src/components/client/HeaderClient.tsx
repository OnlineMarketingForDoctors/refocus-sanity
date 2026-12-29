'use client'

import Image from 'next/image'
import NextLink from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

type L = { label?: string; href?: string }
export type HeaderNavItem = { key: string; link: L; overview?: L; groups: { key: string; heading?: string; links: (L & { key: string })[] }[] }
type Props = {
  logo?: { src: string; w: number; h: number; alt?: string }
  logoLight?: { src: string; w: number; h: number; alt?: string }
  siteName: string
  nav: HeaderNavItem[]
  phone?: string
  phoneLabel?: string
  cta?: L
}

const telHref = (p: string) => `tel:${p.replace(/[^\d+]/g, '').replace(/^0/, '+44')}`

/** Site header: scroll state, burger menu and dropdowns (client leaf). Markup mirrors the static site. */
export function HeaderClient({ logo, logoLight, siteName, nav, phone, phoneLabel, cta }: Props) {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [openSub, setOpenSub] = useState<string | null>(null)
  // A dropdown whose link was just clicked stays shut while the pointer is still over it (the CSS
  // opens dropdowns on :hover and :focus-within), until the pointer leaves that menu item.
  const [closedSub, setClosedSub] = useState<string | null>(null)
  const navRef = useRef<HTMLElement>(null)
  const pathname = usePathname()
  const current = (href?: string) => (href && href === pathname ? ('page' as const) : undefined)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false)
        setOpenSub(null)
      }
    }
    const onDocClick = (e: MouseEvent) => {
      if (!(e.target as Element).closest?.('.main-nav')) setOpenSub(null)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('click', onDocClick)
    return () => {
      window.removeEventListener('scroll', onScroll)
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('click', onDocClick)
    }
  }, [])

  const onNavClick = (e: React.MouseEvent) => {
    if ((e.target as Element).closest('a')) {
      setMenuOpen(false)
      setOpenSub(null)
      setClosedSub((e.target as Element).closest('.has-sub')?.getAttribute('data-key') ?? null)
      ;(document.activeElement as HTMLElement | null)?.blur()
    }
  }

  const toggle = (key: string, open: boolean) => (e: React.MouseEvent) => {
    e.stopPropagation()
    setClosedSub(null)
    setOpenSub(open ? null : key)
  }

  return (
    <header className={`site-header${scrolled ? ' is-scrolled' : ''}`} id="top">
      <div className="header-inner">
        <NextLink className="brand" href="/" aria-label={`${siteName}, home`}>
          {logoLight && <Image className="logo-light" src={logoLight.src} alt={logoLight.alt || siteName} width={logoLight.w} height={logoLight.h} sizes="190px" priority />}
          {logo && <Image className="logo-dark" src={logo.src} alt={logo.alt || siteName} width={logo.w} height={logo.h} sizes="190px" priority />}
        </NextLink>
        {cta?.href && (
          <NextLink className="btn btn-primary btn-mini" href={cta.href}>
            Book a free call
          </NextLink>
        )}

        <nav className={`main-nav${menuOpen ? ' is-open' : ''}`} id="main-nav" aria-label="Main" ref={navRef} onClick={onNavClick}>
          <ul>
            {nav.map((item) => {
              const label = item.link.label ?? ''
              if (!item.groups.length) {
                return (
                  <li key={item.key}>
                    <NextLink href={item.link.href ?? '#'} aria-current={current(item.link.href)}>{label}</NextLink>
                  </li>
                )
              }
              const open = openSub === item.key
              return (
                <li
                  key={item.key}
                  data-key={item.key}
                  className={`has-sub${open ? ' is-open' : ''}${closedSub === item.key ? ' is-closed' : ''}`}
                  onMouseLeave={() => {
                    if (closedSub === item.key) setClosedSub(null)
                    if (window.matchMedia('(min-width: 1400px)').matches) setOpenSub(null)
                  }}
                >
                  {item.link.href ? (
                    <NextLink href={item.link.href} aria-current={current(item.link.href)}>{label}</NextLink>
                  ) : (
                    // No page of its own: the label opens the dropdown, like the arrow beside it.
                    <button className="nav-label" type="button" aria-expanded={open} onClick={toggle(item.key, open)}>
                      {label}
                    </button>
                  )}
                  <button
                    className="sub-toggle"
                    type="button"
                    aria-expanded={open}
                    aria-label={`Show ${label} pages`}
                    {...(item.link.href ? {} : { tabIndex: -1, 'aria-hidden': true })}
                    onClick={toggle(item.key, open)}
                  />
                  <div className="sub">
                    <div className="sub-inner">
                      {item.groups.map((g) => (
                        <div className="sub-col" key={g.key}>
                          {g.heading && <p className="sub-heading">{g.heading}</p>}
                          <ul>
                            {g.links.map((l) => (
                              <li key={l.key}>
                                <NextLink href={l.href ?? '#'} aria-current={current(l.href)}>{l.label}</NextLink>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                      {item.overview?.href && (
                        <NextLink className="sub-overview" href={item.overview.href}>
                          {item.overview.label} <span aria-hidden="true">→</span>
                        </NextLink>
                      )}
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="header-actions">
          {phone && (
            <a className="header-phone" href={telHref(phone)}>
              <small>{(phoneLabel ?? 'Call us now').toUpperCase()}</small>
              <strong>{phone}</strong>
            </a>
          )}
          {cta?.href && (
            <NextLink className="btn btn-primary" href={cta.href}>
              {cta.label}
            </NextLink>
          )}
          {phone && (
            <a className="icon-btn" href={telHref(phone)} aria-label={`Call ${phone}`}>
              <svg>
                <use href="#i-phone" />
              </svg>
            </a>
          )}
          <button
            className="icon-btn menu-toggle"
            type="button"
            aria-controls="main-nav"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <svg>
              <use href={menuOpen ? '#i-close' : '#i-menu'} />
            </svg>
          </button>
        </div>
      </div>
    </header>
  )
}

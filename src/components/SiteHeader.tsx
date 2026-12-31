'use client'

import React, { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { Navigation, SiteSetting } from '@/payload-types'
import { isDocumentPath, isExternalHttpUrl, normalizeLocalSiteUrl, resolveMediaUrl, toLocalDocumentViewerUrl } from '@/lib/mediaUrl'
import { getModuleIdForPath, normalizePageLayoutConfig } from '@/lib/pageLayoutConfig'

interface Props {
  siteSettings: SiteSetting
  navigation: Navigation
  showHeaderAcharyas?: boolean | null
  showNewsTicker?: boolean | null
  pageLayoutConfig?: unknown
}

function isExternalHref(href: string) {
  return isExternalHttpUrl(href)
}

export function SiteHeader({
  siteSettings,
  navigation,
  showHeaderAcharyas = true,
  showNewsTicker = true,
  pageLayoutConfig,
}: Props) {
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [expandedMobile, setExpandedMobile] = useState<Record<string, boolean>>({})
  const [expandedDesktopMenu, setExpandedDesktopMenu] = useState<number | null>(null)
  const [dismissedDesktopMenu, setDismissedDesktopMenu] = useState<number | null>(null)
  const mobileToggleRef = useRef<HTMLButtonElement>(null)
  const mobileDialogRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!mobileOpen) return
    const dialog = mobileDialogRef.current
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialog?.querySelector<HTMLButtonElement>('button')?.focus()
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setMobileOpen(false)
      }
      if (event.key !== 'Tab' || !dialog) return
      const focusable = [...dialog.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')]
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first?.focus()
      }
    }
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('keydown', handleKey)
      document.body.style.overflow = previousOverflow
      mobileToggleRef.current?.focus({ preventScroll: true })
    }
  }, [mobileOpen])

  const layoutConfig = normalizePageLayoutConfig(pageLayoutConfig)
  const navOrderRank = new Map<string, number>()
  layoutConfig.pageOrder.forEach((id, idx) => navOrderRank.set(id, idx))

  const baseNavItems = (navigation?.items || [])
    .filter((item) => {
      if (item.show === false) return false
      const modId = getModuleIdForPath(item.href || '')
      if (modId && layoutConfig.pageVisibility[modId] === false) return false
      return true
    })
    .map((item) => {
      const isMediaMenu = item.href.replace(/\/+$/, '') === '/media' || item.label.toLowerCase() === 'media'
      const subItems = item.subItems || []
      if (!isMediaMenu || subItems.some((subItem) => subItem.href === '/media/announcements')) return item
      return {
        ...item,
        subItems: [
          ...subItems,
          { label: 'Announcements', href: '/media/announcements', openInNewTab: false },
        ],
      }
    })

  const navItems =
    navOrderRank.size > 0
      ? [...baseNavItems].sort((a, b) => {
          const ma = getModuleIdForPath(a.href || '')
          const mb = getModuleIdForPath(b.href || '')
          const ra = ma && navOrderRank.has(ma) ? (navOrderRank.get(ma) as number) : Number.MAX_SAFE_INTEGER
          const rb = mb && navOrderRank.has(mb) ? (navOrderRank.get(mb) as number) : Number.MAX_SAFE_INTEGER
          return ra - rb
        })
      : baseNavItems
  const marqueeItems = (siteSettings?.marqueeItems || []).filter((m) => m.active !== false)
  const acharyas = siteSettings?.acharyaPortraits || []
  const logoSrc = resolveMediaUrl(siteSettings?.logo)
  const naacBadgeSrc = resolveMediaUrl(siteSettings?.naacBadge)
  const isoBadgeSrc = resolveMediaUrl(siteSettings?.isoBadge)

  const toggleMobileItem = (key: string) => {
    setExpandedMobile((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const renderNavLink = (
    rawHref: string,
    label: string,
    openInNewTab?: boolean | null,
    hasChildren?: boolean,
    onClick?: React.MouseEventHandler<HTMLAnchorElement>,
  ) => {
    const href = toLocalDocumentViewerUrl(rawHref, label)
    const isDownload = !isExternalHref(href) && isDocumentPath(href)
    const ext = !isDownload && (Boolean(openInNewTab) || isExternalHref(href))
    const content = (
      <>
        {label}
        {hasChildren && (
          <svg className="icon icon-angle-down" aria-hidden="true" role="img" viewBox="0 0 24 24">
            <path d="M7 10l5 5 5-5z" />
          </svg>
        )}
      </>
    )

    if (!href || href === '#') {
      return (
        <a
          href="#"
          role="button"
          onClick={(event) => {
            event.preventDefault()
            onClick?.(event)
          }}
          onKeyDown={(event) => {
            if (event.key === ' ') {
              event.preventDefault()
              event.currentTarget.click()
            }
          }}
        >
          {content}
        </a>
      )
    }

    if (ext) {
      return (
        <a href={href} target="_blank" rel="noopener noreferrer" onClick={onClick}>
          {content}
        </a>
      )
    }

    if (isDownload) {
      return <a href={href} download onClick={(event) => { onClick?.(event); if (!event.defaultPrevented) setMobileOpen(false) }}>{content}</a>
    }

    return (
      <Link href={href} onClick={(event) => { onClick?.(event); if (!event.defaultPrevented) setMobileOpen(false) }}>
        {content}
      </Link>
    )
  }

  return (
    <>
      <header>
        <div className="top-head top-head-sticky">
          <div className="row">
            <div id="smoothmenu" className="ddsmoothmenu">
              <ul id="menu-main-menu" className="menu">
                {navItems.map((item, idx) => {
                  const subItems = item.subItems || []
                  const hasChildren = subItems.length > 0
                  const isActive =
                    item.href === '/'
                      ? pathname === '/'
                      : item.href !== '#' && pathname?.startsWith(item.href)

                  return (
                    <li
                      key={`${item.label}-${idx}`}
                      className={[
                        'menu-item',
                        item.isMegaMenu ? 'dept-wid' : '',
                        hasChildren ? 'menu-item-has-children' : '',
                        expandedDesktopMenu === idx ? 'is-touch-open' : '',
                        dismissedDesktopMenu === idx ? 'is-submenu-dismissed' : '',
                        isActive ? 'current-menu-item' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      onMouseLeave={() => {
                        if (dismissedDesktopMenu === idx) setDismissedDesktopMenu(null)
                        if (expandedDesktopMenu === idx) setExpandedDesktopMenu(null)
                      }}
                    >
                      {renderNavLink(item.href, item.label, item.openInNewTab, hasChildren, (event) => {
                        if (hasChildren && window.matchMedia('(hover: none)').matches) {
                          event.preventDefault()
                          setDismissedDesktopMenu(null)
                          setExpandedDesktopMenu((open) => open === idx ? null : idx)
                        }
                      })}
                      {hasChildren && (
                        <ul className="sub-menu" onClick={() => setDismissedDesktopMenu(idx)}>
                          {subItems.map((sub, sIdx) => {
                            const nested = sub.nestedItems || []
                            const subHasChildren = nested.length > 0
                            return (
                              <li
                                key={`${sub.label}-${sIdx}`}
                                className={
                                  subHasChildren ? 'menu-item menu-item-has-children' : 'menu-item'
                                }
                              >
                                {renderNavLink(sub.href, sub.label, sub.openInNewTab, subHasChildren)}
                                {subHasChildren && (
                                  <ul className="sub-menu">
                                    {nested.map((n, nIdx) => (
                                      <li key={`${n.label}-${nIdx}`} className="menu-item">
                                        {renderNavLink(n.href, n.label, n.openInNewTab, false)}
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </li>
                            )
                          })}
                        </ul>
                      )}
                    </li>
                  )
                })}
              </ul>
            </div>
          </div>
        </div>

        <div className="m-menu">
          <button type="button" ref={mobileToggleRef} aria-label="Open navigation menu"
            aria-expanded={mobileOpen} aria-controls="mobNav"
            onClick={() => setMobileOpen(true)}
          >
            <span className="mobile-menu-bars" aria-hidden="true">
              <span /> <span />
              <span />
            </span>
          </button>
        </div>
      </header>

      <div className="logo-pad">
        <div className="row">
          <div className="logo">
            {logoSrc && (
              <Link href="/">
                <img
                  src={logoSrc}
                  title={siteSettings?.collegeName || 'Sri Sankara Arts and Science College'}
                  alt={siteSettings?.collegeName || 'Sri Sankara Arts and Science College'}
                />
              </Link>
            )}
          </div>
          <div className="logo-rht">
            <ul>
              {naacBadgeSrc && <li>
                {siteSettings?.naacBadgeUrl ? <a
                  href={siteSettings.naacBadgeUrl}
                  aria-label="NAAC accreditation"
                  target={siteSettings?.naacBadgeUrl?.startsWith('http') ? '_blank' : undefined}
                  rel={siteSettings?.naacBadgeUrl?.startsWith('http') ? 'noopener noreferrer' : undefined}
                >
                  <img
                    src={naacBadgeSrc}
                    alt="NAAC accreditation"
                  />
                </a> : <img src={naacBadgeSrc} alt="NAAC accreditation" />}
              </li>}
              {isoBadgeSrc && <li>
                {siteSettings?.isoBadgeUrl ? <a
                  href={siteSettings.isoBadgeUrl}
                  aria-label="ISO certification"
                  target={siteSettings?.isoBadgeUrl?.startsWith('http') ? '_blank' : undefined}
                  rel={siteSettings?.isoBadgeUrl?.startsWith('http') ? 'noopener noreferrer' : undefined}
                >
                  <img
                    src={isoBadgeSrc}
                    alt="ISO certification"
                  />
                </a> : <img src={isoBadgeSrc} alt="ISO certification" />}
              </li>}
              {showHeaderAcharyas !== false &&
                acharyas.map((a, idx) => {
                  const portraitSrc = resolveMediaUrl(a.image)
                  if (!portraitSrc) return null
                  return (
                    <li key={idx}>
                      <img src={portraitSrc} alt={a.altText || ''} />
                    </li>
                  )
                })}
            </ul>
          </div>
        </div>
      </div>

      {/* quick news */}
      {showNewsTicker !== false && layoutConfig.sectionVisibility['setup-ticker'] !== false && (
        <section className="scroll-quick-news">
        <div className="row1">
          <div className="quick-news">
            <ul>
              <li>
                {(() => {
                  const raggingLabel =
                    siteSettings?.raggingBadgeLabel || 'National Ragging Prevention Programme'
                  const raggingHref = toLocalDocumentViewerUrl(
                    siteSettings?.raggingBadgeUrl || '/wp-uploads/2024/06/antiragging-information.pdf',
                    raggingLabel,
                  )
                  if (raggingHref.startsWith('/') && isDocumentPath(raggingHref)) {
                    return <a href={raggingHref} className="blink_me" download>{raggingLabel}</a>
                  }
                  if (raggingHref.startsWith('/')) {
                    return (
                      <Link href={raggingHref} className="blink_me">
                        {raggingLabel}
                      </Link>
                    )
                  }
                  return (
                    <a
                      target="_blank"
                      rel="noopener noreferrer"
                      href={raggingHref}
                      className="blink_me"
                    >
                      {raggingLabel}
                    </a>
                  )
                })()}
              </li>
            </ul>

            <div className="sankara-marquee-viewport">
              <div className="sankara-marquee-track">
                {[...marqueeItems, ...marqueeItems].map((item, i) => {
                  const isClone = i >= marqueeItems.length
                  const itemHref = toLocalDocumentViewerUrl(item.href, item.text)
                  const itemDownload = !isExternalHref(itemHref) && isDocumentPath(itemHref)
                  const isExt = !itemDownload && (Boolean(item.openInNewTab) || isExternalHref(itemHref))
                  const cloneProps = isClone
                    ? ({ 'aria-hidden': true, tabIndex: -1 } as const)
                    : ({} as const)
                  if (itemDownload) {
                    return <a key={`${item.text}-${i}`} href={itemHref} download {...cloneProps}>{item.text}</a>
                  }
                  return isExt ? (
                    <a
                      key={`${item.text}-${i}`}
                      href={itemHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      {...cloneProps}
                    >
                      {item.text}
                    </a>
                  ) : (
                    <Link key={`${item.text}-${i}`} href={itemHref} {...cloneProps}>
                      {item.text}
                    </Link>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
      )}

      {/* Mobile Navigation */}
      {mobileOpen && (
        <div
          id="mobNav"
          ref={mobileDialogRef}
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          className="mobNav"
          style={{
            display: 'block',
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            zIndex: 2000,
          }}
          onClick={() => setMobileOpen(false)}
        >
          <div
            style={{
              width: '300px',
              maxWidth: '85vw',
              height: '100%',
              background: '#fff',
              overflowY: 'auto',
              marginLeft: 'auto',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button type="button" className="mobile-menu-close" onClick={() => setMobileOpen(false)} aria-label="Close navigation menu">Close</button>
            <figure className="mobi-logo" style={{ padding: '10px', borderBottom: '1px solid #eee' }}>
              {logoSrc && (
                <Link href="/" onClick={() => setMobileOpen(false)}>
                  <img src={logoSrc} alt="" className="logo-m" />
                </Link>
              )}
            </figure>
            <ul className="menu" style={{ padding: 0, margin: 0 }}>
              {navItems.map((item, idx) => {
                const subItems = item.subItems || []
                const key = `m-${idx}`
                const isOpen = !!expandedMobile[key]
                return (
                  <li key={key} style={{ borderBottom: '1px solid #eee', padding: '10px 14px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      {renderNavLink(item.href, item.label, item.openInNewTab, subItems.length > 0, (event) => {
                        if (subItems.length > 0 && !isOpen) {
                          event.preventDefault()
                          toggleMobileItem(key)
                        }
                      })}
                      {subItems.length > 0 && (
                        <button
                          type="button"
                          aria-label={`${isOpen ? 'Collapse' : 'Expand'} ${item.label}`}
                          aria-expanded={isOpen}
                          onClick={() => toggleMobileItem(key)}
                          style={{
                            background: '#5f0030',
                            color: '#fff',
                            border: 'none',
                            padding: '2px 8px',
                            cursor: 'pointer',
                          }}
                        >
                          {isOpen ? '-' : '+'}
                        </button>
                      )}
                    </div>
                    {isOpen && subItems.length > 0 && (
                      <ul style={{ paddingLeft: '14px', marginTop: '8px' }}>
                        {subItems.map((sub, sIdx) => (
                          <li key={`${key}-${sIdx}`} style={{ padding: '6px 0' }}>
                            {renderNavLink(sub.href, sub.label, sub.openInNewTab, false)}
                            {!!sub.nestedItems?.length && (
                              <ul style={{ paddingLeft: '16px', margin: '6px 0 0' }}>
                                {sub.nestedItems.map((nested, nIdx) => (
                                  <li key={`${key}-${sIdx}-${nIdx}`} style={{ padding: '5px 0' }}>
                                    {renderNavLink(nested.href, nested.label, nested.openInNewTab, false)}
                                  </li>
                                ))}
                              </ul>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        </div>
      )}
    </>
  )
}

'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { Navigation, SiteSetting } from '@/payload-types'
import { isDocumentPath, isExternalHttpUrl, normalizeLocalSiteUrl, resolveMediaUrl, toLocalDocumentViewerUrl } from '@/lib/mediaUrl'

interface Props {
  siteSettings: SiteSetting
  navigation: Navigation
  showHeaderAcharyas?: boolean | null
  showNewsTicker?: boolean | null
}

function isExternalHref(href: string) {
  return isExternalHttpUrl(href)
}

export function SiteHeader({
  siteSettings,
  navigation,
  showHeaderAcharyas = true,
  showNewsTicker = true,
}: Props) {
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [expandedMobile, setExpandedMobile] = useState<Record<string, boolean>>({})
  const [expandedDesktopMenu, setExpandedDesktopMenu] = useState<number | null>(null)
  const [dismissedDesktopMenu, setDismissedDesktopMenu] = useState<number | null>(null)

  const navItems = (navigation?.items || [])
    .filter((item) => item.show !== false)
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
        <a onClick={onClick}>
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
          <a
            href="#mobNav"
            onClick={(e) => {
              e.preventDefault()
              setMobileOpen((v) => !v)
            }}
          >
            <div>
              <span /> <span />
              <span />
            </div>
          </a>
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
                <a
                  href={siteSettings?.naacBadgeUrl || 'javascript:void(0);'}
                  target={siteSettings?.naacBadgeUrl?.startsWith('http') ? '_blank' : undefined}
                  rel={siteSettings?.naacBadgeUrl?.startsWith('http') ? 'noopener noreferrer' : undefined}
                >
                  <img
                    src={naacBadgeSrc}
                    alt=""
                  />
                </a>
              </li>}
              {isoBadgeSrc && <li>
                <a
                  href={siteSettings?.isoBadgeUrl || 'javascript:void(0);'}
                  target={siteSettings?.isoBadgeUrl?.startsWith('http') ? '_blank' : undefined}
                  rel={siteSettings?.isoBadgeUrl?.startsWith('http') ? 'noopener noreferrer' : undefined}
                >
                  <img
                    src={isoBadgeSrc}
                    alt=""
                  />
                </a>
              </li>}
              {showHeaderAcharyas !== false &&
                acharyas.map((a, idx) => {
                  const portraitSrc = resolveMediaUrl(a.image)
                  if (!portraitSrc) return null
                  return (
                    <li key={idx}>
                      <a href="javascript:void(0);">
                        <img src={portraitSrc} alt={a.altText || ''} />
                      </a>
                    </li>
                  )
                })}
            </ul>
          </div>
        </div>
      </div>

      {/* quick news */}
      {showNewsTicker !== false && (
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
                  const itemHref = toLocalDocumentViewerUrl(item.href, item.text)
                  const itemDownload = !isExternalHref(itemHref) && isDocumentPath(itemHref)
                  const isExt = !itemDownload && (Boolean(item.openInNewTab) || isExternalHref(itemHref))
                  if (itemDownload) {
                    return <a key={`${item.text}-${i}`} href={itemHref} download>{item.text}</a>
                  }
                  return isExt ? (
                    <a
                      key={`${item.text}-${i}`}
                      href={itemHref}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {item.text}
                    </a>
                  ) : (
                    <Link key={`${item.text}-${i}`} href={itemHref}>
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

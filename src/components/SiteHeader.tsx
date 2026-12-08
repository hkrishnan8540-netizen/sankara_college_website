'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { Navigation, SiteSetting } from '@/payload-types'
import { isExternalHttpUrl, normalizeLocalSiteUrl, resolveMediaUrl, toLocalDocumentViewerUrl } from '@/lib/mediaUrl'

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

  const navItems = navigation?.items || []
  const marqueeItems = (siteSettings?.marqueeItems || []).filter((m) => m.active !== false)
  const acharyas = siteSettings?.acharyaPortraits || []

  const toggleMobileItem = (key: string) => {
    setExpandedMobile((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const renderNavLink = (
    rawHref: string,
    label: string,
    openInNewTab?: boolean | null,
    hasChildren?: boolean,
  ) => {
    const href = toLocalDocumentViewerUrl(rawHref, label)
    const isDocViewer = href.startsWith('/view-document')
    const ext = !isDocViewer && (Boolean(openInNewTab) || isExternalHref(href))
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
        <a>
          {content}
        </a>
      )
    }

    if (ext) {
      return (
        <a href={href} target="_blank" rel="noopener noreferrer">
          {content}
        </a>
      )
    }

    return (
      <Link href={href} onClick={() => setMobileOpen(false)}>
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
                        isActive ? 'current-menu-item' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                    >
                      {renderNavLink(item.href, item.label, item.openInNewTab, hasChildren)}
                      {hasChildren && (
                        <ul className="sub-menu">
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
            <Link href="/">
              <img
                src={resolveMediaUrl(siteSettings?.logo, '/api/media/file/logo.png')}
                title={siteSettings?.collegeName || 'Sri Sankara Arts and Science College'}
                alt={siteSettings?.collegeName || 'Sri Sankara Arts and Science College'}
              />
            </Link>
          </div>
          <div className="logo-rht">
            <ul>
              <li>
                <a
                  href={siteSettings?.naacBadgeUrl || 'javascript:void(0);'}
                  target={siteSettings?.naacBadgeUrl?.startsWith('http') ? '_blank' : undefined}
                  rel={siteSettings?.naacBadgeUrl?.startsWith('http') ? 'noopener noreferrer' : undefined}
                >
                  <img
                    src={resolveMediaUrl(siteSettings?.naacBadge, '/api/media/file/naac-img.png')}
                    alt=""
                  />
                </a>
              </li>
              <li>
                <a
                  href={siteSettings?.isoBadgeUrl || 'javascript:void(0);'}
                  target={siteSettings?.isoBadgeUrl?.startsWith('http') ? '_blank' : undefined}
                  rel={siteSettings?.isoBadgeUrl?.startsWith('http') ? 'noopener noreferrer' : undefined}
                >
                  <img
                    src={resolveMediaUrl(siteSettings?.isoBadge, '/api/media/file/iso-img.png')}
                    alt=""
                  />
                </a>
              </li>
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
                  const isExt = !itemHref.startsWith('/view-document') && (Boolean(item.openInNewTab) || isExternalHref(itemHref))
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
              <Link href="/" onClick={() => setMobileOpen(false)}>
                <img
                  src={resolveMediaUrl(siteSettings?.logo, '/api/media/file/logo.png')}
                  alt=""
                  className="logo-m"
                />
              </Link>
            </figure>
            <ul className="menu" style={{ padding: 0, margin: 0 }}>
              {navItems.map((item, idx) => {
                const subItems = item.subItems || []
                const key = `m-${idx}`
                const isOpen = !!expandedMobile[key]
                return (
                  <li key={key} style={{ borderBottom: '1px solid #eee', padding: '10px 14px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      {renderNavLink(item.href, item.label, item.openInNewTab, false)}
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

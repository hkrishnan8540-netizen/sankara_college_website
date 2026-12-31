'use client'

import React, { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { formatAdminURL } from 'payload/shared'
import { Hamburger, Link, NavGroup, useConfig, useNav } from '@payloadcms/ui'
import { Spinner } from './loading'
import {
  Bell,
  BookOpen,
  Building2,
  ClipboardCheck,
  ClipboardList,
  FileText,
  Folder,
  FolderOpen,
  GraduationCap,
  Home,
  Images,
  Landmark,
  LayoutDashboard,
  Mail,
  Menu,
  Newspaper,
  Palette,
  Radio,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react'

export type NavEntityItem = {
  slug: string
  type: 'collections' | 'globals'
  label: string
  count?: number
}

export type AdminNavGroupData = {
  label: string
  cleanLabel: string
  entities: NavEntityItem[]
}

const NAV_COLLAPSE_STORAGE_KEY = 'sankara-admin-nav-collapsed'

function renderEntityIcon(slug: string) {
  const props = { size: 15, strokeWidth: 1.9, className: 'sankara-nav-icon', 'aria-hidden': true as const }
  switch (slug) {
    case 'homepage':
      return <Home {...props} />
    case 'website-design':
      return <Palette {...props} />
    case 'navigation':
      return <Menu {...props} />
    case 'site-settings':
      return <Settings {...props} />
    case 'about-us':
      return <Landmark {...props} />
    case 'departments':
      return <Building2 {...props} />
    case 'courses':
      return <GraduationCap {...props} />
    case 'admissions-portal':
      return <ClipboardCheck {...props} />
    case 'activities-portal':
      return <Sparkles {...props} />
    case 'academics-portal':
      return <BookOpen {...props} />
    case 'nirf-iqac-portal':
      return <ShieldCheck {...props} />
    case 'pages':
      return <FileText {...props} />
    case 'media-portal':
      return <Radio {...props} />
    case 'news':
      return <Newspaper {...props} />
    case 'circulars':
      return <Bell {...props} />
    case 'gallery-albums':
      return <Images {...props} />
    case 'media':
      return <FolderOpen {...props} />
    case 'admission-applications':
      return <ClipboardList {...props} />
    case 'contact-inquiries':
      return <Mail {...props} />
    case 'users':
      return <Users {...props} />
    default:
      return <Folder {...props} />
  }
}

export function AdminNavClient({ navGroups }: { navGroups: AdminNavGroupData[] }) {
  const pathname = usePathname() || '/admin'
  const {
    config: {
      routes: { admin: adminRoute = '/admin' },
    },
  } = useConfig()

  const { hydrated, navOpen, navRef, setNavOpen, shouldAnimate } = useNav()
  const [pendingHref, setPendingHref] = useState<string | null>(null)

  useEffect(() => {
    setPendingHref(null)
  }, [pathname])

  // Track user clicks on Payload's header hamburger so manual collapse is respected across navigation
  useEffect(() => {
    if (typeof window === 'undefined') return
    const handleToggleClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null
      if (!target) return
      const toggler = target.closest('.nav-toggler, .nav__mobile-close')
      if (!toggler) return
      if (navOpen) {
        window.sessionStorage.setItem(NAV_COLLAPSE_STORAGE_KEY, '1')
      } else {
        window.sessionStorage.removeItem(NAV_COLLAPSE_STORAGE_KEY)
      }
    }
    document.addEventListener('click', handleToggleClick, true)
    return () => document.removeEventListener('click', handleToggleClick, true)
  }, [navOpen])

  // Keep Side Nav open on desktop/laptop viewports (>= 960px) after Payload's async breakpoint/preference settle
  useEffect(() => {
    if (!hydrated || typeof window === 'undefined') return
    if (window.innerWidth < 960) return
    if (window.sessionStorage.getItem(NAV_COLLAPSE_STORAGE_KEY) === '1') return

    if (!navOpen) {
      const timer = window.setTimeout(() => {
        if (
          window.innerWidth >= 960 &&
          window.sessionStorage.getItem(NAV_COLLAPSE_STORAGE_KEY) !== '1'
        ) {
          setNavOpen(true)
        }
      }, 40)
      return () => window.clearTimeout(timer)
    }
  }, [hydrated, navOpen, pathname, setNavOpen])

  const baseClass = 'nav'
  const wrapperClass = [
    baseClass,
    navOpen && `${baseClass}--nav-open`,
    shouldAnimate && `${baseClass}--nav-animate`,
    hydrated && `${baseClass}--nav-hydrated`,
  ]
    .filter(Boolean)
    .join(' ')

  const dashboardHref = formatAdminURL({ adminRoute, path: '' }) || '/admin'
  const isDashboardActive = pathname === dashboardHref || pathname === `${dashboardHref}/`

  return (
    <aside className={wrapperClass} inert={!navOpen ? true : undefined}>
      <div className={`${baseClass}__scroll`} ref={navRef}>
        <nav className={`${baseClass}__wrap sankara-sidebar-nav`} aria-label="CMS Admin Navigation">
          <div className="sankara-nav-brand">
            <div className="sankara-nav-brand-top">
              <img src="/api/media/file/logo.png" alt="Sri Sankara College Crest" />
            </div>
            <div className="sankara-nav-brand-meta">
              <span className="sankara-nav-brand-title">Sri Sankara CMS</span>
              <span className="sankara-nav-brand-sub">Admin Portal</span>
            </div>
          </div>

          <Link
            href={dashboardHref}
            id="nav-dashboard"
            className={`${baseClass}__link sankara-nav-item sankara-nav-dashboard${
              isDashboardActive ? ' sankara-nav-item--active' : ''
            }`}
          >
            {isDashboardActive && <div className={`${baseClass}__link-indicator`} />}
            <LayoutDashboard size={16} strokeWidth={2} className="sankara-nav-icon" aria-hidden="true" />
            <span className={`${baseClass}__link-label`}>Dashboard</span>
          </Link>

          <div className="sankara-nav-divider" />

          {navGroups.map((group) => (
            <NavGroup key={group.label} label={group.cleanLabel} isOpen={true}>
              {group.entities.map((entity) => {
                const href =
                  entity.type === 'collections'
                    ? formatAdminURL({ adminRoute, path: `/collections/${entity.slug}` })
                    : formatAdminURL({ adminRoute, path: `/globals/${entity.slug}` })
                const id =
                  entity.type === 'collections'
                    ? `nav-${entity.slug}`
                    : `nav-global-${entity.slug}`
                const isActive =
                  pathname === href ||
                  (pathname.startsWith(`${href}/`) && ['/', undefined].includes(pathname[href.length]))

                return (
                  <Link
                    key={id}
                    href={href}
                    id={id}
                    className={`${baseClass}__link sankara-nav-item${
                      isActive ? ' sankara-nav-item--active' : ''
                    }`}
                    onClick={() => {
                      if (!isActive) setPendingHref(href)
                    }}
                  >
                    {isActive && <div className={`${baseClass}__link-indicator`} />}
                    {pendingHref === href && !isActive ? (
                      <Spinner size="xs" label="Loading page" className="sankara-nav-icon" />
                    ) : (
                      renderEntityIcon(entity.slug)
                    )}
                    <span className={`${baseClass}__link-label sankara-nav-label`}>
                      <span>{entity.label}</span>
                      {typeof entity.count === 'number' && (
                        <span className="sankara-nav-badge">{entity.count}</span>
                      )}
                    </span>
                  </Link>
                )
              })}
            </NavGroup>
          ))}
        </nav>
      </div>

      <div className={`${baseClass}__header`}>
        <div className={`${baseClass}__header-content`}>
          <button
            type="button"
            className={`${baseClass}__mobile-close`}
            aria-label="Close navigation menu"
            tabIndex={!navOpen ? -1 : undefined}
            onClick={() => {
              if (typeof window !== 'undefined') {
                window.sessionStorage.setItem(NAV_COLLAPSE_STORAGE_KEY, '1')
              }
              setNavOpen(false)
            }}
          >
            <Hamburger isActive={true} />
          </button>
        </div>
      </div>
    </aside>
  )
}

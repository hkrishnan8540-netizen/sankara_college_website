'use client'

import React, { useMemo, useState } from 'react'
import {
  Bell,
  BookOpen,
  Building2,
  ClipboardCheck,
  FilePlus2,
  FileText,
  FolderOpen,
  GraduationCap,
  Home,
  Images,
  Inbox,
  Landmark,
  Layers,
  LayoutDashboard,
  Mail,
  Newspaper,
  Palette,
  Settings,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'

export interface SiteSectionItem {
  id: string
  title: string
  detail: string
  editHref: string
  liveHref?: string
}

export interface SiteSubPage {
  id: string
  title: string
  livePath: string
  badge?: string
  sections: SiteSectionItem[]
}

export interface SitePageGroup {
  id: string
  title: string
  livePath: string
  summary: string
  subPages: SiteSubPage[]
}

export interface AdminDirectorySnapshot {
  stats: {
    pagesCount: number
    subPagesCount: number
    sectionsCount: number
    mediaFiles: number
    applications: number
    inquiries: number
    totalDbPages: number
    departmentsCount: number
    coursesCount: number
    newsCount: number
    circularsCount: number
    galleryPhotos: number
  }
  hostedUrl: string
  pageGroups: SitePageGroup[]
  extraPages: {
    id: number | string
    title: string
    path: string
    section: string
    status: string
  }[]
}

interface SearchHit {
  pageTitle: string
  subPageTitle: string
  sectionTitle: string
  path: string
  editHref: string
}

function renderPageGroupIcon(pageId: string) {
  const props = { size: 17, strokeWidth: 2, 'aria-hidden': true as const }
  switch (pageId) {
    case 'home':
      return <Home {...props} />
    case 'about-us':
      return <Landmark {...props} />
    case 'departments':
      return <Building2 {...props} />
    case 'courses':
      return <GraduationCap {...props} />
    case 'admission':
      return <ClipboardCheck {...props} />
    case 'activities':
      return <Sparkles {...props} />
    case 'academics':
      return <BookOpen {...props} />
    case 'media':
      return <Newspaper {...props} />
    case 'nirf':
      return <ShieldCheck {...props} />
    case 'gallery':
      return <Images {...props} />
    case 'contact':
      return <Mail {...props} />
    case 'site-setup':
      return <Settings {...props} />
    default:
      return <FileText {...props} />
  }
}

export function WebsiteUiExplorer({ data }: { data: AdminDirectorySnapshot }) {
  const [selectedPageId, setSelectedPageId] = useState<string | null>(null)
  const [selectedSubPageId, setSelectedSubPageId] = useState<string | null>(null)
  const [subFilter, setSubFilter] = useState('')
  const [globalQuery, setGlobalQuery] = useState('')

  const activePage = useMemo(
    () => (selectedPageId ? data.pageGroups.find((g) => g.id === selectedPageId) || null : null),
    [data.pageGroups, selectedPageId],
  )

  const filteredSubPages = useMemo(() => {
    if (!activePage) return []
    const q = subFilter.trim().toLowerCase()
    if (!q) return activePage.subPages
    return activePage.subPages.filter(
      (sp) =>
        sp.title.toLowerCase().includes(q) ||
        sp.livePath.toLowerCase().includes(q) ||
        sp.sections.some((sec) => sec.title.toLowerCase().includes(q)),
    )
  }, [activePage, subFilter])

  const activeSubPage = useMemo(
    () =>
      activePage && selectedSubPageId
        ? activePage.subPages.find((sp) => sp.id === selectedSubPageId) || null
        : null,
    [activePage, selectedSubPageId],
  )

  const openPage = (pg: SitePageGroup) => {
    setSelectedPageId(pg.id)
    setSubFilter('')
    if (pg.subPages.length === 1) {
      setSelectedSubPageId(pg.subPages[0].id)
    } else {
      setSelectedSubPageId(null)
    }
  }

  const goHomeLevel = () => {
    setSelectedPageId(null)
    setSelectedSubPageId(null)
    setSubFilter('')
  }

  const goSubPagesLevel = () => {
    setSelectedSubPageId(null)
  }

  const globalHits: SearchHit[] = useMemo(() => {
    const q = globalQuery.trim().toLowerCase()
    if (!q) return []

    const hits: SearchHit[] = []
    for (const pg of data.pageGroups) {
      for (const sp of pg.subPages) {
        const spMatches =
          sp.title.toLowerCase().includes(q) || sp.livePath.toLowerCase().includes(q)
        for (const sec of sp.sections) {
          if (
            spMatches ||
            pg.title.toLowerCase().includes(q) ||
            sec.title.toLowerCase().includes(q) ||
            sec.detail.toLowerCase().includes(q)
          ) {
            hits.push({
              pageTitle: pg.title,
              subPageTitle: sp.title,
              sectionTitle: sec.title,
              path: sec.liveHref || sp.livePath,
              editHref: sec.editHref,
            })
          }
        }
      }
    }

    for (const p of data.extraPages) {
      if (p.title.toLowerCase().includes(q) || p.path.toLowerCase().includes(q)) {
        hits.push({
          pageTitle: `Page Record (${p.section})`,
          subPageTitle: p.title,
          sectionTitle: `Status: ${p.status}`,
          path: `/${p.path}`,
          editHref: `/admin/collections/pages/${p.id}`,
        })
      }
    }

    return hits.slice(0, 18)
  }, [globalQuery, data.pageGroups, data.extraPages])

  return (
    <div className="cms-dashboard-wrap">
      {/* Main Dashboard Header */}
      <section className="cms-shell">
        <div className="cms-header">
          <div className="cms-header-text">
            <div className="cms-status-line">
              <LayoutDashboard size={14} strokeWidth={2.2} aria-hidden="true" />
              <span>
                Payload CMS Admin &middot; {data.stats.pagesCount} Modules &middot;{' '}
                {data.stats.subPagesCount} Sub-Pages &middot; {data.stats.sectionsCount} Sections
              </span>
            </div>
            <h1>Admin Dashboard</h1>
            <p>
              Manage all website pages, sub-pages, departments, media, and submissions inside Payload CMS.
            </p>
          </div>

          <div className="cms-toolbar-actions">
            <a href="/admin/collections/pages/create" className="cms-btn cms-btn-primary">
              <FilePlus2 size={14} strokeWidth={2} />
              <span>New Page</span>
            </a>
            <a href="/admin/collections/news/create" className="cms-btn cms-btn-secondary">
              <Newspaper size={14} strokeWidth={2} />
              <span>Add News</span>
            </a>
            <a href="/admin/collections/circulars/create" className="cms-btn cms-btn-secondary">
              <Bell size={14} strokeWidth={2} />
              <span>Add Circular</span>
            </a>
            <a href="/admin/collections/media" className="cms-btn cms-btn-secondary">
              <FolderOpen size={14} strokeWidth={2} />
              <span>Media Library ({data.stats.mediaFiles})</span>
            </a>
            <a href="/admin/globals/website-design" className="cms-btn cms-btn-secondary">
              <Palette size={14} strokeWidth={2} />
              <span>Design &amp; Colors</span>
            </a>
            <a href="/admin/globals/site-settings?tab=5" className="cms-btn cms-btn-secondary">
              <Settings size={14} strokeWidth={2} />
              <span>Hosting &amp; SEO</span>
            </a>
          </div>
        </div>

        {/* Dashboard KPI Overview Cards */}
        <div className="cms-kpi-grid">
          <a href="/admin/collections/pages" className="cms-kpi-card">
            <div className="cms-kpi-icon is-navy">
              <Layers size={20} strokeWidth={2} />
            </div>
            <div className="cms-kpi-content">
              <span className="cms-kpi-label">Website Pages</span>
              <strong className="cms-kpi-value">{data.stats.totalDbPages}</strong>
              <span className="cms-kpi-sub">
                {data.stats.pagesCount} main modules &middot; {data.stats.subPagesCount} sub-pages
              </span>
            </div>
          </a>

          <a href="/admin/collections/departments" className="cms-kpi-card">
            <div className="cms-kpi-icon is-blue">
              <GraduationCap size={20} strokeWidth={2} />
            </div>
            <div className="cms-kpi-content">
              <span className="cms-kpi-label">Departments &amp; Courses</span>
              <strong className="cms-kpi-value">
                {data.stats.departmentsCount} / {data.stats.coursesCount}
              </strong>
              <span className="cms-kpi-sub">
                {data.stats.departmentsCount} departments &middot; {data.stats.coursesCount} courses
              </span>
            </div>
          </a>

          <a href="/admin/collections/media" className="cms-kpi-card">
            <div className="cms-kpi-icon is-slate">
              <FolderOpen size={20} strokeWidth={2} />
            </div>
            <div className="cms-kpi-content">
              <span className="cms-kpi-label">Updates &amp; Media Assets</span>
              <strong className="cms-kpi-value">{data.stats.mediaFiles}</strong>
              <span className="cms-kpi-sub">
                {data.stats.newsCount} news &middot; {data.stats.circularsCount} circulars &middot;{' '}
                {data.stats.galleryPhotos} gallery photos
              </span>
            </div>
          </a>

          <a href="/admin/collections/admission-applications" className="cms-kpi-card">
            <div className="cms-kpi-icon is-maroon">
              <Inbox size={20} strokeWidth={2} />
            </div>
            <div className="cms-kpi-content">
              <span className="cms-kpi-label">Form Submissions</span>
              <strong className="cms-kpi-value">
                {data.stats.applications + data.stats.inquiries}
              </strong>
              <span className="cms-kpi-sub">
                {data.stats.applications} admissions &middot; {data.stats.inquiries} enquiries
              </span>
            </div>
          </a>
        </div>

        {/* Search Bar */}
        <div className="cms-search-bar">
          <input
            type="search"
            value={globalQuery}
            onChange={(e) => setGlobalQuery(e.target.value)}
            placeholder="Search any page, sub-page, or section (e.g. Computer Science, Staff Details, Syllabus, Fee Structure, NSS)..."
            aria-label="Search website pages, sub-pages, and sections"
          />
          {globalQuery && (
            <button type="button" className="cms-btn cms-btn-secondary" onClick={() => setGlobalQuery('')}>
              Clear
            </button>
          )}
        </div>

        {/* Mode 1: Global Search Results */}
        {globalQuery.trim() ? (
          <div className="cms-body">
            <div className="cms-step-bar">
              <strong>
                Search results for &ldquo;{globalQuery}&rdquo; ({globalHits.length})
              </strong>
            </div>
            {globalHits.length > 0 ? (
              <div className="cms-grid-3">
                {globalHits.map((hit, idx) => (
                  <div key={idx} className="cms-card">
                    <div className="cms-card-eyebrow">
                      {hit.pageTitle} &rsaquo; {hit.subPageTitle}
                    </div>
                    <h3>{hit.sectionTitle}</h3>
                    <div className="cms-card-path" title={hit.path}>
                      {hit.path}
                    </div>
                    <div className="cms-card-footer">
                      <a href={hit.editHref} className="cms-btn cms-btn-primary">
                        Edit in Payload CMS &rarr;
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="cms-empty">No matching pages, sub-pages, or sections found.</div>
            )}
          </div>
        ) : !activePage ? (
          /* Mode 2: Level 1 — Website Pages Grid */
          <div className="cms-body">
            <div className="cms-step-bar">
              <strong>Pages &amp; Sections Explorer ({data.pageGroups.length} Modules)</strong>
              <span className="cms-step-path">Click any module to open its sub-pages and sections</span>
            </div>
            <div className="cms-grid-3">
              {data.pageGroups.map((pg, idx) => (
                <div
                  key={pg.id}
                  role="button"
                  tabIndex={0}
                  className="cms-card cms-card-clickable"
                  onClick={() => openPage(pg)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      openPage(pg)
                    }
                  }}
                >
                  <div className="cms-card-top">
                    <div className="cms-card-icon-wrap">
                      <span className="cms-card-icon-badge">{renderPageGroupIcon(pg.id)}</span>
                      <span className="cms-num-pill">{String(idx + 1).padStart(2, '0')}</span>
                    </div>
                    <span className="cms-count-pill">
                      {pg.subPages.length === 1
                        ? `${pg.subPages[0].sections.length} Sections`
                        : `${pg.subPages.length} Sub-Pages`}
                    </span>
                  </div>
                  <h3>{pg.title}</h3>
                  <p>{pg.summary}</p>
                  <div className="cms-card-path" title={pg.livePath}>
                    Route: {pg.livePath}
                  </div>
                  <div className="cms-card-footer">
                    <span className="cms-link-hint">
                      {pg.subPages.length === 1 ? 'Open Sections →' : 'Open Sub-Pages →'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : !activeSubPage ? (
          /* Mode 3: Level 2 — Sub-Pages inside Selected Page */
          <div className="cms-body">
            <div className="cms-breadcrumb-row">
              <div className="cms-breadcrumbs">
                <button type="button" onClick={goHomeLevel}>
                  Dashboard
                </button>
                <span>/</span>
                <strong>{activePage.title}</strong>
              </div>
              <div className="cms-breadcrumb-actions">
                <button type="button" className="cms-btn cms-btn-secondary" onClick={goHomeLevel}>
                  &larr; Back to Pages
                </button>
              </div>
            </div>

            <div className="cms-step-bar is-split">
              <strong>
                Sub-Pages in {activePage.title} ({filteredSubPages.length})
              </strong>
              {activePage.subPages.length > 6 && (
                <input
                  type="search"
                  className="cms-inline-filter"
                  value={subFilter}
                  onChange={(e) => setSubFilter(e.target.value)}
                  placeholder={`Filter ${activePage.title} sub-pages...`}
                />
              )}
            </div>

            <div className="cms-grid-3">
              {filteredSubPages.map((sp) => (
                <div
                  key={sp.id}
                  role="button"
                  tabIndex={0}
                  className="cms-card cms-card-clickable"
                  onClick={() => setSelectedSubPageId(sp.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      setSelectedSubPageId(sp.id)
                    }
                  }}
                >
                  <div className="cms-card-top">
                    <span className="cms-card-icon-badge">{renderPageGroupIcon(activePage.id)}</span>
                    <span className="cms-count-pill">
                      {sp.badge || `${sp.sections.length} Sections`}
                    </span>
                  </div>
                  <h3>{sp.title}</h3>
                  <div className="cms-card-path" title={sp.livePath}>
                    Route: {sp.livePath}
                  </div>
                  <div className="cms-card-footer">
                    <span className="cms-link-hint">
                      Open {sp.sections.length} {sp.sections.length === 1 ? 'Section' : 'Sections'} →
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* Mode 4: Level 3 — Editable Sections inside Selected Sub-Page */
          <div className="cms-body">
            <div className="cms-breadcrumb-row">
              <div className="cms-breadcrumbs">
                <button type="button" onClick={goHomeLevel}>
                  Dashboard
                </button>
                <span>/</span>
                {activePage.subPages.length > 1 ? (
                  <>
                    <button type="button" onClick={goSubPagesLevel}>
                      {activePage.title}
                    </button>
                    <span>/</span>
                  </>
                ) : null}
                <strong>{activeSubPage.title}</strong>
              </div>
              <div className="cms-breadcrumb-actions">
                <button
                  type="button"
                  className="cms-btn cms-btn-secondary"
                  onClick={activePage.subPages.length > 1 ? goSubPagesLevel : goHomeLevel}
                >
                  &larr; Back to {activePage.subPages.length > 1 ? activePage.title : 'Pages'}
                </button>
              </div>
            </div>

            <div className="cms-step-bar">
              <strong>
                Sections in {activeSubPage.title} ({activeSubPage.sections.length})
              </strong>
              <span className="cms-step-path">Route: {activeSubPage.livePath}</span>
            </div>

            <div className="cms-sections-stack">
              {activeSubPage.sections.map((sec) => (
                <div key={sec.id} className="cms-section-row">
                  <div className="cms-section-info">
                    <h3>{sec.title}</h3>
                    <p>{sec.detail}</p>
                  </div>
                  <div className="cms-section-btns">
                    <a href={sec.editHref} className="cms-btn cms-btn-primary">
                      Edit Section &rarr;
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  )
}

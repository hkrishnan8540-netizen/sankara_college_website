'use client'

import React, { useCallback, useMemo, useRef, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Bell,
  BookOpen,
  Building2,
  Check,
  ClipboardCheck,
  ExternalLink,
  FilePlus2,
  FileText,
  FolderOpen,
  GraduationCap,
  GripVertical,
  Home,
  Images,
  Inbox,
  Landmark,
  Layers,
  Mail,
  Newspaper,
  Palette,
  Pencil,
  Plus,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import {
  orderByIds,
  type CustomSectionItem,
  type CustomSectionStyle,
  type PageLayoutConfig,
} from '@/lib/pageLayoutConfig'
import { RichParagraphEditor } from './RichParagraphEditor'
import { dispatchAdminToast } from '@/lib/adminLoading'
import { ButtonLoader, EmptyState, Spinner } from './loading'

export interface SiteSectionItem {
  id: string
  title: string
  detail: string
  editHref: string
  liveHref?: string
  isCustom?: boolean
  customData?: CustomSectionItem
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
  initialLayout: PageLayoutConfig
}

interface SearchHit {
  pageTitle: string
  subPageTitle: string
  sectionTitle: string
  path: string
  editHref: string
}

interface SectionDraft {
  id?: string
  title: string
  body: string
  style: CustomSectionStyle
  enabled: boolean
  imageUrl: string
  ctaLabel: string
  ctaHref: string
}

const EMPTY_DRAFT: SectionDraft = {
  title: '',
  body: '',
  style: 'standard',
  enabled: true,
  imageUrl: '',
  ctaLabel: '',
  ctaHref: '',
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

function reorderList<T>(list: T[], fromIndex: number, toIndex: number): T[] {
  if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || fromIndex >= list.length || toIndex >= list.length) {
    return list
  }
  const next = [...list]
  const [moved] = next.splice(fromIndex, 1)
  next.splice(toIndex, 0, moved)
  return next
}

export function WebsiteUiExplorer({ data }: { data: AdminDirectorySnapshot }) {
  const [selectedPageId, setSelectedPageId] = useState<string | null>(null)
  const [selectedSubPageId, setSelectedSubPageId] = useState<string | null>(null)
  const [subFilter, setSubFilter] = useState('')
  const [globalQuery, setGlobalQuery] = useState('')

  const [layout, setLayout] = useState<PageLayoutConfig>(data.initialLayout)
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [saveError, setSaveError] = useState('')
  const saveTimerRef = useRef<number | null>(null)
  const latestLayoutRef = useRef<PageLayoutConfig>(data.initialLayout)

  // Drag-and-drop state (shared safely by scope)
  const [dragState, setDragState] = useState<{ scope: string; id: string } | null>(null)
  const [dragOverId, setDragOverId] = useState<string | null>(null)

  // Add/Edit custom section modal state
  const [modalOpen, setModalOpen] = useState(false)
  const [modalSubPageId, setModalSubPageId] = useState<string | null>(null)
  const [modalSubPagePath, setModalSubPagePath] = useState<string>('/')
  const [modalSubPageTitle, setModalSubPageTitle] = useState<string>('')
  const [draft, setDraft] = useState<SectionDraft>(EMPTY_DRAFT)
  const [draftError, setDraftError] = useState('')
  const [modalSaving, setModalSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const persistLayout = useCallback(async (nextLayout: PageLayoutConfig, toastTitle?: string) => {
    setSaveState('saving')
    setSaveError('')
    try {
      const res = await fetch('/portal-api/page-layout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ layout: nextLayout }),
      })
      const body = await res.json().catch(() => ({}))
      if (!res.ok || !body?.ok) {
        throw new Error(body?.error || 'Could not save layout changes.')
      }
      setSaveState('saved')
      if (toastTitle) {
        dispatchAdminToast({ type: 'success', title: toastTitle })
      }
      try {
        if ('BroadcastChannel' in window) {
          const ch = new BroadcastChannel('sankara-site-live-refresh')
          ch.postMessage({ type: 'site-updated', at: Date.now() })
          ch.close()
        }
      } catch {
        // Fallback below
      }
      try {
        window.localStorage.setItem('sankara-site-updated', String(Date.now()))
      } catch {
        // Ignore storage restrictions
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Save failed'
      setSaveState('error')
      setSaveError(message)
      dispatchAdminToast({ type: 'error', title: 'Could not save layout', message })
    }
  }, [])

  const commitLayout = useCallback(
    (updater: (prev: PageLayoutConfig) => PageLayoutConfig, immediate = false) => {
      setLayout((prev) => {
        const next = updater(prev)
        latestLayoutRef.current = next
        if (saveTimerRef.current) {
          window.clearTimeout(saveTimerRef.current)
          saveTimerRef.current = null
        }
        if (immediate) {
          void persistLayout(next)
        } else {
          setSaveState('saving')
          saveTimerRef.current = window.setTimeout(() => {
            void persistLayout(latestLayoutRef.current)
          }, 220)
        }
        return next
      })
    },
    [persistLayout],
  )

  const orderedPageGroups = useMemo(
    () => orderByIds(data.pageGroups, layout.pageOrder),
    [data.pageGroups, layout.pageOrder],
  )

  const activePage = useMemo(
    () => (selectedPageId ? orderedPageGroups.find((g) => g.id === selectedPageId) || null : null),
    [orderedPageGroups, selectedPageId],
  )

  const orderedSubPages = useMemo(() => {
    if (!activePage) return []
    return orderByIds(activePage.subPages, layout.subPageOrder[activePage.id])
  }, [activePage, layout.subPageOrder])

  const filteredSubPages = useMemo(() => {
    const q = subFilter.trim().toLowerCase()
    if (!q) return orderedSubPages
    return orderedSubPages.filter(
      (sp) =>
        sp.title.toLowerCase().includes(q) ||
        sp.livePath.toLowerCase().includes(q) ||
        sp.sections.some((sec) => sec.title.toLowerCase().includes(q)),
    )
  }, [orderedSubPages, subFilter])

  const activeSubPage = useMemo(
    () =>
      activePage && selectedSubPageId
        ? orderedSubPages.find((sp) => sp.id === selectedSubPageId) || null
        : null,
    [activePage, orderedSubPages, selectedSubPageId],
  )

  const getCombinedOrderedSections = useCallback(
    (subPage: SiteSubPage): SiteSectionItem[] => {
      const customList = layout.customSections[subPage.id] || []
      const customItems: SiteSectionItem[] = customList.map((cs) => {
        const plainBody = cs.body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
        return {
          id: cs.id,
          title: cs.title,
          detail: `${
            cs.style === 'grey-box'
              ? 'Grey Box'
              : cs.style === 'highlight-card'
                ? 'Highlight Card'
                : cs.style === 'cta-banner'
                  ? 'CTA Banner'
                  : 'Standard Section'
          }${plainBody ? ` • ${plainBody.slice(0, 90)}${plainBody.length > 90 ? '...' : ''}` : ''}`,
          editHref: '',
          liveHref: subPage.livePath,
          isCustom: true,
          customData: cs,
        }
      })
      return orderByIds([...subPage.sections, ...customItems], layout.sectionOrder[subPage.id])
    },
    [layout.customSections, layout.sectionOrder],
  )

  const activeSections = useMemo(() => {
    if (!activeSubPage) return []
    return getCombinedOrderedSections(activeSubPage)
  }, [activeSubPage, getCombinedOrderedSections])

  const isPageVisible = useCallback(
    (pageId: string) => layout.pageVisibility[pageId] !== false,
    [layout.pageVisibility],
  )

  const isSubPageVisible = useCallback(
    (subPageId: string) => layout.subPageVisibility[subPageId] !== false,
    [layout.subPageVisibility],
  )

  const isSectionVisible = useCallback(
    (sec: SiteSectionItem) => {
      if (layout.sectionVisibility[sec.id] !== undefined) {
        return layout.sectionVisibility[sec.id] !== false
      }
      if (sec.customData) {
        return sec.customData.enabled !== false
      }
      return true
    },
    [layout.sectionVisibility],
  )

  const togglePageVisibility = (pageId: string) => {
    if (pageId === 'site-setup') return
    commitLayout((prev) => ({
      ...prev,
      pageVisibility: {
        ...prev.pageVisibility,
        [pageId]: !(prev.pageVisibility[pageId] !== false),
      },
    }))
  }

  const toggleSubPageVisibility = (subPageId: string) => {
    commitLayout((prev) => ({
      ...prev,
      subPageVisibility: {
        ...prev.subPageVisibility,
        [subPageId]: !(prev.subPageVisibility[subPageId] !== false),
      },
    }))
  }

  const toggleSectionVisibility = (sec: SiteSectionItem, subPageId: string) => {
    const nextVal = !isSectionVisible(sec)
    commitLayout((prev) => {
      const nextCustom = { ...prev.customSections }
      if (sec.isCustom && Array.isArray(nextCustom[subPageId])) {
        nextCustom[subPageId] = nextCustom[subPageId].map((cs) =>
          cs.id === sec.id ? { ...cs, enabled: nextVal } : cs,
        )
      }
      return {
        ...prev,
        sectionVisibility: {
          ...prev.sectionVisibility,
          [sec.id]: nextVal,
        },
        customSections: nextCustom,
      }
    })
  }

  const toggleAllSectionsInSubPage = (subPage: SiteSubPage, value: boolean) => {
    const allSecs = getCombinedOrderedSections(subPage)
    commitLayout((prev) => {
      const nextVis = { ...prev.sectionVisibility }
      for (const s of allSecs) nextVis[s.id] = value
      const nextCustom = { ...prev.customSections }
      if (Array.isArray(nextCustom[subPage.id])) {
        nextCustom[subPage.id] = nextCustom[subPage.id].map((cs) => ({ ...cs, enabled: value }))
      }
      return {
        ...prev,
        sectionVisibility: nextVis,
        customSections: nextCustom,
      }
    })
  }

  const handleReorderPages = (fromIdx: number, toIdx: number) => {
    const nextOrder = reorderList(
      orderedPageGroups.map((g) => g.id),
      fromIdx,
      toIdx,
    )
    commitLayout((prev) => ({ ...prev, pageOrder: nextOrder }))
  }

  const handleReorderSubPages = (pageId: string, fromIdx: number, toIdx: number) => {
    const nextOrder = reorderList(
      orderedSubPages.map((sp) => sp.id),
      fromIdx,
      toIdx,
    )
    commitLayout((prev) => ({
      ...prev,
      subPageOrder: { ...prev.subPageOrder, [pageId]: nextOrder },
    }))
  }

  const handleReorderSections = (subPageId: string, fromIdx: number, toIdx: number) => {
    const nextOrder = reorderList(
      activeSections.map((s) => s.id),
      fromIdx,
      toIdx,
    )
    commitLayout((prev) => ({
      ...prev,
      sectionOrder: { ...prev.sectionOrder, [subPageId]: nextOrder },
    }))
  }

  const handleResetCurrentOrder = () => {
    if (!activePage) {
      commitLayout((prev) => ({ ...prev, pageOrder: [] }))
    } else if (!activeSubPage) {
      commitLayout((prev) => {
        const nextSub = { ...prev.subPageOrder }
        delete nextSub[activePage.id]
        return { ...prev, subPageOrder: nextSub }
      })
    } else {
      commitLayout((prev) => {
        const nextSec = { ...prev.sectionOrder }
        delete nextSec[activeSubPage.id]
        return { ...prev, sectionOrder: nextSec }
      })
    }
  }

  const openAddSectionModal = (subPage: SiteSubPage) => {
    setModalSubPageId(subPage.id)
    setModalSubPagePath(subPage.livePath)
    setModalSubPageTitle(subPage.title)
    setDraft({ ...EMPTY_DRAFT })
    setDraftError('')
    setModalOpen(true)
  }

  const openEditSectionModal = (subPage: SiteSubPage, cs: CustomSectionItem) => {
    setModalSubPageId(subPage.id)
    setModalSubPagePath(cs.targetPath || subPage.livePath)
    setModalSubPageTitle(subPage.title)
    setDraft({
      id: cs.id,
      title: cs.title,
      body: cs.body,
      style: cs.style,
      enabled: cs.enabled !== false,
      imageUrl: cs.imageUrl || '',
      ctaLabel: cs.ctaLabel || '',
      ctaHref: cs.ctaHref || '',
    })
    setDraftError('')
    setModalOpen(true)
  }

  const saveSectionModal = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!modalSubPageId || modalSaving) return
    const cleanTitle = draft.title.trim()
    if (!cleanTitle) {
      setDraftError('Please enter a section title.')
      return
    }
    setModalSaving(true)
    const secId = draft.id || `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const newItem: CustomSectionItem = {
      id: secId,
      title: cleanTitle,
      body: draft.body.trim(),
      style: draft.style,
      enabled: draft.enabled,
      ...(draft.imageUrl.trim() ? { imageUrl: draft.imageUrl.trim() } : {}),
      ...(draft.ctaLabel.trim() ? { ctaLabel: draft.ctaLabel.trim() } : {}),
      ...(draft.ctaHref.trim() ? { ctaHref: draft.ctaHref.trim() } : {}),
      ...(modalSubPagePath.startsWith('/') ? { targetPath: modalSubPagePath } : {}),
    }

    const prev = latestLayoutRef.current
    const existing = prev.customSections[modalSubPageId] || []
    const isEdit = Boolean(draft.id && existing.some((x) => x.id === draft.id))
    const updatedList = isEdit
      ? existing.map((x) => (x.id === secId ? newItem : x))
      : [...existing, newItem]
    const existingOrder = prev.sectionOrder[modalSubPageId] || []
    const nextOrder =
      !isEdit && existingOrder.length > 0 && !existingOrder.includes(secId)
        ? [...existingOrder, secId]
        : existingOrder
    const nextLayout: PageLayoutConfig = {
      ...prev,
      customSections: {
        ...prev.customSections,
        [modalSubPageId]: updatedList,
      },
      sectionVisibility: {
        ...prev.sectionVisibility,
        [secId]: draft.enabled,
      },
      sectionOrder:
        nextOrder.length > 0
          ? { ...prev.sectionOrder, [modalSubPageId]: nextOrder }
          : prev.sectionOrder,
    }
    latestLayoutRef.current = nextLayout
    setLayout(nextLayout)
    await persistLayout(nextLayout, isEdit ? 'Section updated' : 'Section added to page')
    setModalSaving(false)
    setModalOpen(false)
  }

  const deleteCustomSection = async (subPageId: string, secId: string) => {
    if (deletingId) return
    setDeletingId(secId)
    const prev = latestLayoutRef.current
    const nextList = (prev.customSections[subPageId] || []).filter((x) => x.id !== secId)
    const nextOrder = (prev.sectionOrder[subPageId] || []).filter((id) => id !== secId)
    const nextVis = { ...prev.sectionVisibility }
    delete nextVis[secId]
    const nextLayout: PageLayoutConfig = {
      ...prev,
      customSections: {
        ...prev.customSections,
        [subPageId]: nextList,
      },
      sectionOrder: {
        ...prev.sectionOrder,
        [subPageId]: nextOrder,
      },
      sectionVisibility: nextVis,
    }
    latestLayoutRef.current = nextLayout
    setLayout(nextLayout)
    await persistLayout(nextLayout, 'Section removed')
    setDeletingId(null)
  }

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
    for (const pg of orderedPageGroups) {
      for (const sp of pg.subPages) {
        const spMatches =
          sp.title.toLowerCase().includes(q) || sp.livePath.toLowerCase().includes(q)
        for (const sec of getCombinedOrderedSections(sp)) {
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
  }, [globalQuery, orderedPageGroups, getCombinedOrderedSections, data.extraPages])

  const renderSaveBadge = () => {
    if (saveState === 'saving') {
      return (
        <span className="cms-save-pill is-saving" role="status">
          <Spinner size="xs" label="Saving" /> Saving...
        </span>
      )
    }
    if (saveState === 'saved') {
      return (
        <span className="cms-save-pill is-saved">
          <Check size={12} strokeWidth={2.5} /> Saved to live site
        </span>
      )
    }
    if (saveState === 'error') {
      return (
        <ButtonLoader
          className="cms-save-pill is-error"
          loading={false}
          onClick={() => void persistLayout(latestLayoutRef.current, 'Saved to live site')}
          title={saveError}
        >
          Save failed — Retry
        </ButtonLoader>
      )
    }
    return <span className="cms-save-pill is-idle">Drag to reorder &bull; Tick to show/hide</span>
  }

  return (
    <div className="cms-dashboard-wrap">
      {/* Main Dashboard Header */}
      <section className="cms-shell">
        <div className="cms-header">
          <div className="cms-header-text">
            <h1>Admin Dashboard</h1>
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
                      {hit.editHref ? (
                        <a href={hit.editHref} className="cms-btn cms-btn-primary">
                          Edit Page &rarr;
                        </a>
                      ) : (
                        <span className="cms-count-pill">Custom Section</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                title="No matching pages found"
                description={`No pages, sub-pages, or sections match "${globalQuery}".`}
                actionLabel="Clear Search"
                onAction={() => setGlobalQuery('')}
              />
            )}
          </div>
        ) : !activePage ? (
          /* Mode 2: Level 1 — Website Pages Grid (Checkbox + Drag & Drop) */
          <div className="cms-body">
            <div className="cms-step-bar is-split">
              <div className="cms-step-title-group">
                <strong>Website Pages &amp; Modules ({orderedPageGroups.length})</strong>
                {renderSaveBadge()}
              </div>
              <div className="cms-step-actions">
                {layout.pageOrder.length > 0 && (
                  <button
                    type="button"
                    className="cms-btn cms-btn-secondary"
                    onClick={handleResetCurrentOrder}
                    title="Reset page order to default"
                  >
                    <RotateCcw size={13} />
                    <span>Reset Order</span>
                  </button>
                )}
              </div>
            </div>

            <div className="cms-grid-3">
              {orderedPageGroups.map((pg, idx) => {
                const visible = isPageVisible(pg.id)
                const isAdminOnly = pg.id === 'site-setup'
                const allSubSections = pg.subPages.flatMap((sp) => getCombinedOrderedSections(sp))
                const activeCount = allSubSections.filter((s) => isSectionVisible(s)).length
                const isDragging = dragState?.scope === 'pages' && dragState.id === pg.id
                const isDragOver = dragState?.scope === 'pages' && dragOverId === pg.id && dragState.id !== pg.id

                return (
                  <div
                    key={pg.id}
                    draggable
                    onDragStart={(e) => {
                      setDragState({ scope: 'pages', id: pg.id })
                      e.dataTransfer.effectAllowed = 'move'
                      e.dataTransfer.setData('text/plain', pg.id)
                    }}
                    onDragOver={(e) => {
                      if (dragState?.scope !== 'pages') return
                      e.preventDefault()
                      e.dataTransfer.dropEffect = 'move'
                      if (dragOverId !== pg.id) setDragOverId(pg.id)
                    }}
                    onDragLeave={() => {
                      if (dragOverId === pg.id) setDragOverId(null)
                    }}
                    onDrop={(e) => {
                      e.preventDefault()
                      if (dragState?.scope === 'pages') {
                        const fromIdx = orderedPageGroups.findIndex((x) => x.id === dragState.id)
                        handleReorderPages(fromIdx, idx)
                      }
                      setDragState(null)
                      setDragOverId(null)
                    }}
                    onDragEnd={() => {
                      setDragState(null)
                      setDragOverId(null)
                    }}
                    className={[
                      'cms-card cms-card-clickable cms-draggable-card',
                      !visible ? 'is-section-hidden' : '',
                      isDragging ? 'is-dragging' : '',
                      isDragOver ? 'is-drag-over' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    onClick={() => openPage(pg)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        openPage(pg)
                      }
                    }}
                    role="button"
                    tabIndex={0}
                  >
                    <div className="cms-card-top">
                      <div className="cms-card-icon-wrap">
                        <span
                          className="cms-drag-handle"
                          title="Drag to reorder page"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <GripVertical size={15} />
                        </span>
                        <span className="cms-card-icon-badge">{renderPageGroupIcon(pg.id)}</span>
                        <span className="cms-num-pill">{String(idx + 1).padStart(2, '0')}</span>
                      </div>

                      <div className="cms-card-controls" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          className="cms-move-btn"
                          aria-label={`Move ${pg.title} up`}
                          disabled={idx === 0}
                          onClick={() => handleReorderPages(idx, idx - 1)}
                        >
                          <ArrowUp size={12} />
                        </button>
                        <button
                          type="button"
                          className="cms-move-btn"
                          aria-label={`Move ${pg.title} down`}
                          disabled={idx === orderedPageGroups.length - 1}
                          onClick={() => handleReorderPages(idx, idx + 1)}
                        >
                          <ArrowDown size={12} />
                        </button>
                        {!isAdminOnly && (
                          <label
                            className={`cms-check-pill ${visible ? 'is-on' : 'is-off'}`}
                            title={visible ? 'Untick to hide this page on website' : 'Tick to show this page on website'}
                          >
                            <input
                              type="checkbox"
                              className="cms-tick-box"
                              checked={visible}
                              onChange={() => togglePageVisibility(pg.id)}
                              aria-label={`Show ${pg.title} on live website`}
                            />
                            <span>{visible ? 'Show' : 'Hide'}</span>
                          </label>
                        )}
                      </div>
                    </div>

                    <div className="cms-card-heading-row">
                      <h3>{pg.title}</h3>
                      <span className={`cms-status-dot ${visible ? 'is-on' : 'is-off'}`}>
                        {visible ? 'Shown' : 'Hidden'}
                      </span>
                    </div>

                    <p>{pg.summary}</p>
                    <div className="cms-card-path" title={pg.livePath}>
                      Route: {pg.livePath}
                    </div>
                    <div className="cms-card-footer">
                      <span className="cms-count-pill">
                        {activeCount}/{allSubSections.length} Sections Active
                      </span>
                      <span className="cms-link-hint">
                        {pg.subPages.length === 1 ? 'Manage Sections →' : `Open ${pg.subPages.length} Sub-Pages →`}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ) : !activeSubPage ? (
          /* Mode 3: Level 2 — Sub-Pages inside Selected Page (Checkbox + Drag & Drop) */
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
                {renderSaveBadge()}
                {(layout.subPageOrder[activePage.id] || []).length > 0 && (
                  <button
                    type="button"
                    className="cms-btn cms-btn-secondary"
                    onClick={handleResetCurrentOrder}
                  >
                    <RotateCcw size={13} />
                    <span>Reset Order</span>
                  </button>
                )}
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
              {filteredSubPages.map((sp) => {
                const realIdx = orderedSubPages.findIndex((x) => x.id === sp.id)
                const visible = isSubPageVisible(sp.id)
                const secs = getCombinedOrderedSections(sp)
                const activeSecs = secs.filter((s) => isSectionVisible(s)).length
                const isDragging = dragState?.scope === `sub:${activePage.id}` && dragState.id === sp.id
                const isDragOver =
                  dragState?.scope === `sub:${activePage.id}` &&
                  dragOverId === sp.id &&
                  dragState.id !== sp.id

                return (
                  <div
                    key={sp.id}
                    draggable={!subFilter.trim()}
                    onDragStart={(e) => {
                      if (subFilter.trim()) return
                      setDragState({ scope: `sub:${activePage.id}`, id: sp.id })
                      e.dataTransfer.effectAllowed = 'move'
                      e.dataTransfer.setData('text/plain', sp.id)
                    }}
                    onDragOver={(e) => {
                      if (subFilter.trim() || dragState?.scope !== `sub:${activePage.id}`) return
                      e.preventDefault()
                      e.dataTransfer.dropEffect = 'move'
                      if (dragOverId !== sp.id) setDragOverId(sp.id)
                    }}
                    onDragLeave={() => {
                      if (dragOverId === sp.id) setDragOverId(null)
                    }}
                    onDrop={(e) => {
                      e.preventDefault()
                      if (!subFilter.trim() && dragState?.scope === `sub:${activePage.id}`) {
                        const fromIdx = orderedSubPages.findIndex((x) => x.id === dragState.id)
                        handleReorderSubPages(activePage.id, fromIdx, realIdx)
                      }
                      setDragState(null)
                      setDragOverId(null)
                    }}
                    onDragEnd={() => {
                      setDragState(null)
                      setDragOverId(null)
                    }}
                    role="button"
                    tabIndex={0}
                    className={[
                      'cms-card cms-card-clickable cms-draggable-card',
                      !visible ? 'is-section-hidden' : '',
                      isDragging ? 'is-dragging' : '',
                      isDragOver ? 'is-drag-over' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    onClick={() => setSelectedSubPageId(sp.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        setSelectedSubPageId(sp.id)
                      }
                    }}
                  >
                    <div className="cms-card-top">
                      <div className="cms-card-icon-wrap">
                        <span
                          className="cms-drag-handle"
                          title="Drag to reorder sub-page"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <GripVertical size={15} />
                        </span>
                        <span className="cms-card-icon-badge">{renderPageGroupIcon(activePage.id)}</span>
                      </div>

                      <div className="cms-card-controls" onClick={(e) => e.stopPropagation()}>
                        {!subFilter.trim() && (
                          <>
                            <button
                              type="button"
                              className="cms-move-btn"
                              aria-label={`Move ${sp.title} up`}
                              disabled={realIdx <= 0}
                              onClick={() => handleReorderSubPages(activePage.id, realIdx, realIdx - 1)}
                            >
                              <ArrowUp size={12} />
                            </button>
                            <button
                              type="button"
                              className="cms-move-btn"
                              aria-label={`Move ${sp.title} down`}
                              disabled={realIdx >= orderedSubPages.length - 1}
                              onClick={() => handleReorderSubPages(activePage.id, realIdx, realIdx + 1)}
                            >
                              <ArrowDown size={12} />
                            </button>
                          </>
                        )}
                        <label
                          className={`cms-check-pill ${visible ? 'is-on' : 'is-off'}`}
                          title={visible ? 'Untick to hide this sub-page' : 'Tick to show this sub-page'}
                        >
                          <input
                            type="checkbox"
                            className="cms-tick-box"
                            checked={visible}
                            onChange={() => toggleSubPageVisibility(sp.id)}
                            aria-label={`Show ${sp.title} on live website`}
                          />
                          <span>{visible ? 'Show' : 'Hide'}</span>
                        </label>
                      </div>
                    </div>

                    <div className="cms-card-heading-row">
                      <h3>{sp.title}</h3>
                      <span className={`cms-status-dot ${visible ? 'is-on' : 'is-off'}`}>
                        {visible ? 'Shown' : 'Hidden'}
                      </span>
                    </div>

                    <div className="cms-card-path" title={sp.livePath}>
                      Route: {sp.livePath}
                    </div>
                    <div className="cms-card-footer">
                      <span className="cms-count-pill">
                        {activeSecs}/{secs.length} Active
                      </span>
                      <span className="cms-link-hint">Manage Sections →</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ) : (
          /* Mode 4: Level 3 — Sections (Checkbox + Add Section + Drag & Drop) */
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
                {renderSaveBadge()}
                <button
                  type="button"
                  className="cms-btn cms-btn-secondary"
                  onClick={activePage.subPages.length > 1 ? goSubPagesLevel : goHomeLevel}
                >
                  &larr; Back to {activePage.subPages.length > 1 ? activePage.title : 'Pages'}
                </button>
              </div>
            </div>

            <div className="cms-step-bar is-split">
              <div className="cms-step-title-group">
                <strong>
                  Sections in {activeSubPage.title} (
                  {activeSections.filter((s) => isSectionVisible(s)).length}/{activeSections.length} Active)
                </strong>
                <span className="cms-step-path">Route: {activeSubPage.livePath}</span>
              </div>

              <div className="cms-step-actions">
                <button
                  type="button"
                  className="cms-btn cms-btn-secondary"
                  onClick={() => toggleAllSectionsInSubPage(activeSubPage, true)}
                >
                  Tick All
                </button>
                <button
                  type="button"
                  className="cms-btn cms-btn-secondary"
                  onClick={() => toggleAllSectionsInSubPage(activeSubPage, false)}
                >
                  Untick All
                </button>
                {(layout.sectionOrder[activeSubPage.id] || []).length > 0 && (
                  <button
                    type="button"
                    className="cms-btn cms-btn-secondary"
                    onClick={handleResetCurrentOrder}
                  >
                    <RotateCcw size={13} />
                    <span>Reset Order</span>
                  </button>
                )}
                {activeSubPage.livePath.startsWith('/') &&
                  !activeSubPage.livePath.startsWith('/admin') && (
                    <a
                      href={activeSubPage.livePath}
                      target="_blank"
                      rel="noreferrer"
                      className="cms-btn cms-btn-secondary"
                    >
                      <ExternalLink size={13} />
                      <span>Preview</span>
                    </a>
                  )}
                <button
                  type="button"
                  className="cms-btn cms-btn-primary"
                  onClick={() => openAddSectionModal(activeSubPage)}
                >
                  <Plus size={14} strokeWidth={2.5} />
                  <span>Add Section</span>
                </button>
              </div>
            </div>

            <div className="cms-sections-stack">
              {activeSections.map((sec, idx) => {
                const visible = isSectionVisible(sec)
                const isDragging = dragState?.scope === `sec:${activeSubPage.id}` && dragState.id === sec.id
                const isDragOver =
                  dragState?.scope === `sec:${activeSubPage.id}` &&
                  dragOverId === sec.id &&
                  dragState.id !== sec.id

                return (
                  <div
                    key={sec.id}
                    draggable
                    onDragStart={(e) => {
                      setDragState({ scope: `sec:${activeSubPage.id}`, id: sec.id })
                      e.dataTransfer.effectAllowed = 'move'
                      e.dataTransfer.setData('text/plain', sec.id)
                    }}
                    onDragOver={(e) => {
                      if (dragState?.scope !== `sec:${activeSubPage.id}`) return
                      e.preventDefault()
                      e.dataTransfer.dropEffect = 'move'
                      if (dragOverId !== sec.id) setDragOverId(sec.id)
                    }}
                    onDragLeave={() => {
                      if (dragOverId === sec.id) setDragOverId(null)
                    }}
                    onDrop={(e) => {
                      e.preventDefault()
                      if (dragState?.scope === `sec:${activeSubPage.id}`) {
                        const fromIdx = activeSections.findIndex((x) => x.id === dragState.id)
                        handleReorderSections(activeSubPage.id, fromIdx, idx)
                      }
                      setDragState(null)
                      setDragOverId(null)
                    }}
                    onDragEnd={() => {
                      setDragState(null)
                      setDragOverId(null)
                    }}
                    className={[
                      'cms-section-row cms-draggable-row',
                      !visible ? 'is-section-hidden' : '',
                      sec.isCustom ? 'is-custom-section-row' : '',
                      isDragging ? 'is-dragging' : '',
                      isDragOver ? 'is-drag-over' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <div className="cms-section-lead">
                      <span className="cms-drag-handle" title="Drag to reorder section">
                        <GripVertical size={16} />
                      </span>
                      <label
                        className={`cms-check-pill is-row-check ${visible ? 'is-on' : 'is-off'}`}
                        title={visible ? 'Untick to hide this section on live site' : 'Tick to show this section on live site'}
                      >
                        <input
                          type="checkbox"
                          className="cms-tick-box"
                          checked={visible}
                          onChange={() => toggleSectionVisibility(sec, activeSubPage.id)}
                          aria-label={`Show ${sec.title} on live website`}
                        />
                        <span>{visible ? 'Show' : 'Hidden'}</span>
                      </label>
                      <span className="cms-num-pill">{String(idx + 1).padStart(2, '0')}</span>
                    </div>

                    <div className="cms-section-info">
                      <div className="cms-section-title-row">
                        <h3>{sec.title}</h3>
                        <span className={`cms-status-dot ${visible ? 'is-on' : 'is-off'}`}>
                          {visible ? 'Shown' : 'Hidden'}
                        </span>
                        {sec.isCustom && <span className="cms-custom-badge">Added Section</span>}
                      </div>
                      <p>{sec.detail}</p>
                    </div>

                    <div className="cms-section-btns">
                      <button
                        type="button"
                        className="cms-move-btn"
                        aria-label={`Move ${sec.title} up`}
                        disabled={idx === 0}
                        onClick={() => handleReorderSections(activeSubPage.id, idx, idx - 1)}
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        className="cms-move-btn"
                        aria-label={`Move ${sec.title} down`}
                        disabled={idx === activeSections.length - 1}
                        onClick={() => handleReorderSections(activeSubPage.id, idx, idx + 1)}
                      >
                        <ArrowDown size={13} />
                      </button>

                      {sec.isCustom && sec.customData ? (
                        <>
                          <button
                            type="button"
                            className="cms-btn cms-btn-secondary"
                            onClick={() => openEditSectionModal(activeSubPage, sec.customData!)}
                          >
                            <Pencil size={13} />
                            <span>Edit</span>
                          </button>
                          <ButtonLoader
                            className="cms-btn cms-btn-danger"
                            loading={deletingId === sec.id}
                            loadingText="Removing..."
                            icon={<Trash2 size={13} />}
                            onClick={() => void deleteCustomSection(activeSubPage.id, sec.id)}
                          >
                            <span>Remove</span>
                          </ButtonLoader>
                        </>
                      ) : (
                        <a href={sec.editHref} className="cms-btn cms-btn-primary">
                          Edit Section &rarr;
                        </a>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </section>

      {/* Add / Edit Custom Section Modal */}
      {modalOpen && (
        <div
          className="cms-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={draft.id ? 'Edit Custom Section' : 'Add New Section'}
          onClick={() => setModalOpen(false)}
        >
          <div className="cms-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="cms-modal-head">
              <div>
                <h2>{draft.id ? 'Edit Section' : 'Add New Section'}</h2>
                <p>
                  Page: <strong>{modalSubPageTitle}</strong> ({modalSubPagePath})
                </p>
              </div>
              <button
                type="button"
                className="cms-move-btn"
                onClick={() => setModalOpen(false)}
                aria-label="Close dialog"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={saveSectionModal} className="cms-modal-form">
              {draftError && <div className="cms-form-error">{draftError}</div>}

              <label className="cms-field">
                <span>Section Heading *</span>
                <input
                  type="text"
                  required
                  value={draft.title}
                  onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
                  placeholder="e.g. Placements Highlight, Announcements, Special Notice..."
                />
              </label>

              <div className="cms-field-row">
                <label className="cms-field">
                  <span>Section Style</span>
                  <select
                    value={draft.style}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, style: e.target.value as CustomSectionStyle }))
                    }
                  >
                    <option value="standard">Standard Content Block</option>
                    <option value="grey-box">Grey Highlight Box</option>
                    <option value="highlight-card">Maroon Accent Highlight Card</option>
                    <option value="cta-banner">Call-to-Action Navy Banner</option>
                  </select>
                </label>

                <label className="cms-field cms-field-checkbox">
                  <input
                    type="checkbox"
                    className="cms-tick-box"
                    checked={draft.enabled}
                    onChange={(e) => setDraft((d) => ({ ...d, enabled: e.target.checked }))}
                  />
                  <span>Show on Live Website</span>
                </label>
              </div>

              <RichParagraphEditor
                label="Section Content / Passage"
                value={draft.body}
                onChange={(nextHtml) => setDraft((d) => ({ ...d, body: nextHtml }))}
                placeholder="Write formatted paragraphs, headings, lists, colors, links, or highlights..."
                minHeight={160}
              />

              <label className="cms-field">
                <span>Image URL (Optional)</span>
                <input
                  type="text"
                  value={draft.imageUrl}
                  onChange={(e) => setDraft((d) => ({ ...d, imageUrl: e.target.value }))}
                  placeholder="/api/media/file/banner.jpg or https://..."
                />
              </label>

              <div className="cms-field-row">
                <label className="cms-field">
                  <span>Button Label (Optional)</span>
                  <input
                    type="text"
                    value={draft.ctaLabel}
                    onChange={(e) => setDraft((d) => ({ ...d, ctaLabel: e.target.value }))}
                    placeholder="e.g. Learn More, Apply Now"
                  />
                </label>
                <label className="cms-field">
                  <span>Button Link URL (Optional)</span>
                  <input
                    type="text"
                    value={draft.ctaHref}
                    onChange={(e) => setDraft((d) => ({ ...d, ctaHref: e.target.value }))}
                    placeholder="/admission/online-admission or https://..."
                  />
                </label>
              </div>

              <div className="cms-modal-footer">
                <button
                  type="button"
                  className="cms-btn cms-btn-secondary"
                  disabled={modalSaving}
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <ButtonLoader
                  type="submit"
                  className="cms-btn cms-btn-primary"
                  loading={modalSaving}
                  loadingText={draft.id ? 'Updating...' : 'Adding...'}
                  icon={<Check size={14} />}
                >
                  <span>{draft.id ? 'Update Section' : 'Add Section to Page'}</span>
                </ButtonLoader>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

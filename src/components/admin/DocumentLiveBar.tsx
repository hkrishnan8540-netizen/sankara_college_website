'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { useDocumentInfo } from '@payloadcms/ui'
import {
  resolveSubPageIdForRoute,
  type PageLayoutConfig,
} from '@/lib/pageLayoutConfig'
import { dispatchAdminToast } from '@/lib/adminLoading'
import { SkeletonBlock, Spinner } from './loading'

interface ToggleTarget {
  target: 'page' | 'subPage' | 'section'
  id: string
  label: string
}

interface ToggleGroup {
  heading: string
  items: ToggleTarget[]
}

const LIVE_CHANNEL_NAME = 'sankara-site-live-refresh'

function broadcastSiteRefresh() {
  if (typeof window === 'undefined') return
  const payload = { type: 'site-updated', at: Date.now() }
  try {
    if ('BroadcastChannel' in window) {
      const ch = new BroadcastChannel(LIVE_CHANNEL_NAME)
      ch.postMessage(payload)
      ch.close()
    }
  } catch {
    // Fallback below handles browsers without BroadcastChannel
  }
  try {
    window.localStorage.setItem('sankara-site-updated', String(payload.at))
  } catch {
    // Storage may be restricted in private iframes
  }
}

const GLOBAL_INFO: Record<string, { section: string; tip: string }> = {
  homepage: {
    section: 'Home Page',
    tip: 'Switch tabs below (Hero Slider, Quick Access, Welcome Split, Latest News, Campus Showcase, Circular & Announcement) and click Save.',
  },
  'site-settings': {
    section: 'Site Setup, Header & Footer',
    tip: 'Switch tabs below to edit Header Branding, Ticker, Contact Details, or Footer Links.',
  },
  navigation: {
    section: 'Main Navigation Menu',
    tip: 'Expand any Top-Level Menu Item below to rename, reorder, or edit its sub-pages.',
  },
  'about-us': {
    section: 'About Us & Governance Sub-Pages',
    tip: 'Use the tabs below to jump straight to any About Us sub-page or statutory body.',
  },
  'admissions-portal': {
    section: 'Admission & Online Fees Sub-Pages',
    tip: 'Use the tabs below to edit Online Admission, Procedure, Fee Structure, Accounts, Forms, or Gateway.',
  },
  'activities-portal': {
    section: 'Activities & Student Cells Sub-Pages',
    tip: 'Expand any Activity sub-page row below to edit its text, bullets, or uploaded PDFs.',
  },
  'academics-portal': {
    section: 'Academics Sub-Pages',
    tip: 'Choose an Academics sub-page tab below to edit Calendars, Publications, Regulations, or Collaborations.',
  },
  'nirf-iqac-portal': {
    section: 'NIRF, IQAC & Mandatory Disclosure Sub-Pages',
    tip: 'Switch tabs for NIRF/AICTE/NISP, IQAC Sub-Pages, or Mandatory Disclosure Committees.',
  },
  'media-portal': {
    section: 'Radio Enabled Learning & Media Archives',
    tip: 'Edit Radio Chapters 1–8 or Media Archives documents below.',
  },
  'website-design': {
    section: 'Website Design, Colors & Layout Structure',
    tip: 'Choose a color theme preset or swatches, typography fonts, container width, header/footer layout, or home section visibility & order.',
  },
}

const GLOBAL_SECTION_GROUPS: Record<string, ToggleGroup[]> = {
  homepage: [
    {
      heading: 'Page',
      items: [{ target: 'page', id: 'home', label: 'Home Page' }],
    },
    {
      heading: 'Sections',
      items: [
        { target: 'section', id: 'home-hero', label: 'Hero Slider' },
        { target: 'section', id: 'home-portals', label: 'Portal Buttons' },
        { target: 'section', id: 'home-quick', label: 'Quick Access' },
        { target: 'section', id: 'home-welcome', label: 'Welcome Intro' },
        { target: 'section', id: 'home-highlight', label: 'Highlight Box' },
        { target: 'section', id: 'home-news', label: 'Latest News' },
        { target: 'section', id: 'home-campus', label: 'Campus Showcase' },
        { target: 'section', id: 'home-notices', label: 'Circular & Announcement' },
      ],
    },
  ],
  'about-us': [
    {
      heading: 'Menu & Sub-Pages',
      items: [
        { target: 'page', id: 'about-us', label: 'About Us Menu' },
        { target: 'subPage', id: 'about-history', label: 'History' },
        { target: 'subPage', id: 'about-vision', label: 'Vision & Mission' },
        { target: 'subPage', id: 'about-committee', label: 'Management Committee' },
        { target: 'subPage', id: 'about-campus', label: 'The Campus' },
        { target: 'subPage', id: 'about-approvals', label: 'Approvals' },
        { target: 'subPage', id: 'about-special', label: 'Special Features' },
      ],
    },
    {
      heading: 'Sections',
      items: [
        { target: 'section', id: 'about-genesis', label: 'Genesis Story' },
        { target: 'section', id: 'about-patrons', label: 'Our Patron Cards' },
        { target: 'section', id: 'vision-quote', label: 'Motto & Pillars' },
        { target: 'section', id: 'vision-gallery', label: 'Vision Gallery' },
        { target: 'section', id: 'committee-members', label: 'Committee Members' },
        { target: 'section', id: 'campus-blocks', label: 'Campus Blocks' },
        { target: 'section', id: 'campus-facilities', label: 'Our Facilities' },
        { target: 'section', id: 'approvals-lists', label: 'Approvals Lists' },
        { target: 'section', id: 'special-features-sec', label: 'Special Highlights' },
      ],
    },
  ],
  'admissions-portal': [
    {
      heading: 'Menu & Sub-Pages',
      items: [
        { target: 'page', id: 'admission', label: 'Admission Menu' },
        { target: 'subPage', id: 'adm-online', label: 'Online Admission' },
        { target: 'subPage', id: 'adm-proc', label: 'Procedure' },
        { target: 'subPage', id: 'adm-fee', label: 'Fee Structure' },
        { target: 'subPage', id: 'adm-accounts', label: 'Accounts' },
        { target: 'subPage', id: 'adm-downloads', label: 'Applications' },
        { target: 'subPage', id: 'adm-minutes', label: 'Minutes' },
        { target: 'subPage', id: 'adm-gateway', label: 'Payment Gateway' },
      ],
    },
    {
      heading: 'Sections',
      items: [
        { target: 'section', id: 'adm-online-sec', label: 'Apply Portal & Bank' },
        { target: 'section', id: 'adm-proc-sec', label: 'Procedure Rules' },
        { target: 'section', id: 'adm-fee-sec', label: 'Fee Schedule' },
        { target: 'section', id: 'adm-exam', label: 'Examination Account' },
        { target: 'section', id: 'adm-sem', label: 'Semester Account' },
        { target: 'section', id: 'adm-dl-sec', label: 'Download Forms' },
        { target: 'section', id: 'adm-min-sec', label: 'Committee Minutes' },
        { target: 'section', id: 'adm-gw-sec', label: 'Fees Gateway' },
      ],
    },
  ],
  'activities-portal': [
    {
      heading: 'Menu & Sub-Pages',
      items: [
        { target: 'page', id: 'activities', label: 'Activities Menu' },
        { target: 'subPage', id: 'act-overview', label: 'Activities Overview' },
      ],
    },
    {
      heading: 'Sections',
      items: [{ target: 'section', id: 'act-ov-sec', label: 'Overview Heading & Intro' }],
    },
  ],
  'academics-portal': [
    {
      heading: 'Menu & Sub-Pages',
      items: [
        { target: 'page', id: 'academics', label: 'Academics Menu' },
        { target: 'subPage', id: 'ac-cal', label: 'Academic Calendar' },
        { target: 'subPage', id: 'ac-pub', label: 'Publications' },
        { target: 'subPage', id: 'ac-reg', label: 'Regulations' },
        { target: 'subPage', id: 'ac-col', label: 'Collaborative Prog.' },
      ],
    },
    {
      heading: 'Sections',
      items: [
        { target: 'section', id: 'ac-cal-sec', label: 'Calendar PDFs' },
        { target: 'section', id: 'ac-pub-sec', label: 'Publications List' },
        { target: 'section', id: 'ac-reg-sec', label: 'Regulations' },
        { target: 'section', id: 'ac-col-sec', label: 'Collaborative Prog.' },
      ],
    },
  ],
  'nirf-iqac-portal': [
    {
      heading: 'Menu & Sub-Pages',
      items: [
        { target: 'page', id: 'nirf', label: 'NIRF & IQAC Menu' },
        { target: 'subPage', id: 'nirf-core', label: 'NIRF / AICTE / NISP' },
      ],
    },
    {
      heading: 'NIRF Core Sections',
      items: [
        { target: 'section', id: 'nirf-land', label: 'NIRF Overview' },
        { target: 'section', id: 'nirf-col', label: 'NIRF College' },
        { target: 'section', id: 'nirf-ov', label: 'NIRF Overall' },
        { target: 'section', id: 'nirf-aicte', label: 'AICTE & NISP' },
        { target: 'section', id: 'nirf-griev', label: 'Grievance Mechanism' },
      ],
    },
  ],
  'media-portal': [
    {
      heading: 'Menu & Sub-Pages',
      items: [
        { target: 'page', id: 'media', label: 'Media Menu' },
        { target: 'subPage', id: 'med-radio-ov', label: 'Radio Overview' },
        { target: 'subPage', id: 'med-archives', label: 'Archives' },
      ],
    },
    {
      heading: 'Sections',
      items: [
        { target: 'section', id: 'med-radio-ov-sec', label: 'Radio Overview Content' },
        { target: 'section', id: 'med-arch-sec', label: 'Archive Documents' },
      ],
    },
  ],
  'site-settings': [
    {
      heading: 'Menu & Page',
      items: [{ target: 'page', id: 'contact', label: 'Contact Us Page' }],
    },
    {
      heading: 'Sections',
      items: [
        { target: 'section', id: 'contact-info-sec', label: 'Address, Phone, Email & Map' },
        { target: 'section', id: 'contact-labels-sec', label: 'Enquiry Form' },
        { target: 'section', id: 'setup-ticker', label: 'Notice Ticker' },
      ],
    },
  ],
  navigation: [
    {
      heading: 'Top Menu Modules',
      items: [
        { target: 'page', id: 'home', label: 'Home' },
        { target: 'page', id: 'about-us', label: 'About Us' },
        { target: 'page', id: 'departments', label: 'Departments' },
        { target: 'page', id: 'courses', label: 'Courses' },
        { target: 'page', id: 'admission', label: 'Admission' },
        { target: 'page', id: 'activities', label: 'Activities' },
        { target: 'page', id: 'academics', label: 'Academics' },
        { target: 'page', id: 'media', label: 'Media' },
        { target: 'page', id: 'nirf', label: 'NIRF & IQAC' },
        { target: 'page', id: 'gallery', label: 'Gallery' },
        { target: 'page', id: 'contact', label: 'Contact Us' },
      ],
    },
  ],
  'website-design': [
    {
      heading: 'Home Page Sections',
      items: [
        { target: 'section', id: 'home-hero', label: 'Hero Slider' },
        { target: 'section', id: 'home-portals', label: 'Portal Buttons' },
        { target: 'section', id: 'home-quick', label: 'Quick Access' },
        { target: 'section', id: 'home-welcome', label: 'Welcome Intro' },
        { target: 'section', id: 'home-highlight', label: 'Highlight Box' },
        { target: 'section', id: 'home-news', label: 'Latest News' },
        { target: 'section', id: 'home-campus', label: 'Campus Showcase' },
        { target: 'section', id: 'home-notices', label: 'Circular & Announcement' },
      ],
    },
  ],
}

/**
 * Displays section editing guidance, live Show/Hide tick boxes synced to the website,
 * a Dashboard back link, and opens the requested ?tab=&row= section.
 */
export function DocumentLiveBar() {
  const { collectionSlug, globalSlug, id } = useDocumentInfo()
  const [layout, setLayout] = useState<PageLayoutConfig | null>(null)
  const [dynamicGroups, setDynamicGroups] = useState<ToggleGroup[]>([])
  const [savingId, setSavingId] = useState<string | null>(null)
  const [statusMsg, setStatusMsg] = useState<string>('')

  const baseGroups: ToggleGroup[] = useMemo(() => {
    if (globalSlug && GLOBAL_SECTION_GROUPS[globalSlug]) {
      return GLOBAL_SECTION_GROUPS[globalSlug]
    }
    if (collectionSlug === 'departments' && id) {
      return [
        {
          heading: 'Department Page',
          items: [
            { target: 'page', id: 'departments', label: 'Departments Menu' },
            { target: 'subPage', id: `dept-${id}`, label: 'This Department' },
          ],
        },
        {
          heading: 'Sections',
          items: [
            { target: 'section', id: `d-${id}-card`, label: 'Directory Card' },
            { target: 'section', id: `d-${id}-about`, label: 'About Department' },
            { target: 'section', id: `d-${id}-staff`, label: 'Staff Details' },
            { target: 'section', id: `d-${id}-syllabus`, label: 'Syllabus' },
            { target: 'section', id: `d-${id}-sidebar`, label: 'Sidebar Menu' },
          ],
        },
      ]
    }
    if (collectionSlug === 'courses' && id) {
      return [
        {
          heading: 'Course Page',
          items: [
            { target: 'page', id: 'courses', label: 'Courses Menu' },
            { target: 'subPage', id: `course-${id}`, label: 'This Course' },
          ],
        },
        {
          heading: 'Sections',
          items: [
            { target: 'section', id: `c-${id}-overview`, label: 'Overview' },
            { target: 'section', id: `c-${id}-semesters`, label: 'Semesters' },
          ],
        },
      ]
    }
    if (collectionSlug === 'news') {
      return [
        {
          heading: 'Media Sub-Pages',
          items: [
            { target: 'subPage', id: 'med-news', label: 'News Page' },
            { target: 'subPage', id: 'med-events', label: 'Events Page' },
            { target: 'subPage', id: 'med-conf', label: 'Seminars Page' },
          ],
        },
        {
          heading: 'Sections',
          items: [
            { target: 'section', id: 'med-news-list', label: 'News List' },
            { target: 'section', id: 'med-ev-list', label: 'Events List' },
            { target: 'section', id: 'med-conf-list', label: 'Seminars List' },
          ],
        },
      ]
    }
    if (collectionSlug === 'circulars') {
      return [
        {
          heading: 'Sections',
          items: [
            { target: 'section', id: 'home-notices', label: 'Home Circular & Announcement' },
            { target: 'section', id: 'med-cir-list', label: 'Announcements Page List' },
          ],
        },
      ]
    }
    if (collectionSlug === 'gallery-albums') {
      return [
        {
          heading: 'Menu & Page',
          items: [
            { target: 'page', id: 'gallery', label: 'Gallery Menu' },
            { target: 'subPage', id: 'gal-page', label: 'Gallery Page' },
          ],
        },
        {
          heading: 'Sections',
          items: [{ target: 'section', id: 'gal-album-sec', label: 'Photo Gallery Albums' }],
        },
      ]
    }
    return []
  }, [globalSlug, collectionSlug, id])

  // Load dynamic array-based sections (Governance Bodies, Dept Sub-Sections, Activities, Radio, IQAC/Mandatory, Page path)
  useEffect(() => {
    let active = true
    setDynamicGroups([])

    const loadDynamic = async () => {
      try {
        if (globalSlug === 'about-us') {
          const res = await fetch('/api/globals/about-us?depth=0', { cache: 'no-store', credentials: 'same-origin' })
          if (!res.ok) return
          const doc = await res.json()
          const rows = Array.isArray(doc?.governanceBodies) ? doc.governanceBodies : []
          if (active && rows.length > 0) {
            setDynamicGroups([
              {
                heading: 'Governance Body Sections',
                items: rows
                  .filter((r: { slug?: string }) => typeof r?.slug === 'string' && r.slug.trim())
                  .map((r: { slug: string; title?: string }) => ({
                    target: 'section' as const,
                    id: `gov-body-${r.slug}`,
                    label: r.title || r.slug,
                  })),
              },
            ])
          }
        } else if (globalSlug === 'activities-portal') {
          const res = await fetch('/api/globals/activities-portal?depth=0', { cache: 'no-store', credentials: 'same-origin' })
          if (!res.ok) return
          const doc = await res.json()
          const rows = Array.isArray(doc?.activitySections) ? doc.activitySections : []
          if (active && rows.length > 0) {
            setDynamicGroups([
              {
                heading: 'Activity Sub-Page Sections',
                items: rows
                  .filter((r: { slug?: string }) => typeof r?.slug === 'string' && r.slug.trim())
                  .map((r: { slug: string; title?: string }) => ({
                    target: 'section' as const,
                    id: `act-sec-${r.slug}`,
                    label: r.title || r.slug,
                  })),
              },
            ])
          }
        } else if (globalSlug === 'media-portal') {
          const res = await fetch('/api/globals/media-portal?depth=0', { cache: 'no-store', credentials: 'same-origin' })
          if (!res.ok) return
          const doc = await res.json()
          const rows = Array.isArray(doc?.radioChapters) ? doc.radioChapters : []
          if (active && rows.length > 0) {
            setDynamicGroups([
              {
                heading: 'Radio Chapter Sections',
                items: rows
                  .filter((r: { slug?: string }) => typeof r?.slug === 'string' && r.slug.trim())
                  .map((r: { slug: string; title?: string }) => ({
                    target: 'section' as const,
                    id: `radio-sec-${r.slug}`,
                    label: r.title || r.slug,
                  })),
              },
            ])
          }
        } else if (globalSlug === 'nirf-iqac-portal') {
          const res = await fetch('/api/globals/nirf-iqac-portal?depth=0', { cache: 'no-store', credentials: 'same-origin' })
          if (!res.ok) return
          const doc = await res.json()
          const iqacRows = Array.isArray(doc?.iqacSections) ? doc.iqacSections : []
          const mandRows = Array.isArray(doc?.mandatorySections) ? doc.mandatorySections : []
          const groups: ToggleGroup[] = []
          if (iqacRows.length > 0) {
            groups.push({
              heading: 'IQAC Sections',
              items: iqacRows
                .filter((r: { slug?: string }) => typeof r?.slug === 'string' && r.slug.trim())
                .map((r: { slug: string; title?: string }) => ({
                  target: 'section' as const,
                  id: `iqac-sec-${r.slug}`,
                  label: r.title || r.slug,
                })),
            })
          }
          if (mandRows.length > 0) {
            groups.push({
              heading: 'Mandatory Disclosure Sections',
              items: mandRows
                .filter((r: { slug?: string }) => typeof r?.slug === 'string' && r.slug.trim())
                .map((r: { slug: string; title?: string }) => ({
                  target: 'section' as const,
                  id: `mand-sec-${r.slug}`,
                  label: r.title || r.slug,
                })),
            })
          }
          if (active && groups.length > 0) setDynamicGroups(groups)
        } else if (collectionSlug === 'departments' && id) {
          const res = await fetch(`/api/departments/${id}?depth=0`, { cache: 'no-store', credentials: 'same-origin' })
          if (!res.ok) return
          const doc = await res.json()
          const rows = Array.isArray(doc?.deptSubSections) ? doc.deptSubSections : []
          if (active && rows.length > 0) {
            setDynamicGroups([
              {
                heading: 'Extra Sub-Sections',
                items: rows.map((r: { title?: string; subSlug?: string }, idx: number) => ({
                  target: 'section' as const,
                  id: `d-${id}-sub-${idx}`,
                  label: r?.title || r?.subSlug || `Sub-Section ${idx + 1}`,
                })),
              },
            ])
          }
        } else if (collectionSlug === 'pages' && id) {
          const res = await fetch(`/api/pages/${id}?depth=0`, { cache: 'no-store', credentials: 'same-origin' })
          if (!res.ok) return
          const doc = await res.json()
          if (active && typeof doc?.path === 'string' && doc.path.trim()) {
            const subPageId = resolveSubPageIdForRoute(doc.path)
            setDynamicGroups([
              {
                heading: 'Page Visibility',
                items: [
                  {
                    target: 'subPage',
                    id: subPageId,
                    label: `Show /${doc.path.replace(/^\/+|\/+$/g, '')}`,
                  },
                ],
              },
            ])
          }
        }
      } catch {
        // Ignore dynamic fetch errors gracefully
      }
    }

    void loadDynamic()
    return () => {
      active = false
    }
  }, [globalSlug, collectionSlug, id])

  const allGroups = useMemo(() => [...baseGroups, ...dynamicGroups], [baseGroups, dynamicGroups])
  const hasToggles = allGroups.some((g) => g.items.length > 0)

  useEffect(() => {
    if (!hasToggles) return
    let active = true
    fetch('/portal-api/page-layout', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.ok && data.layout) {
          setLayout(data.layout as PageLayoutConfig)
        }
      })
      .catch(() => {
        // Ignore load errors gracefully
      })
    return () => {
      active = false
    }
  }, [hasToggles])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams(window.location.search)
    const targetTab = params.get('tab')
    const targetRow = params.get('row')
    if (!targetTab && !targetRow) return

    const timer1 = window.setTimeout(() => {
      if (targetTab) {
        const tabButtons = Array.from(
          document.querySelectorAll<HTMLButtonElement>('.tabs-field__tabs .tabs-field__tab-button'),
        )
        const tabIdx = Number.parseInt(targetTab, 10)
        let btn: HTMLButtonElement | undefined
        if (!Number.isNaN(tabIdx) && tabIdx >= 1 && tabIdx <= tabButtons.length) {
          btn = tabButtons[tabIdx - 1]
        } else {
          const lowerTab = targetTab.toLowerCase()
          btn = tabButtons.find((b) => (b.textContent || '').toLowerCase().includes(lowerTab))
        }
        if (btn && !btn.classList.contains('tabs-field__tab-button--active')) {
          btn.click()
        }
      }

      if (targetRow) {
        window.setTimeout(() => {
          const lowerRow = targetRow.toLowerCase()
          const collapsibles = Array.from(document.querySelectorAll<HTMLElement>('.collapsible'))
          const match = collapsibles.find((col) => {
            const header = col.querySelector('.collapsible__header-wrap')
            const txt = (header?.textContent || '').toLowerCase()
            return txt.includes(lowerRow)
          })
          if (match) {
            const toggleBtn = match.querySelector<HTMLButtonElement>(
              '.collapsible__toggle--collapsed',
            )
            if (toggleBtn) toggleBtn.click()
            match.scrollIntoView({ behavior: 'smooth', block: 'start' })
            const origShadow = match.style.boxShadow
            match.style.boxShadow = '0 0 0 2px #5f0030'
            window.setTimeout(() => {
              match.style.boxShadow = origShadow
            }, 2200)
          }
        }, 160)
      }
    }, 120)

    return () => window.clearTimeout(timer1)
  }, [collectionSlug, globalSlug])

  const isItemVisible = (item: ToggleTarget): boolean => {
    if (!layout) return true
    if (item.target === 'page') return layout.pageVisibility[item.id] !== false
    if (item.target === 'subPage') return layout.subPageVisibility[item.id] !== false
    return layout.sectionVisibility[item.id] !== false
  }

  const handleToggle = async (item: ToggleTarget) => {
    const nextVisible = !isItemVisible(item)
    setSavingId(item.id)
    setStatusMsg('Saving...')
    try {
      const res = await fetch('/portal-api/page-layout', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target: item.target, id: item.id, visible: nextVisible }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data?.ok && data.layout) {
        setLayout(data.layout as PageLayoutConfig)
        setStatusMsg(`${item.label}: ${nextVisible ? 'Shown' : 'Hidden'} (Live)`)
        dispatchAdminToast({
          type: 'success',
          title: `${item.label} ${nextVisible ? 'shown' : 'hidden'}`,
          message: 'Updated on live website',
        })
        broadcastSiteRefresh()
      } else {
        setStatusMsg('Could not update visibility')
        dispatchAdminToast({
          type: 'error',
          title: 'Visibility update failed',
          message: `Could not update ${item.label}.`,
        })
      }
    } catch {
      setStatusMsg('Could not update visibility')
      dispatchAdminToast({
        type: 'error',
        title: 'Visibility update failed',
        message: 'Network error. Please retry.',
      })
    } finally {
      setSavingId(null)
    }
  }

  let sectionTitle = 'Content Editor'

  if (globalSlug && GLOBAL_INFO[globalSlug]) {
    sectionTitle = GLOBAL_INFO[globalSlug].section
  } else if (collectionSlug === 'departments') {
    sectionTitle = 'Department Editor'
  } else if (collectionSlug === 'courses') {
    sectionTitle = 'Course Editor'
  } else if (collectionSlug === 'pages') {
    sectionTitle = 'Page Editor'
  } else if (collectionSlug === 'news') {
    sectionTitle = 'News & Events Editor'
  } else if (collectionSlug === 'circulars') {
    sectionTitle = 'Circular & Notice Editor'
  } else if (collectionSlug === 'gallery-albums') {
    sectionTitle = 'Photo Gallery Editor'
  }

  return (
    <div className="sankara-live-bar-wrap">
      <div className="sankara-live-bar">
        <div className="sankara-live-bar-title">{sectionTitle}</div>

        <div className="sankara-live-bar-actions">
          <a href="/admin" className="sankara-live-bar-back">
            ← Dashboard
          </a>
        </div>
      </div>

      {hasToggles && (
        <div className="sankara-vis-strip" role="group" aria-label="Section Show or Hide Controls">
          <div className="sankara-vis-strip-head">
            <strong>Show / Hide Sections (Tick Box):</strong>
            {statusMsg && <span className="sankara-vis-status">{statusMsg}</span>}
          </div>

          <div className="sankara-vis-groups">
            {!layout ? (
              <div className="sankara-vis-chip-list" aria-hidden="true">
                <SkeletonBlock width={118} height={28} radius={999} />
                <SkeletonBlock width={136} height={28} radius={999} />
                <SkeletonBlock width={112} height={28} radius={999} />
                <SkeletonBlock width={128} height={28} radius={999} />
              </div>
            ) : (
              allGroups.map((group) => (
                <div key={group.heading} className="sankara-vis-group">
                  {allGroups.length > 1 && (
                    <span className="sankara-vis-group-label">{group.heading}</span>
                  )}
                  <div className="sankara-vis-chip-list">
                    {group.items.map((item) => {
                      const checked = isItemVisible(item)
                      const busy = savingId === item.id
                      return (
                        <label
                          key={`${item.target}-${item.id}`}
                          className={`sankara-vis-chip${checked ? ' is-on' : ' is-off'}${busy ? ' is-busy' : ''}`}
                        >
                          {busy ? (
                            <Spinner size="xs" label="Updating visibility" />
                          ) : (
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={busy || !layout}
                              onChange={() => void handleToggle(item)}
                            />
                          )}
                          <span>{item.label}</span>
                          <small>{busy ? '...' : checked ? 'Show' : 'Hide'}</small>
                        </label>
                      )
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}

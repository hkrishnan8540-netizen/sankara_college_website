'use client'

import React, { useEffect } from 'react'
import { useDocumentInfo } from '@payloadcms/ui'

const GLOBAL_INFO: Record<string, { section: string; tip: string }> = {
  homepage: {
    section: 'Home Page',
    tip: 'Switch tabs below (Hero Slider, Quick Access, Welcome Split, Latest News, Campus Showcase, Circular & Announcement) and click Save.',
  },
  'site-settings': {
    section: 'Site Setup, Header, Footer & Hosting SEO',
    tip: 'Switch tabs below to edit Header Branding, Ticker, Contact Details, Footer Links, or Hosting & SEO.',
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

/**
 * Displays section editing guidance, a Dashboard back link, and opens the requested ?tab=&row= section.
 */
export function DocumentLiveBar() {
  const { collectionSlug, globalSlug } = useDocumentInfo()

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

  let sectionTitle = 'Website Content Editor'
  let tip = 'Update any field below and click Save in the top-right to apply changes.'

  if (globalSlug && GLOBAL_INFO[globalSlug]) {
    sectionTitle = GLOBAL_INFO[globalSlug].section
    tip = GLOBAL_INFO[globalSlug].tip
  } else if (collectionSlug === 'departments') {
    sectionTitle = 'Department Page Editor'
    tip = 'Use tabs below for Card Overview, About Department, Staff Details, Syllabus PDFs & Sub-Pages.'
  } else if (collectionSlug === 'courses') {
    sectionTitle = 'Course Sub-Page Editor'
    tip = 'Edit course overview, eligibility, and semester-wise subjects below.'
  } else if (collectionSlug === 'pages') {
    sectionTitle = 'Website Inner Page Editor'
    tip = 'Edit visually with Rich Text or Structured Fields. Toggle Status to Draft to hide from visitors.'
  } else if (collectionSlug === 'news') {
    sectionTitle = 'News, Events & Seminars Editor'
    tip = 'Check "Featured on Home" to show this item in the Homepage Latest News carousel.'
  } else if (collectionSlug === 'circulars') {
    sectionTitle = 'Circular / Announcement Editor'
    tip = 'Check "Show on Home" to display this notice inside the Homepage Circular & Announcement boxes.'
  } else if (collectionSlug === 'gallery-albums') {
    sectionTitle = 'Photo Gallery Editor'
    tip = 'Add or reorder campus photos with captions below.'
  }

  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        padding: '12px 16px',
        marginBottom: '18px',
        borderRadius: '6px',
        background: 'var(--theme-elevation-50, #f8fafc)',
        border: '1px solid var(--theme-elevation-150, #dbe4f0)',
        borderLeft: '4px solid #142c4d',
        color: 'var(--theme-text, #0f172a)',
      }}
    >
      <div style={{ minWidth: '240px', flex: '1 1 auto' }}>
        <div style={{ fontSize: '13.5px', fontWeight: 700, color: '#142c4d' }}>
          {sectionTitle}
        </div>
        <div style={{ fontSize: '12px', color: '#475569', marginTop: '2px' }}>{tip}</div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
        <a
          href="/admin"
          style={{
            padding: '6px 12px',
            borderRadius: '5px',
            border: '1px solid #cbd5e1',
            background: '#ffffff',
            color: '#142c4d',
            fontSize: '12px',
            fontWeight: 600,
            textDecoration: 'none',
          }}
        >
          ← Dashboard
        </a>
      </div>
    </div>
  )
}

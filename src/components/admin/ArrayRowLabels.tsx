'use client'

import React from 'react'
import { useRowLabel } from '@payloadcms/ui'

function pickFirstString(data: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const val = data[key]
    if (typeof val === 'string' && val.trim()) {
      return val.trim()
    }
  }
  return ''
}

/**
 * Displays readable item titles and subtitles on collapsed array rows across all CMS forms.
 */
export function SmartRowLabel() {
  const { data, rowNumber } = useRowLabel<Record<string, unknown>>()
  const num = String((rowNumber ?? 0) + 1).padStart(2, '0')
  const record = data || {}

  const primary = pickFirstString(record, [
    'name',
    'title',
    'label',
    'academicYearTitle',
    'semesterTitle',
    'sectionHeading',
    'accordionTitle',
    'groupHeading',
    'subjectName',
    'citation',
    'caption',
    'altText',
    'platform',
    'titleLine1',
    'route',
    'description',
    'text',
    'subSlug',
    'slug',
    'href',
  ])

  const secondary = pickFirstString(record, [
    'value',
    'designation',
    'levelHeading',
    'categoryHeading',
    'theme',
    'subSlug',
    'slug',
    'href',
    'qualification',
    'url',
  ])

  const truncatedPrimary = primary.length > 70 ? `${primary.slice(0, 67)}...` : primary
  const showSecondary =
    secondary &&
    secondary !== primary &&
    !primary.includes(secondary)

  const hasVisibilityFlag =
    typeof record.showOnHome === 'boolean' ||
    typeof record.showInFooter === 'boolean' ||
    typeof record.enabled === 'boolean'
  const isShown =
    typeof record.enabled === 'boolean'
      ? record.enabled !== false
      : typeof record.showOnHome === 'boolean'
        ? record.showOnHome !== false
        : record.showInFooter !== false
  const visLabel =
    typeof record.showInFooter === 'boolean'
      ? isShown
        ? 'In Footer'
        : 'Footer Hidden'
      : isShown
        ? 'Shown'
        : 'Hidden'

  return (
    <div className="sankara-row-label">
      <span className="sankara-row-num">#{num}</span>
      <span className="sankara-row-title">{truncatedPrimary || `Item ${num}`}</span>
      {showSecondary && (
        <span className="sankara-row-sub">
          {secondary.length > 42 ? `${secondary.slice(0, 39)}...` : secondary}
        </span>
      )}
      {hasVisibilityFlag && (
        <span className={`sankara-row-vis${isShown ? ' is-on' : ' is-off'}`}>
          {visLabel}
        </span>
      )}
    </div>
  )
}

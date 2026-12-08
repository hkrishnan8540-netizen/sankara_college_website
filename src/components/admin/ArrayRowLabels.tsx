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

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
      <span
        style={{
          fontWeight: 700,
          fontSize: '12px',
          color: '#142c4d',
          background: '#e8eef6',
          borderRadius: '4px',
          padding: '1px 6px',
        }}
      >
        #{num}
      </span>
      <span style={{ fontWeight: 600, color: '#1e293b' }}>
        {truncatedPrimary || `Item ${num}`}
      </span>
      {showSecondary && (
        <span
          style={{
            fontSize: '11px',
            color: '#5f0030',
            background: '#fdf2f7',
            border: '1px solid #ecc9dc',
            borderRadius: '4px',
            padding: '1px 6px',
          }}
        >
          {secondary.length > 42 ? `${secondary.slice(0, 39)}...` : secondary}
        </span>
      )}
    </div>
  )
}

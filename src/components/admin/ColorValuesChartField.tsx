'use client'

import React from 'react'
import { useFormFields } from '@payloadcms/ui'
import { Palette } from 'lucide-react'
import { COLOR_FIELD_DEFAULTS, formatColorValues } from '@/lib/designTheme'

const COLOR_ROLES: { key: string; label: string }[] = [
  { key: 'primaryColor', label: 'Primary Nav & Brand' },
  { key: 'headerBgColor', label: 'Header Banner' },
  { key: 'secondaryColor', label: 'Secondary & Footer' },
  { key: 'iconColor', label: 'Icon & Badge Color' },
  { key: 'accentColor', label: 'Heading Accent Bar' },
  { key: 'highlightTextColor', label: 'Highlight CTA Link' },
  { key: 'pageBgColor', label: 'Page Background' },
  { key: 'sectionAltBgColor', label: 'Section Surface' },
  { key: 'textColor', label: 'Body Text' },
  { key: 'headingColor', label: 'Headings Text' },
]

export function ColorValuesChartField() {
  const colorValues = useFormFields(([fields]) => {
    const out: Record<string, string> = {}
    for (const role of COLOR_ROLES) {
      const val = fields[role.key]?.value
      out[role.key] =
        typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val.trim())
          ? val.trim()
          : COLOR_FIELD_DEFAULTS[role.key] || '#142c4d'
    }
    return out
  })

  return (
    <div className="sankara-palette-overview">
      <div className="sankara-palette-overview-head">
        <Palette size={17} strokeWidth={2} />
        <div>
          <strong>Selected Website Color Chart &amp; Values</strong>
          <span>
            Live HEX, RGB &amp; HSL values for every chosen color and icon accent below.
          </span>
        </div>
      </div>

      <div className="sankara-palette-chart-grid">
        {COLOR_ROLES.map((role) => {
          const vals = formatColorValues(colorValues[role.key])
          return (
            <div key={role.key} className="sankara-palette-chart-card">
              <div className="sankara-palette-swatch" style={{ backgroundColor: vals.hex }} />
              <div className="sankara-palette-meta">
                <strong>{role.label}</strong>
                <code>{vals.hex}</code>
                <span>{vals.rgb}</span>
                <span>{vals.hsl}</span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

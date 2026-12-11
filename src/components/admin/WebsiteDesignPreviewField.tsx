'use client'

import React, { useEffect, useMemo, useRef } from 'react'
import { useFormFields } from '@payloadcms/ui'
import type { UIFieldClientComponent } from 'payload'
import { buildWebsiteDesignCss, DESIGN_COLOR_PRESETS, type WebsiteDesignDoc } from '@/lib/designTheme'

const DESIGN_FIELDS: (keyof WebsiteDesignDoc)[] = [
  'colorPreset',
  'primaryColor', 'headerBgColor', 'secondaryColor', 'iconColor', 'accentColor',
  'highlightTextColor', 'pageBgColor', 'sectionAltBgColor', 'textColor', 'headingColor',
  'bodyFont', 'headingFont', 'baseFontSize', 'containerWidth', 'borderRadius',
  'sectionSpacing', 'headerVariant', 'headerSticky', 'footerTheme', 'innerPageLayout', 'customCss',
]

export const WebsiteDesignPreviewField: UIFieldClientComponent = () => {
  const frameRef = useRef<HTMLIFrameElement>(null)
  const design = useFormFields(([fields]) => {
    const values: WebsiteDesignDoc = {}
    for (const key of DESIGN_FIELDS) {
      const value = fields[key]?.value
      if (typeof value === 'string' || typeof value === 'boolean') {
        ;(values as Record<string, string | boolean>)[key] = value
      }
    }
    const preset = values.colorPreset
    if (typeof preset === 'string' && preset !== 'custom' && DESIGN_COLOR_PRESETS[preset]) {
      Object.assign(values, DESIGN_COLOR_PRESETS[preset])
    }
    return values
  })
  const previewCss = useMemo(() => buildWebsiteDesignCss(design), [design])

  useEffect(() => {
    const frame = frameRef.current
    if (!frame) return
    try {
      const doc = frame.contentDocument
      if (!doc?.head) return
      let style = doc.getElementById('admin-design-preview-styles') as HTMLStyleElement | null
      if (!style) {
        style = doc.createElement('style')
        style.id = 'admin-design-preview-styles'
        doc.head.appendChild(style)
      }
      style.textContent = previewCss
    } catch {
      // The preview remains usable when the public site is hosted on another origin.
    }
  }, [previewCss])

  return (
    <section className="sankara-design-preview" aria-label="Live website design preview">
      <div className="sankara-design-preview-head">
        <div>
          <strong>Live Website Preview</strong>
          <p>Unsaved color and layout changes appear here. Save the Design form to publish them.</p>
        </div>
        <a href="/" target="_blank" rel="noreferrer">Open full website</a>
      </div>
      <div className="sankara-design-preview-frame-wrap">
        <iframe
          ref={frameRef}
          title="Website preview with current design settings"
          src="/"
          onLoad={() => {
            const frame = frameRef.current
            try {
              const doc = frame?.contentDocument
              if (!doc?.head) return
              let style = doc.getElementById('admin-design-preview-styles') as HTMLStyleElement | null
              if (!style) {
                style = doc.createElement('style')
                style.id = 'admin-design-preview-styles'
                doc.head.appendChild(style)
              }
              style.textContent = previewCss
            } catch {
              // Cross-origin preview pages cannot receive draft styles.
            }
          }}
        />
      </div>
    </section>
  )
}

'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useForm, useFormFields, useFormModified, useFormProcessing } from '@payloadcms/ui'
import type { UIFieldClientComponent } from 'payload'
import {
  buildWebsiteDesignCss,
  DESIGN_COLOR_PRESETS,
  type WebsiteDesignDoc,
} from '@/lib/designTheme'
import { ButtonLoader, LoadingOverlay } from './loading'

const COLOR_KEYS: (keyof WebsiteDesignDoc)[] = [
  'primaryColor',
  'headerBgColor',
  'secondaryColor',
  'iconColor',
  'accentColor',
  'highlightTextColor',
  'pageBgColor',
  'sectionAltBgColor',
  'textColor',
  'headingColor',
]

const DESIGN_FIELDS: (keyof WebsiteDesignDoc)[] = [
  'colorPreset',
  ...COLOR_KEYS,
  'bodyFont',
  'headingFont',
  'baseFontSize',
  'containerWidth',
  'borderRadius',
  'sectionSpacing',
  'headerVariant',
  'headerSticky',
  'footerTheme',
  'innerPageLayout',
  'welcomeLayout',
  'customCss',
]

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

export const WebsiteDesignPreviewField: UIFieldClientComponent = () => {
  const frameRef = useRef<HTMLIFrameElement>(null)
  const { dispatchFields } = useForm()
  const modified = useFormModified()
  const processing = useFormProcessing()
  const wasProcessingRef = useRef(false)
  const prevPresetRef = useRef<string | null>(null)
  const [liveOverrides, setLiveOverrides] = useState<Partial<WebsiteDesignDoc>>({})
  const [savedNotice, setSavedNotice] = useState('')
  const [frameLoading, setFrameLoading] = useState(true)

  const formDesignJson = useFormFields(([fields]) => {
    const values: WebsiteDesignDoc = {}
    for (const key of DESIGN_FIELDS) {
      const value = fields[key]?.value
      if (typeof value === 'string' || typeof value === 'boolean') {
        ;(values as Record<string, string | boolean>)[key] = value
      }
    }
    return JSON.stringify(values)
  })

  const formDesign = useMemo<WebsiteDesignDoc>(() => {
    try {
      return JSON.parse(formDesignJson) as WebsiteDesignDoc
    } catch {
      return {}
    }
  }, [formDesignJson])

  // Listen for instant color-picker drag / swatch clicks for 0ms preview updates
  useEffect(() => {
    const onColorLive = (event: Event) => {
      const detail = (event as CustomEvent<{ name?: string; value?: string }>).detail
      if (!detail?.name || typeof detail.value !== 'string') return
      const key = detail.name as keyof WebsiteDesignDoc
      const nextVal = detail.value
      setLiveOverrides((prev) => {
        if (prev[key] === nextVal) return prev
        return { ...prev, [key]: nextVal }
      })
    }
    window.addEventListener('sankara-color-live-change', onColorLive)
    return () => window.removeEventListener('sankara-color-live-change', onColorLive)
  }, [])

  // When the user actively switches the Preset dropdown (e.g. classic -> royal-navy),
  // immediately apply that preset's colors to BOTH the preview and the form swatches.
  useEffect(() => {
    const nextPreset = typeof formDesign.colorPreset === 'string' ? formDesign.colorPreset : ''
    if (prevPresetRef.current === null) {
      prevPresetRef.current = nextPreset
      return
    }
    if (nextPreset === prevPresetRef.current) return
    prevPresetRef.current = nextPreset

    if (nextPreset && nextPreset !== 'custom' && DESIGN_COLOR_PRESETS[nextPreset]) {
      const presetColors = DESIGN_COLOR_PRESETS[nextPreset]
      setLiveOverrides((prev) => (Object.keys(prev).length === 0 ? prev : {}))
      for (const key of COLOR_KEYS) {
        const val = presetColors[key as keyof typeof presetColors]
        if (typeof val === 'string') {
          dispatchFields({ type: 'UPDATE', path: key, value: val })
        }
      }
    }
  }, [formDesign.colorPreset, dispatchFields])

  const effectiveDesign = useMemo<WebsiteDesignDoc>(
    () => ({ ...formDesign, ...liveOverrides }),
    [formDesign, liveOverrides],
  )

  const previewCss = useMemo(() => buildWebsiteDesignCss(effectiveDesign), [effectiveDesign])

  const applyCssToFrame = useCallback(
    (css: string) => {
      const frame = frameRef.current
      if (!frame) return
      // 1. Direct same-origin DOM style injection (instant, always last in <head>)
      try {
        const doc = frame.contentDocument
        if (doc?.head) {
          let style = doc.getElementById('admin-design-preview-styles') as HTMLStyleElement | null
          if (!style) {
            style = doc.createElement('style')
            style.id = 'admin-design-preview-styles'
          }
          style.textContent = css
          // Append to end of <head> so it overrides saved #website-design-vars
          doc.head.appendChild(style)
        }
      } catch {
        // Cross-origin preview pages use postMessage below
      }
      // 2. Also send via postMessage to LivePreviewListener
      try {
        frame.contentWindow?.postMessage(
          { type: 'sankara-design-preview', css },
          window.location.origin,
        )
      } catch {
        // Ignore if iframe is still initializing
      }
    },
    [],
  )

  useEffect(() => {
    applyCssToFrame(previewCss)
  }, [previewCss, applyCssToFrame])

  // Detect when Save completes (processing: true -> false) and auto-refresh BOTH preview iframe AND all open live site tabs!
  useEffect(() => {
    if (wasProcessingRef.current && !processing && !modified) {
      setLiveOverrides((prev) => (Object.keys(prev).length === 0 ? prev : {}))
      setSavedNotice('Saved! Live website refreshed.')
      broadcastSiteRefresh()

      // Refresh preview iframe immediately so server-rendered changes (layout, toggles, CSS) reflect live
      const frame = frameRef.current
      if (frame) {
        try {
          frame.contentWindow?.postMessage(
            { type: 'sankara-site-saved' },
            window.location.origin,
          )
        } catch {
          // Ignore
        }
        try {
          if (frame.contentWindow) {
            frame.contentWindow.location.reload()
          }
        } catch {
          frame.src = `/?_r=${Date.now()}`
        }
      }

      const timer = window.setTimeout(() => setSavedNotice(''), 3500)
      wasProcessingRef.current = processing
      return () => window.clearTimeout(timer)
    }
    wasProcessingRef.current = processing
  }, [processing, modified])

  return (
    <section className="sankara-design-preview" aria-label="Live website design preview">
      <div className="sankara-design-preview-head">
        <div>
          <strong>Live Website Preview</strong>
          <p>
            {savedNotice ? (
              <span style={{ color: '#047857', fontWeight: 600 }}>{savedNotice}</span>
            ) : (
              'Color & layout changes appear instantly below. Save auto-refreshes the live site.'
            )}
          </p>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <ButtonLoader
            className="sankara-upload-btn is-compact"
            loading={frameLoading}
            loadingText="Refreshing..."
            onClick={() => {
              const frame = frameRef.current
              setFrameLoading(true)
              if (frame?.contentWindow) {
                try {
                  frame.contentWindow.location.reload()
                } catch {
                  frame.src = `/?_r=${Date.now()}`
                }
              }
            }}
          >
            Refresh
          </ButtonLoader>
          <a href="/" target="_blank" rel="noreferrer">
            Open full website
          </a>
        </div>
      </div>
      <LoadingOverlay active={frameLoading} label="Loading preview..." className="sankara-design-preview-frame-wrap">
        <iframe
          ref={frameRef}
          title="Website preview with current design settings"
          src="/"
          onLoad={() => {
            applyCssToFrame(previewCss)
            setFrameLoading(false)
          }}
        />
      </LoadingOverlay>
    </section>
  )
}

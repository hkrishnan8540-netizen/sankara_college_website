'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

const LIVE_CHANNEL_NAME = 'sankara-site-live-refresh'

function applyDraftPreviewCss(css: string) {
  if (typeof document === 'undefined' || !document.head) return
  let style = document.getElementById('admin-design-preview-styles') as HTMLStyleElement | null
  if (!style) {
    style = document.createElement('style')
    style.id = 'admin-design-preview-styles'
  }
  style.textContent = css
  document.head.appendChild(style)
}

function clearDraftPreviewCss() {
  if (typeof document === 'undefined') return
  const style = document.getElementById('admin-design-preview-styles')
  if (style) style.remove()
}

/**
 * Keeps BOTH embedded admin previews AND open public website tabs live-synced:
 * - Applies unsaved CSS changes instantaneously in the preview iframe
 * - Automatically refreshes open site tabs the moment Design / Content is saved in /admin
 */
export function LivePreviewListener() {
  const router = useRouter()

  useEffect(() => {
    if (typeof window === 'undefined') return

    const origin = window.location.origin
    const isEmbedded = window.parent !== window

    if (isEmbedded) {
      window.parent.postMessage({ type: 'payload-live-preview', ready: true }, origin)
    }

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== origin) return
      const payload = event.data
      if (!payload || typeof payload !== 'object') return

      if (payload.type === 'sankara-design-preview' && typeof payload.css === 'string') {
        applyDraftPreviewCss(payload.css)
        return
      }
      if (payload.type === 'sankara-site-saved' || payload.type === 'payload-document-event') {
        clearDraftPreviewCss()
        router.refresh()
      }
    }

    const onStorage = (event: StorageEvent) => {
      if (event.key === 'sankara-site-updated') {
        clearDraftPreviewCss()
        router.refresh()
      }
    }

    let channel: BroadcastChannel | null = null
    try {
      if ('BroadcastChannel' in window) {
        channel = new BroadcastChannel(LIVE_CHANNEL_NAME)
        channel.onmessage = (event) => {
          if (event?.data?.type === 'site-updated') {
            clearDraftPreviewCss()
            router.refresh()
          }
        }
      }
    } catch {
      // Ignore if BroadcastChannel is unavailable
    }

    window.addEventListener('message', onMessage)
    window.addEventListener('storage', onStorage)

    return () => {
      window.removeEventListener('message', onMessage)
      window.removeEventListener('storage', onStorage)
      if (channel) {
        try {
          channel.close()
        } catch {
          // Ignore
        }
      }
    }
  }, [router])

  return null
}

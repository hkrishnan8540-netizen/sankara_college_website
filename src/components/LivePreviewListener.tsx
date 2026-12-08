'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

/**
 * Listens for Payload Admin Live Preview handshake & document save events
 * so embedded previews inside /admin refresh automatically without affecting public pages.
 */
export function LivePreviewListener() {
  const router = useRouter()

  useEffect(() => {
    if (typeof window === 'undefined' || window.parent === window) {
      return
    }

    const origin = window.location.origin
    window.parent.postMessage({ type: 'payload-live-preview', ready: true }, origin)

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== origin) return
      const payload = event.data
      if (!payload || typeof payload !== 'object') return
      if (payload.type === 'payload-document-event') {
        router.refresh()
      }
    }

    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [router])

  return null
}

'use client'

export type UploadTaskStatus =
  | 'queued'
  | 'uploading'
  | 'processing'
  | 'success'
  | 'error'
  | 'cancelled'

export interface UploadTask<TDoc = unknown> {
  id: string
  file: File
  name: string
  size: number
  loaded: number
  percent: number
  status: UploadTaskStatus
  error?: string
  resultDoc?: TDoc
  previewUrl?: string
}

export type AdminToastType = 'success' | 'error' | 'info' | 'warning' | 'cancelled'

export interface AdminToastPayload {
  id?: string
  type: AdminToastType
  title: string
  message?: string
  durationMs?: number
}

export const ADMIN_TOAST_EVENT = 'sankara-admin-toast'
export const ADMIN_NAV_START_EVENT = 'sankara-admin-nav-start'
export const ADMIN_FETCH_EVENT = 'sankara-admin-fetch-state'

export function dispatchAdminToast(payload: AdminToastPayload): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(
    new CustomEvent<AdminToastPayload>(ADMIN_TOAST_EVENT, {
      detail: {
        id: payload.id || `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        ...payload,
      },
    }),
  )
}

export function dispatchAdminNavStart(href?: string): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(ADMIN_NAV_START_EVENT, { detail: { href } }))
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)))
  const value = bytes / Math.pow(1024, idx)
  if (idx === 0) return `${Math.round(value)} B`
  return `${value >= 10 ? value.toFixed(1) : value.toFixed(1).replace(/\.0$/, '')} ${units[idx]}`
}

export function createUploadTaskId(file: File): string {
  return `upl-${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${file.name.slice(0, 16)}`
}

export function isImageFile(file: File): boolean {
  return file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|svg|avif|bmp|ico)$/i.test(file.name)
}

export function isVideoFile(file: File): boolean {
  return file.type.startsWith('video/') || /\.(mp4|webm|ogg|mov)$/i.test(file.name)
}

export function validateUploadFile(
  file: File,
  options?: {
    imagesOnly?: boolean
    acceptExtensions?: string[]
    maxBytes?: number
  },
): string | null {
  const maxBytes = options?.maxBytes ?? 25 * 1024 * 1024
  if (file.size === 0) {
    return `"${file.name}" is empty (0 bytes).`
  }
  if (file.size > maxBytes) {
    return `"${file.name}" exceeds the ${formatBytes(maxBytes)} limit (${formatBytes(file.size)}).`
  }
  if (options?.imagesOnly && !isImageFile(file)) {
    return `"${file.name}" is not a supported image format (JPG, PNG, WEBP, GIF, SVG).`
  }
  if (options?.acceptExtensions && options.acceptExtensions.length > 0) {
    const lowerName = file.name.toLowerCase()
    const okExt = options.acceptExtensions.some((ext) => lowerName.endsWith(ext.toLowerCase()))
    const okMime =
      (options.acceptExtensions.includes('.pdf') && file.type === 'application/pdf') ||
      (isImageFile(file) &&
        options.acceptExtensions.some((e) => ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg'].includes(e))) ||
      (isVideoFile(file) &&
        options.acceptExtensions.some((e) => ['.mp4', '.webm', '.mov', '.ogg'].includes(e)))
    if (!okExt && !okMime) {
      return `"${file.name}" format is not supported.`
    }
  }
  return null
}

export interface XhrUploadHandle<TDoc = Record<string, unknown>> {
  promise: Promise<{
    status: 'success' | 'error' | 'cancelled'
    doc?: TDoc
    error?: string
  }>
  abort: () => void
}

/**
 * Genuine XMLHttpRequest upload with real-time `xhr.upload.onprogress` events.
 * Transitions to `processing` once 100% of bytes are transmitted while waiting for the server.
 */
export function startMediaUploadWithProgress<TDoc = Record<string, unknown>>(params: {
  file: File
  endpoint?: string
  alt?: string
  onProgress: (loaded: number, total: number, percent: number) => void
  onProcessing: () => void
}): XhrUploadHandle<TDoc> {
  const { file, endpoint = '/api/media', alt, onProgress, onProcessing } = params
  const xhr = new XMLHttpRequest()
  let abortedByUser = false
  let enteredProcessing = false

  const promise = new Promise<{
    status: 'success' | 'error' | 'cancelled'
    doc?: TDoc
    error?: string
  }>((resolve) => {
    const form = new FormData()
    form.append('file', file)
    const cleanAlt =
      alt ||
      file.name.replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ').trim() ||
      'Uploaded Media'
    form.append('_payload', JSON.stringify({ alt: cleanAlt }))

    xhr.open('POST', endpoint, true)
    xhr.withCredentials = true

    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable) return
      const loaded = Math.min(event.loaded, event.total)
      const pct = event.total > 0 ? Math.min(100, Math.round((loaded / event.total) * 100)) : 0
      onProgress(loaded, event.total, pct)
      if (loaded >= event.total && !enteredProcessing) {
        enteredProcessing = true
        onProcessing()
      }
    }

    xhr.upload.onload = () => {
      onProgress(file.size, file.size, 100)
      if (!enteredProcessing) {
        enteredProcessing = true
        onProcessing()
      }
    }

    xhr.onload = () => {
      let json: { doc?: TDoc; errors?: { message?: string }[]; error?: string } | null = null
      try {
        json = JSON.parse(xhr.responseText || '{}')
      } catch {
        json = null
      }
      if (xhr.status >= 200 && xhr.status < 300 && json?.doc) {
        resolve({ status: 'success', doc: json.doc })
        return
      }
      const msg =
        json?.errors?.[0]?.message ||
        json?.error ||
        (xhr.status === 413
          ? 'File is too large for the server.'
          : xhr.status === 401 || xhr.status === 403
            ? 'Session expired or permission denied. Please sign in again.'
            : `Upload failed (HTTP ${xhr.status}).`)
      resolve({ status: 'error', error: msg })
    }

    xhr.onerror = () => {
      resolve({
        status: 'error',
        error: 'Network error during upload. Check your connection and retry.',
      })
    }

    xhr.onabort = () => {
      if (abortedByUser) {
        resolve({ status: 'cancelled' })
      } else {
        resolve({ status: 'error', error: 'Upload was interrupted.' })
      }
    }

    xhr.ontimeout = () => {
      resolve({ status: 'error', error: 'Upload timed out. Please retry.' })
    }

    xhr.send(form)
  })

  return {
    promise,
    abort: () => {
      abortedByUser = true
      try {
        xhr.abort()
      } catch {
        // Already completed or aborted
      }
    },
  }
}

export function inferActionLoadingLabel(rawText: string): string {
  const clean = rawText.replace(/\s+/g, ' ').trim().toLowerCase()
  if (!clean) return 'Processing...'
  if (clean.includes('save draft')) return 'Saving draft...'
  if (clean.includes('save')) return 'Saving...'
  if (clean.includes('update')) return 'Updating...'
  if (clean.includes('publish')) return 'Publishing...'
  if (clean.includes('unpublish')) return 'Unpublishing...'
  if (clean.includes('delete') || clean.includes('confirm')) return 'Deleting...'
  if (clean.includes('upload')) return 'Uploading...'
  if (clean.includes('log out') || clean.includes('sign out')) return 'Signing out...'
  if (clean.includes('log in') || clean.includes('login') || clean.includes('sign in')) return 'Signing in...'
  if (clean.includes('preview')) return 'Preparing preview...'
  if (clean.includes('add')) return 'Adding...'
  if (clean.includes('remove')) return 'Removing...'
  if (clean.includes('import')) return 'Importing...'
  if (clean.includes('export')) return 'Exporting...'
  if (clean.includes('restore')) return 'Restoring...'
  if (clean.includes('search')) return 'Searching...'
  if (clean.includes('create')) return 'Creating...'
  if (clean.includes('duplicate')) return 'Duplicating...'
  if (clean.includes('reset')) return 'Resetting...'
  if (clean.includes('apply')) return 'Applying...'
  return 'Processing...'
}

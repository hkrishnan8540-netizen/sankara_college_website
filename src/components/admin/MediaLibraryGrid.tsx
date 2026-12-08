'use client'

import React, { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Eye, FolderSearch, Grid3X3, MonitorUp, X } from 'lucide-react'

interface MediaDocSummary {
  id: number | string
  filename?: string
  url?: string
  alt?: string
  width?: number
  height?: number
  filesize?: number
  mimeType?: string
}

interface SystemImageItem {
  filename: string
  relativeUrl: string
  folder: string
  size: number
}

function isTransparentIcon(filename?: string | null): boolean {
  if (!filename) return false
  const f = filename.toLowerCase()
  return (
    f.includes('-ico.png') ||
    f.includes('logo.png') ||
    f.includes('quick') ||
    f.includes('camp-arr') ||
    f.includes('gallery-search') ||
    f.includes('plus-ico') ||
    f.includes('arrow')
  )
}

export function MediaLibraryGrid() {
  const router = useRouter()
  const [expanded, setExpanded] = useState(true)
  const [tab, setTab] = useState<'media' | 'system'>('media')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalDocs, setTotalDocs] = useState(0)
  const [docs, setDocs] = useState<MediaDocSummary[]>([])
  const [systemImages, setSystemImages] = useState<SystemImageItem[]>([])
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [statusMsg, setStatusMsg] = useState('')
  const [zoomItem, setZoomItem] = useState<{ url: string; title: string; dark: boolean } | null>(null)

  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [reloadTick, setReloadTick] = useState(0)

  useEffect(() => {
    if (!expanded) return
    let active = true
    setLoading(true)

    const timer = window.setTimeout(() => {
      if (tab === 'media') {
        const params = new URLSearchParams({
          limit: '18',
          page: String(page),
          sort: '-updatedAt',
        })
        params.set('where[mimeType][contains]', 'image')
        fetch(`/api/media?${params.toString()}`, { credentials: 'include' })
          .then((r) => r.json())
          .then((data) => {
            if (!active) return
            setDocs(Array.isArray(data?.docs) ? data.docs : [])
            setTotalPages(Number(data?.totalPages) || 1)
            setTotalDocs(Number(data?.totalDocs) || 0)
          })
          .finally(() => {
            if (active) setLoading(false)
          })
      } else {
        fetch('/portal-api/system-images', { credentials: 'include' })
          .then((r) => r.json())
          .then((data) => {
            if (!active) return
            setSystemImages(Array.isArray(data?.images) ? data.images : [])
          })
          .finally(() => {
            if (active) setLoading(false)
          })
      }
    }, 60)

    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [expanded, tab, page, reloadTick])

  const handlePcUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    if (!files.length) return
    setUploading(true)
    setStatusMsg('')
    let uploadedCount = 0
    for (const file of files) {
      try {
        const form = new FormData()
        form.append('file', file)
        const alt = file.name.replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ').trim() || 'Media File'
        form.append('_payload', JSON.stringify({ alt }))
        const res = await fetch('/api/media', { method: 'POST', credentials: 'include', body: form })
        if (res.ok) uploadedCount++
      } catch {
        // continue remaining files
      }
    }
    setUploading(false)
    if (uploadedCount > 0) {
      setStatusMsg(`Uploaded ${uploadedCount} file(s) from your computer.`)
      setReloadTick((t) => t + 1)
      router.refresh()
    }
  }

  const handleImportSystemAsset = async (item: SystemImageItem) => {
    setUploading(true)
    setStatusMsg('')
    try {
      const res = await fetch('/portal-api/system-images', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ relativeUrl: item.relativeUrl }),
      })
      const json = await res.json()
      if (res.ok && json?.doc?.id) {
        setStatusMsg(`Ready in Media Library: ${json.doc.filename}`)
        setTab('media')
        setReloadTick((t) => t + 1)
        router.refresh()
      }
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="sankara-media-gallery-panel">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,.pdf"
        multiple
        style={{ display: 'none' }}
        onChange={handlePcUpload}
      />

      <div className="sankara-media-gallery-head">
        <div className="sankara-media-gallery-title">
          <Grid3X3 size={17} strokeWidth={2} />
          <div>
            <strong>Visual Image Previews &amp; System Browser</strong>
            <span>
              Preview photos large, zoom full size, upload directly from your computer, or browse /assets/images.
            </span>
          </div>
        </div>

        <div className="sankara-media-gallery-btns">
          <button
            type="button"
            className="sankara-upload-btn is-primary"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
          >
            <MonitorUp size={14} strokeWidth={2} />
            <span>{uploading ? 'Uploading...' : 'Upload'}</span>
          </button>
          <button
            type="button"
            className="sankara-upload-btn"
            onClick={() => setExpanded((v) => !v)}
          >
            <span>{expanded ? 'Hide Grid' : 'Show Preview Grid'}</span>
          </button>
        </div>
      </div>

      {statusMsg && <div className="sankara-media-status">{statusMsg}</div>}

      {expanded && (
        <div className="sankara-media-gallery-body">
          <div className="sankara-picker-toolbar">
            <div className="sankara-picker-tabs">
              <button
                type="button"
                className={`sankara-tab-pill${tab === 'media' ? ' is-active' : ''}`}
                onClick={() => {
                  setTab('media')
                  setPage(1)
                }}
              >
                Media Library Images ({totalDocs})
              </button>
              <button
                type="button"
                className={`sankara-tab-pill${tab === 'system' ? ' is-active' : ''}`}
                onClick={() => setTab('system')}
              >
                <FolderSearch size={13} strokeWidth={2} style={{ marginRight: 5 }} />
                System Assets (/assets/images)
              </button>
            </div>
          </div>

          {loading ? (
            <div className="sankara-picker-empty">Loading visual previews...</div>
          ) : tab === 'media' ? (
            <>
              <div className="sankara-media-visual-grid">
                {docs.map((doc) => {
                  const src =
                    doc.url || (doc.filename ? `/api/media/file/${encodeURIComponent(doc.filename)}` : '')
                  const dark = isTransparentIcon(doc.filename)
                  return (
                    <div key={doc.id} className="sankara-media-visual-card">
                      <div
                        className={`sankara-picker-thumb${dark ? ' is-dark-backdrop' : ''}`}
                        onClick={() =>
                          src &&
                          setZoomItem({
                            url: src,
                            title: doc.filename || `Media #${doc.id}`,
                            dark,
                          })
                        }
                        title="Click to zoom full image"
                      >
                        {src && <img src={src} alt={doc.alt || doc.filename || ''} loading="lazy" />}
                      </div>
                      <div className="sankara-picker-caption">
                        <strong title={doc.filename}>{doc.filename}</strong>
                        <span>{doc.width && doc.height ? `${doc.width}×${doc.height} px` : 'Image'}</span>
                      </div>
                      <div className="sankara-media-card-actions">
                        {src && (
                          <button
                            type="button"
                            className="sankara-upload-btn is-compact"
                            onClick={() =>
                              setZoomItem({
                                url: src,
                                title: doc.filename || `Media #${doc.id}`,
                                dark,
                              })
                            }
                          >
                            <Eye size={12} />
                            <span>Zoom</span>
                          </button>
                        )}
                        <a href={`/admin/collections/media/${doc.id}`} className="sankara-upload-btn is-compact">
                          Edit
                        </a>
                      </div>
                    </div>
                  )
                })}
              </div>

              {totalPages > 1 && (
                <div className="sankara-picker-footer" style={{ marginTop: 12 }}>
                  <button
                    type="button"
                    className="sankara-upload-btn"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    ← Prev
                  </button>
                  <span>
                    Page {page} of {totalPages}
                  </span>
                  <button
                    type="button"
                    className="sankara-upload-btn"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next →
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="sankara-media-visual-grid">
              {systemImages.slice(0, 72).map((item) => {
                const dark = isTransparentIcon(item.filename)
                return (
                  <div key={item.relativeUrl} className="sankara-media-visual-card">
                    <div
                      className={`sankara-picker-thumb${dark ? ' is-dark-backdrop' : ''}`}
                      onClick={() =>
                        setZoomItem({ url: item.relativeUrl, title: item.filename, dark })
                      }
                    >
                      <img src={item.relativeUrl} alt={item.filename} loading="lazy" />
                    </div>
                    <div className="sankara-picker-caption">
                      <strong title={item.relativeUrl}>{item.filename}</strong>
                      <span>{Math.max(1, Math.round(item.size / 1024))} KB</span>
                    </div>
                    <div className="sankara-media-card-actions">
                      <button
                        type="button"
                        className="sankara-upload-btn is-compact"
                        onClick={() =>
                          setZoomItem({ url: item.relativeUrl, title: item.filename, dark })
                        }
                      >
                        <Eye size={12} />
                        <span>Zoom</span>
                      </button>
                      <button
                        type="button"
                        className="sankara-upload-btn is-compact is-primary"
                        disabled={uploading}
                        onClick={() => handleImportSystemAsset(item)}
                      >
                        Add to Media
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {zoomItem && (
        <div
          className="sankara-modal-overlay"
          role="dialog"
          aria-modal="true"
          onClick={() => setZoomItem(null)}
        >
          <div className="sankara-zoom-modal" onClick={(e) => e.stopPropagation()}>
            <div className="sankara-modal-head">
              <div>
                <strong>{zoomItem.title}</strong>
              </div>
              <button
                type="button"
                className="sankara-modal-close"
                aria-label="Close zoom preview"
                onClick={() => setZoomItem(null)}
              >
                <X size={18} />
              </button>
            </div>
            <div className={`sankara-zoom-body${zoomItem.dark ? ' is-dark-backdrop' : ''}`}>
              <img src={zoomItem.url} alt={zoomItem.title} />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

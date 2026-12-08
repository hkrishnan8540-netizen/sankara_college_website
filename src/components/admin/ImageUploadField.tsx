'use client'

import React, { useEffect, useRef, useState } from 'react'
import { UploadField, useField } from '@payloadcms/ui'
import type { UploadFieldClientComponent } from 'payload'
import { Eye, FolderSearch, Image as ImageIcon, MonitorUp, X } from 'lucide-react'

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

function extractMediaId(val: unknown): number | string | null {
  if (typeof val === 'number' || typeof val === 'string') return val
  if (val && typeof val === 'object' && 'id' in val) {
    const idVal = (val as { id?: unknown }).id
    if (typeof idVal === 'number' || typeof idVal === 'string') return idVal
  }
  return null
}

export const ImageUploadField: UploadFieldClientComponent = (props) => {
  const { path, readOnly } = props
  const { value, setValue } = useField<unknown>({ path })

  const [mediaDoc, setMediaDoc] = useState<MediaDocSummary | null>(null)
  const [zoomOpen, setZoomOpen] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [pickerTab, setPickerTab] = useState<'media' | 'system'>('media')
  const [mediaResults, setMediaResults] = useState<MediaDocSummary[]>([])
  const [mediaPage, setMediaPage] = useState(1)
  const [mediaTotalPages, setMediaTotalPages] = useState(1)
  const [systemResults, setSystemResults] = useState<SystemImageItem[]>([])
  const [loadingList, setLoadingList] = useState(false)
  const [uploadingLocal, setUploadingLocal] = useState(false)
  const [actionError, setActionError] = useState('')

  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const mediaId = extractMediaId(value)

  // Fetch selected media document metadata for full preview card
  useEffect(() => {
    let active = true
    if (value && typeof value === 'object' && 'url' in value && (value as MediaDocSummary).url) {
      setMediaDoc(value as MediaDocSummary)
      return
    }
    if (!mediaId) {
      setMediaDoc(null)
      return
    }
    fetch(`/api/media/${mediaId}?depth=0`, { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((doc) => {
        if (active && doc?.id) {
          setMediaDoc(doc as MediaDocSummary)
        }
      })
      .catch(() => {
        // Keep silent if document unavailable
      })
    return () => {
      active = false
    }
  }, [mediaId, value])

  // Load Media Library or System Folder images when visual picker modal opens
  useEffect(() => {
    if (!pickerOpen) return
    let active = true
    setLoadingList(true)
    setActionError('')

    const timer = window.setTimeout(() => {
      if (pickerTab === 'media') {
        const params = new URLSearchParams({
          limit: '30',
          page: String(mediaPage),
          sort: '-updatedAt',
        })
        params.set('where[mimeType][contains]', 'image')
        fetch(`/api/media?${params.toString()}`, { credentials: 'include' })
          .then((r) => r.json())
          .then((data) => {
            if (!active) return
            setMediaResults(Array.isArray(data?.docs) ? data.docs : [])
            setMediaTotalPages(Number(data?.totalPages) || 1)
          })
          .catch(() => {
            if (active) setActionError('Could not load Media Library images.')
          })
          .finally(() => {
            if (active) setLoadingList(false)
          })
      } else {
        fetch('/portal-api/system-images', { credentials: 'include' })
          .then((r) => r.json())
          .then((data) => {
            if (!active) return
            setSystemResults(Array.isArray(data?.images) ? data.images : [])
          })
          .catch(() => {
            if (active) setActionError('Could not load System folder images.')
          })
          .finally(() => {
            if (active) setLoadingList(false)
          })
      }
    }, 60)

    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [pickerOpen, pickerTab, mediaPage])

  const handleLocalFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setActionError('Please choose a valid image file (JPG, PNG, WEBP, GIF, or SVG).')
      return
    }
    if (file.size > 15 * 1024 * 1024) {
      setActionError('Image file size must be 15 MB or smaller.')
      return
    }
    setUploadingLocal(true)
    setActionError('')
    try {
      const form = new FormData()
      form.append('file', file)
      const cleanAlt = file.name.replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ').trim() || 'Uploaded Image'
      form.append('_payload', JSON.stringify({ alt: cleanAlt }))
      const res = await fetch('/api/media', {
        method: 'POST',
        credentials: 'include',
        body: form,
      })
      const json = await res.json()
      if (!res.ok || !json?.doc?.id) {
        setActionError(json?.errors?.[0]?.message || 'Upload failed. Please try again.')
        return
      }
      setMediaDoc(json.doc as MediaDocSummary)
      setValue(json.doc.id)
      setPickerOpen(false)
    } catch {
      setActionError('Upload failed. Check file format and try again.')
    } finally {
      setUploadingLocal(false)
    }
  }

  const handleSelectSystemAsset = async (item: SystemImageItem) => {
    setUploadingLocal(true)
    setActionError('')
    try {
      const res = await fetch('/portal-api/system-images', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ relativeUrl: item.relativeUrl }),
      })
      const json = await res.json()
      if (!res.ok || !json?.doc?.id) {
        setActionError(json?.error || 'Could not select system image.')
        return
      }
      setMediaDoc(json.doc as MediaDocSummary)
      setValue(json.doc.id)
      setPickerOpen(false)
    } catch {
      setActionError('Could not link system image.')
    } finally {
      setUploadingLocal(false)
    }
  }

  const previewUrl =
    mediaDoc?.url || (mediaDoc?.filename ? `/api/media/file/${encodeURIComponent(mediaDoc.filename)}` : '')
  const isImage = !mediaDoc?.mimeType || mediaDoc.mimeType.startsWith('image/')
  const darkIconBox = isTransparentIcon(mediaDoc?.filename || previewUrl)

  return (
    <div className="sankara-upload-enhanced">
      <UploadField {...props} />

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handleLocalFileChange}
      />

      {/* Quick System Upload & Visual Image Picker Bar */}
      {!readOnly && (
        <div className="sankara-upload-actions">
          <button
            type="button"
            className="sankara-upload-btn is-primary"
            disabled={uploadingLocal}
            onClick={() => fileInputRef.current?.click()}
          >
            <MonitorUp size={14} strokeWidth={2} />
            <span>{uploadingLocal ? 'Uploading...' : 'Upload'}</span>
          </button>

          <button
            type="button"
            className="sankara-upload-btn"
            disabled={uploadingLocal}
            onClick={() => {
              setMediaPage(1)
              setPickerTab('media')
              setPickerOpen(true)
            }}
          >
            <FolderSearch size={14} strokeWidth={2} />
            <span>Browse Gallery &amp; System Assets</span>
          </button>
        </div>
      )}

      {actionError && <div className="sankara-upload-error">{actionError}</div>}

      {/* Large Live Visual Image Preview Card */}
      {previewUrl && isImage && (
        <div className="sankara-image-preview-card">
          <div
            className={`sankara-image-preview-stage${darkIconBox ? ' is-dark-backdrop' : ''}`}
            onClick={() => setZoomOpen(true)}
            title="Click to inspect full-size preview"
          >
            <img src={previewUrl} alt={mediaDoc?.alt || mediaDoc?.filename || 'Image preview'} />
          </div>
          <div className="sankara-image-preview-meta">
            <div className="sankara-image-preview-info">
              <strong>{mediaDoc?.filename || `Media #${mediaId}`}</strong>
              <span>
                {mediaDoc?.width && mediaDoc?.height
                  ? `${mediaDoc.width} × ${mediaDoc.height} px`
                  : 'Image'}
                {typeof mediaDoc?.filesize === 'number'
                  ? ` · ${Math.max(1, Math.round(mediaDoc.filesize / 1024))} KB`
                  : ''}
              </span>
            </div>
            <button
              type="button"
              className="sankara-upload-btn is-compact"
              onClick={() => setZoomOpen(true)}
            >
              <Eye size={13} strokeWidth={2} />
              <span>Preview</span>
            </button>
          </div>
        </div>
      )}

      {/* Full-Size Lightbox Preview Modal */}
      {zoomOpen && previewUrl && (
        <div
          className="sankara-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Image full preview"
          onClick={() => setZoomOpen(false)}
        >
          <div className="sankara-zoom-modal" onClick={(e) => e.stopPropagation()}>
            <div className="sankara-modal-head">
              <div>
                <strong>{mediaDoc?.filename || 'Image Preview'}</strong>
                {mediaDoc?.width && mediaDoc?.height && (
                  <span>
                    {mediaDoc.width} × {mediaDoc.height} px
                  </span>
                )}
              </div>
              <button
                type="button"
                className="sankara-modal-close"
                aria-label="Close preview"
                onClick={() => setZoomOpen(false)}
              >
                <X size={18} />
              </button>
            </div>
            <div className={`sankara-zoom-body${darkIconBox ? ' is-dark-backdrop' : ''}`}>
              <img src={previewUrl} alt={mediaDoc?.alt || mediaDoc?.filename || 'Full preview'} />
            </div>
          </div>
        </div>
      )}

      {/* Visual Gallery + System Assets Picker Modal */}
      {pickerOpen && (
        <div
          className="sankara-modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Choose image from Media Library or System Assets"
          onClick={() => setPickerOpen(false)}
        >
          <div className="sankara-picker-modal" onClick={(e) => e.stopPropagation()}>
            <div className="sankara-modal-head">
              <div className="sankara-picker-title">
                <ImageIcon size={18} strokeWidth={2} />
                <div>
                  <strong>Select Image</strong>
                  <span>Choose from uploaded Media Library, System Assets, or upload from your PC.</span>
                </div>
              </div>
              <button
                type="button"
                className="sankara-modal-close"
                aria-label="Close image picker"
                onClick={() => setPickerOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="sankara-picker-toolbar" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
              <div className="sankara-picker-tabs">
                <button
                  type="button"
                  className={`sankara-tab-pill${pickerTab === 'media' ? ' is-active' : ''}`}
                  onClick={() => {
                    setPickerTab('media')
                    setMediaPage(1)
                  }}
                >
                  Website Media Library
                </button>
                <button
                  type="button"
                  className={`sankara-tab-pill${pickerTab === 'system' ? ' is-active' : ''}`}
                  onClick={() => setPickerTab('system')}
                >
                  System Folder (/assets/images)
                </button>
              </div>

              <button
                type="button"
                className="sankara-upload-btn is-primary"
                disabled={uploadingLocal}
                onClick={() => fileInputRef.current?.click()}
              >
                <MonitorUp size={14} strokeWidth={2} />
                <span>{uploadingLocal ? 'Uploading...' : 'Upload'}</span>
              </button>
            </div>

            <div className="sankara-picker-body">
              {loadingList ? (
                <div className="sankara-picker-empty">Loading images...</div>
              ) : pickerTab === 'media' ? (
                mediaResults.length === 0 ? (
                  <div className="sankara-picker-empty">No matching images found in Media Library.</div>
                ) : (
                  <div className="sankara-picker-grid">
                    {mediaResults.map((doc) => {
                      const src =
                        doc.url || (doc.filename ? `/api/media/file/${encodeURIComponent(doc.filename)}` : '')
                      const dark = isTransparentIcon(doc.filename)
                      const isSelected = String(mediaId) === String(doc.id)
                      return (
                        <button
                          key={doc.id}
                          type="button"
                          className={`sankara-picker-card${isSelected ? ' is-selected' : ''}`}
                          onClick={() => {
                            setMediaDoc(doc)
                            setValue(doc.id)
                            setPickerOpen(false)
                          }}
                        >
                          <div className={`sankara-picker-thumb${dark ? ' is-dark-backdrop' : ''}`}>
                            {src && <img src={src} alt={doc.alt || doc.filename || ''} loading="lazy" />}
                          </div>
                          <div className="sankara-picker-caption">
                            <strong title={doc.filename}>{doc.filename || `Media #${doc.id}`}</strong>
                            <span>
                              {doc.width && doc.height ? `${doc.width}×${doc.height}` : 'Image'}
                            </span>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                )
              ) : systemResults.length === 0 ? (
                <div className="sankara-picker-empty">No matching system images found under /public/assets.</div>
              ) : (
                <div className="sankara-picker-grid">
                  {systemResults.slice(0, 120).map((item) => {
                    const dark = isTransparentIcon(item.filename)
                    return (
                      <button
                        key={item.relativeUrl}
                        type="button"
                        className="sankara-picker-card"
                        disabled={uploadingLocal}
                        onClick={() => handleSelectSystemAsset(item)}
                      >
                        <div className={`sankara-picker-thumb${dark ? ' is-dark-backdrop' : ''}`}>
                          <img src={item.relativeUrl} alt={item.filename} loading="lazy" />
                        </div>
                        <div className="sankara-picker-caption">
                          <strong title={item.relativeUrl}>{item.filename}</strong>
                          <span>{Math.max(1, Math.round(item.size / 1024))} KB · System</span>
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>

            {pickerTab === 'media' && mediaTotalPages > 1 && (
              <div className="sankara-picker-footer">
                <button
                  type="button"
                  className="sankara-upload-btn"
                  disabled={mediaPage <= 1}
                  onClick={() => setMediaPage((p) => Math.max(1, p - 1))}
                >
                  ← Previous
                </button>
                <span>
                  Page {mediaPage} of {mediaTotalPages}
                </span>
                <button
                  type="button"
                  className="sankara-upload-btn"
                  disabled={mediaPage >= mediaTotalPages}
                  onClick={() => setMediaPage((p) => Math.min(mediaTotalPages, p + 1))}
                >
                  Next →
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

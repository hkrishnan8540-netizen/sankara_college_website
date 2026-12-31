'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FieldError, FieldLabel, useDocumentDrawer, useField } from '@payloadcms/ui'
import type { UploadFieldClientComponent } from 'payload'
import { ChevronDown, ChevronRight, FolderOpen, Image as ImageIcon, MonitorUp, Pencil, Search, Trash2, X } from 'lucide-react'
import {
  createUploadTaskId,
  dispatchAdminToast,
  startMediaUploadWithProgress,
  validateUploadFile,
  type UploadTask,
  type XhrUploadHandle,
} from '@/lib/adminLoading'
import {
  ButtonLoader,
  EmptyState,
  ErrorState,
  ImageSkeleton,
  LoadingOverlay,
  MediaGridSkeleton,
  UploadProgress,
} from './loading'

interface MediaGroupMeta {
  id: string
  label: string
  count: number
}

interface MediaDocSummary {
  id: number | string
  filename?: string
  url?: string
  alt?: string
  width?: number | null
  height?: number | null
  filesize?: number | null
  mimeType?: string
  group?: string
  groupLabel?: string
}

interface SystemImageItem {
  filename: string
  relativeUrl: string
  folder: string
  group?: string
  groupLabel?: string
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

function extractMediaId(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) return val
  if (typeof val === 'string' && /^\d+$/.test(val.trim())) return Number(val.trim())
  if (val && typeof val === 'object' && 'id' in val) {
    const idVal = (val as { id?: unknown }).id
    if (typeof idVal === 'number' && Number.isFinite(idVal)) return idVal
    if (typeof idVal === 'string' && /^\d+$/.test(idVal.trim())) return Number(idVal.trim())
  }
  return null
}

export const ImageUploadField: UploadFieldClientComponent = (props) => {
  const { field, path, readOnly } = props
  const { value, setValue, showError, errorMessage } = useField<unknown>({ path })

  const [mediaDoc, setMediaDoc] = useState<MediaDocSummary | null>(null)
  const [loadingDoc, setLoadingDoc] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [pickerTab, setPickerTab] = useState<'media' | 'system'>('media')
  const [mediaGroups, setMediaGroups] = useState<MediaGroupMeta[]>([])
  const [mediaResults, setMediaResults] = useState<MediaDocSummary[]>([])
  const [selectedMediaGroup, setSelectedMediaGroup] = useState<string>('all')

  const [systemGroups, setSystemGroups] = useState<MediaGroupMeta[]>([])
  const [systemResults, setSystemResults] = useState<SystemImageItem[]>([])
  const [selectedSystemGroup, setSelectedSystemGroup] = useState<string>('all')

  const [searchQuery, setSearchQuery] = useState('')
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({})
  const [loadingList, setLoadingList] = useState(false)
  const [listReloadTick, setListReloadTick] = useState(0)
  const [importingUrl, setImportingUrl] = useState<string | null>(null)
  const [actionError, setActionError] = useState('')
  const [refreshTick, setRefreshTick] = useState(0)
  const [dragActive, setDragActive] = useState(false)

  const [uploadTask, setUploadTask] = useState<UploadTask<MediaDocSummary> | null>(null)
  const uploadHandleRef = useRef<XhrUploadHandle<MediaDocSummary> | null>(null)
  const previewBlobRef = useRef<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const mediaId = extractMediaId(value)

  const [DocumentDrawer, , { openDrawer }] = useDocumentDrawer({
    collectionSlug: 'media',
    id: mediaId || undefined,
  })

  // Cleanup any blob URL and abort active XHR if unmounted
  useEffect(() => {
    return () => {
      uploadHandleRef.current?.abort()
      if (previewBlobRef.current) {
        URL.revokeObjectURL(previewBlobRef.current)
        previewBlobRef.current = null
      }
    }
  }, [])

  const openPickerWithSmartGroup = () => {
    const p = (path || field.name || '').toLowerCase()
    if (p.includes('staff') || p.includes('photo')) setSelectedMediaGroup('staff')
    else if (p.includes('patron') || p.includes('committee')) setSelectedMediaGroup('management')
    else if (p.includes('hero') || p.includes('slide') || p.includes('banner')) setSelectedMediaGroup('banners')
    else if (p.includes('gallery')) setSelectedMediaGroup('gallery')
    else if (p.includes('icon') || p.includes('logo') || p.includes('badge') || p.includes('acharya')) setSelectedMediaGroup('icons')
    else setSelectedMediaGroup('all')
    setSearchQuery('')
    setPickerTab('media')
    setPickerOpen(true)
  }

  // Fetch selected media document metadata for preview card
  useEffect(() => {
    let active = true
    if (
      refreshTick === 0 &&
      value &&
      typeof value === 'object' &&
      'url' in value &&
      (value as MediaDocSummary).url
    ) {
      setMediaDoc(value as MediaDocSummary)
      setLoadingDoc(false)
      return
    }
    if (!mediaId) {
      setMediaDoc(null)
      setLoadingDoc(false)
      return
    }
    setLoadingDoc(true)
    fetch(`/api/media/${mediaId}?depth=0`, { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((doc) => {
        if (active && doc?.id) {
          setMediaDoc(doc as MediaDocSummary)
        }
      })
      .catch(() => {
        // Keep preview gracefully without crashing
      })
      .finally(() => {
        if (active) setLoadingDoc(false)
      })
    return () => {
      active = false
    }
  }, [mediaId, value, refreshTick])

  // Load grouped Media Library or System Folder images when visual picker modal opens
  useEffect(() => {
    if (!pickerOpen) return
    let active = true
    setLoadingList(true)
    setActionError('')

    const endpoint = pickerTab === 'media' ? '/portal-api/media-groups?type=images' : '/portal-api/system-images'
    fetch(endpoint, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((data) => {
        if (!active) return
        if (pickerTab === 'media') {
          setMediaGroups(Array.isArray(data?.groups) ? data.groups : [])
          setMediaResults(Array.isArray(data?.items) ? data.items : [])
        } else {
          setSystemGroups(Array.isArray(data?.groups) ? data.groups : [])
          setSystemResults(Array.isArray(data?.images) ? data.images : [])
        }
      })
      .catch(() => {
        if (active) {
          setActionError(
            pickerTab === 'media'
              ? 'Could not load Media Library images. Please retry.'
              : 'Could not load System Folder images. Please retry.',
          )
        }
      })
      .finally(() => {
        if (active) setLoadingList(false)
      })

    return () => {
      active = false
    }
  }, [pickerOpen, pickerTab, listReloadTick])

  const groupedMediaSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const filtered = mediaResults.filter((doc) => {
      if (selectedMediaGroup !== 'all' && doc.group !== selectedMediaGroup) return false
      if (!q) return true
      return (
        (doc.filename || '').toLowerCase().includes(q) ||
        (doc.alt || '').toLowerCase().includes(q) ||
        (doc.groupLabel || '').toLowerCase().includes(q)
      )
    })
    const map = new Map<string, { id: string; label: string; items: MediaDocSummary[] }>()
    for (const g of mediaGroups) {
      map.set(g.id, { id: g.id, label: g.label, items: [] })
    }
    for (const item of filtered) {
      const gid = item.group || 'other'
      if (!map.has(gid)) {
        map.set(gid, { id: gid, label: item.groupLabel || 'Other Images', items: [] })
      }
      map.get(gid)!.items.push(item)
    }
    return Array.from(map.values()).filter((sec) => sec.items.length > 0)
  }, [mediaGroups, mediaResults, selectedMediaGroup, searchQuery])

  const groupedSystemSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const filtered = systemResults.filter((item) => {
      if (selectedSystemGroup !== 'all' && item.group !== selectedSystemGroup) return false
      if (!q) return true
      return (
        item.filename.toLowerCase().includes(q) ||
        (item.groupLabel || '').toLowerCase().includes(q)
      )
    })
    const map = new Map<string, { id: string; label: string; items: SystemImageItem[] }>()
    for (const g of systemGroups) {
      map.set(g.id, { id: g.id, label: g.label, items: [] })
    }
    for (const item of filtered) {
      const gid = item.group || 'other'
      if (!map.has(gid)) {
        map.set(gid, { id: gid, label: item.groupLabel || 'Other Assets', items: [] })
      }
      map.get(gid)!.items.push(item)
    }
    return Array.from(map.values()).filter((sec) => sec.items.length > 0)
  }, [systemGroups, systemResults, selectedSystemGroup, searchQuery])

  const toggleGroupCollapse = (key: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const runFileUpload = useCallback(
    async (file: File) => {
      const err = validateUploadFile(file, { imagesOnly: true, maxBytes: 15 * 1024 * 1024 })
      if (err) {
        setActionError(err)
        dispatchAdminToast({ type: 'error', title: 'Invalid image file', message: err })
        return
      }
      uploadHandleRef.current?.abort()
      if (previewBlobRef.current) {
        URL.revokeObjectURL(previewBlobRef.current)
      }
      const previewUrl = URL.createObjectURL(file)
      previewBlobRef.current = previewUrl

      const taskId = createUploadTaskId(file)
      setActionError('')
      setUploadTask({
        id: taskId,
        file,
        name: file.name,
        size: file.size,
        loaded: 0,
        percent: 0,
        status: 'uploading',
        previewUrl,
      })

      const handle = startMediaUploadWithProgress<MediaDocSummary>({
        file,
        endpoint: '/api/media',
        onProgress: (loaded, total, percent) => {
          setUploadTask((prev) =>
            prev && prev.id === taskId
              ? { ...prev, loaded, size: total || prev.size, percent, status: 'uploading' }
              : prev,
          )
        },
        onProcessing: () => {
          setUploadTask((prev) =>
            prev && prev.id === taskId
              ? { ...prev, loaded: prev.size, percent: 100, status: 'processing' }
              : prev,
          )
        },
      })
      uploadHandleRef.current = handle

      const result = await handle.promise
      if (uploadHandleRef.current === handle) uploadHandleRef.current = null

      if (result.status === 'cancelled') {
        setUploadTask((prev) =>
          prev && prev.id === taskId ? { ...prev, status: 'cancelled' } : prev,
        )
        dispatchAdminToast({ type: 'cancelled', title: 'Upload cancelled', message: file.name })
        return
      }

      if (result.status === 'error' || !result.doc?.id) {
        const message = result.error || 'Upload failed. Please retry.'
        setUploadTask((prev) =>
          prev && prev.id === taskId ? { ...prev, status: 'error', error: message } : prev,
        )
        setActionError(message)
        dispatchAdminToast({ type: 'error', title: 'Upload failed', message })
        return
      }

      setUploadTask((prev) =>
        prev && prev.id === taskId
          ? { ...prev, loaded: prev.size, percent: 100, status: 'success', resultDoc: result.doc }
          : prev,
      )
      setMediaDoc(result.doc)
      setValue(result.doc.id)
      setListReloadTick((t) => t + 1)
      setPickerOpen(false)
      dispatchAdminToast({ type: 'success', title: 'Image uploaded', message: file.name })
    },
    [setValue],
  )

  const handleLocalFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    void runFileUpload(file)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragActive(false)
    if (readOnly) return
    const file = e.dataTransfer.files?.[0]
    if (file) void runFileUpload(file)
  }

  const handleSelectSystemAsset = async (item: SystemImageItem) => {
    if (importingUrl) return
    setImportingUrl(item.relativeUrl)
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
        const msg = json?.error || 'Could not select system image.'
        setActionError(msg)
        dispatchAdminToast({ type: 'error', title: 'Import failed', message: msg })
        return
      }
      setMediaDoc(json.doc as MediaDocSummary)
      setValue(json.doc.id)
      setPickerOpen(false)
      dispatchAdminToast({ type: 'success', title: 'Image selected', message: item.filename })
    } catch {
      const msg = 'Could not link system image.'
      setActionError(msg)
      dispatchAdminToast({ type: 'error', title: 'Import failed', message: msg })
    } finally {
      setImportingUrl(null)
    }
  }

  const isUploading = uploadTask?.status === 'uploading' || uploadTask?.status === 'processing'
  const isBusy = isUploading || Boolean(importingUrl)
  const previewUrl =
    mediaDoc?.url ||
    (mediaDoc?.filename ? `/api/media/file/${encodeURIComponent(mediaDoc.filename)}` : '')
  const isImage = !mediaDoc?.mimeType || mediaDoc.mimeType.startsWith('image/')
  const darkIconBox = isTransparentIcon(mediaDoc?.filename || previewUrl)

  return (
    <div
      className={`sankara-img-field sk-dropzone${showError ? ' error' : ''}${dragActive ? ' is-drag-active' : ''}`}
      onDragOver={(e) => {
        if (readOnly) return
        e.preventDefault()
        if (!dragActive) setDragActive(true)
      }}
      onDragLeave={() => setDragActive(false)}
      onDrop={handleDrop}
    >
      <FieldLabel label={field.label} path={path} required={field.required} />
      <FieldError message={errorMessage} path={path} showError={showError} />

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handleLocalFileChange}
      />

      {previewUrl && isImage ? (
        <LoadingOverlay active={loadingDoc || isUploading} label={isUploading ? 'Replacing image...' : 'Loading preview...'}>
          <div className="sankara-img-card">
            <div className={`sankara-img-stage${darkIconBox ? ' is-dark-backdrop' : ''}`}>
              <ImageSkeleton
                src={previewUrl}
                alt={mediaDoc?.alt || mediaDoc?.filename || 'Selected image'}
                loading="eager"
              />
            </div>

            <div className="sankara-img-meta">
              <strong title={mediaDoc?.filename || ''}>
                {mediaDoc?.filename || `Image #${mediaId}`}
              </strong>
              <span>
                {mediaDoc?.width && mediaDoc?.height
                  ? `${mediaDoc.width} × ${mediaDoc.height} px`
                  : 'Image'}
                {typeof mediaDoc?.filesize === 'number'
                  ? ` · ${Math.max(1, Math.round(mediaDoc.filesize / 1024))} KB`
                  : ''}
              </span>
            </div>

            {!readOnly && (
              <div className="sankara-img-actions">
                <ButtonLoader
                  className="sankara-img-btn is-primary"
                  loading={isUploading}
                  loadingText={uploadTask?.status === 'processing' ? 'Processing...' : `Uploading ${uploadTask?.percent ?? 0}%`}
                  disabled={isBusy}
                  icon={<MonitorUp size={13} strokeWidth={2} />}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <span>Replace from System</span>
                </ButtonLoader>

                <button
                  type="button"
                  className="sankara-img-btn"
                  disabled={isBusy}
                  onClick={openPickerWithSmartGroup}
                >
                  <FolderOpen size={13} strokeWidth={2} />
                  <span>Replace from Media</span>
                </button>

                <button
                  type="button"
                  className="sankara-img-btn"
                  disabled={isBusy || !mediaId}
                  onClick={() => openDrawer()}
                >
                  <Pencil size={13} strokeWidth={2} />
                  <span>Edit</span>
                </button>

                <button
                  type="button"
                  className="sankara-img-btn is-danger"
                  disabled={isBusy}
                  onClick={() => {
                    setMediaDoc(null)
                    setValue(null)
                    setUploadTask(null)
                  }}
                >
                  <Trash2 size={13} strokeWidth={2} />
                  <span>Remove</span>
                </button>
              </div>
            )}
          </div>
        </LoadingOverlay>
      ) : (
        <LoadingOverlay active={loadingDoc} label="Loading image...">
          <div className="sankara-img-card is-empty">
            <div className="sankara-img-empty-stage">
              <ImageIcon size={24} strokeWidth={1.6} aria-hidden="true" />
              <span>{dragActive ? 'Drop image to upload' : 'No image selected (or drag & drop here)'}</span>
            </div>

            {!readOnly && (
              <div className="sankara-img-actions is-two">
                <ButtonLoader
                  className="sankara-img-btn is-primary"
                  loading={isUploading}
                  loadingText={uploadTask?.status === 'processing' ? 'Processing...' : `Uploading ${uploadTask?.percent ?? 0}%`}
                  disabled={isBusy}
                  icon={<MonitorUp size={13} strokeWidth={2} />}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <span>Upload from System</span>
                </ButtonLoader>

                <button
                  type="button"
                  className="sankara-img-btn"
                  disabled={isBusy}
                  onClick={openPickerWithSmartGroup}
                >
                  <FolderOpen size={13} strokeWidth={2} />
                  <span>Choose from Media</span>
                </button>
              </div>
            )}
          </div>
        </LoadingOverlay>
      )}

      {uploadTask && (
        <div style={{ marginTop: 8 }}>
          <UploadProgress
            task={uploadTask}
            onCancel={() => uploadHandleRef.current?.abort()}
            onRetry={() => void runFileUpload(uploadTask.file)}
            onDismiss={() => setUploadTask(null)}
          />
        </div>
      )}

      {actionError && !uploadTask && <div className="sankara-upload-error">{actionError}</div>}

      {mediaId && (
        <DocumentDrawer
          onSave={({ doc }) => {
            if (doc && doc.id) {
              setMediaDoc(doc as MediaDocSummary)
              setValue(doc.id)
              setRefreshTick((t) => t + 1)
              dispatchAdminToast({ type: 'success', title: 'Media updated' })
            }
          }}
          onDelete={() => {
            setMediaDoc(null)
            setValue(null)
            dispatchAdminToast({ type: 'info', title: 'Media removed' })
          }}
        />
      )}

      {/* Visual Gallery + System Assets Grouped Picker Modal */}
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
                  <strong>Select or Replace Image (Grouped)</strong>
                  <span>Browse images grouped by Staff Photos, Campus, Banners, Gallery, Icons &amp; more</span>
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

            <div
              className="sankara-picker-toolbar is-grouped"
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
              }}
            >
              <div className="sankara-picker-tabs">
                <button
                  type="button"
                  className={`sankara-tab-pill${pickerTab === 'media' ? ' is-active' : ''}`}
                  onClick={() => setPickerTab('media')}
                >
                  Media Library ({mediaResults.length})
                </button>
                <button
                  type="button"
                  className={`sankara-tab-pill${pickerTab === 'system' ? ' is-active' : ''}`}
                  onClick={() => setPickerTab('system')}
                >
                  System Images
                </button>
              </div>

              <div className="sankara-media-search">
                <Search size={14} />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name or group..."
                />
              </div>

              <ButtonLoader
                className="sankara-upload-btn is-primary"
                loading={isUploading}
                loadingText={uploadTask?.status === 'processing' ? 'Processing...' : `Uploading ${uploadTask?.percent ?? 0}%`}
                disabled={isBusy}
                icon={<MonitorUp size={14} strokeWidth={2} />}
                onClick={() => fileInputRef.current?.click()}
              >
                <span>Upload from System</span>
              </ButtonLoader>
            </div>

            {pickerTab === 'media' && mediaGroups.length > 0 && (
              <div className="sankara-media-group-chips is-modal">
                <button
                  type="button"
                  className={`sankara-media-group-chip${selectedMediaGroup === 'all' ? ' is-active' : ''}`}
                  onClick={() => setSelectedMediaGroup('all')}
                >
                  All Groups ({mediaResults.length})
                </button>
                {mediaGroups.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    className={`sankara-media-group-chip${selectedMediaGroup === g.id ? ' is-active' : ''}`}
                    onClick={() => setSelectedMediaGroup(g.id)}
                  >
                    {g.label} <span>{g.count}</span>
                  </button>
                ))}
              </div>
            )}

            {pickerTab === 'system' && systemGroups.length > 0 && (
              <div className="sankara-media-group-chips is-modal">
                <button
                  type="button"
                  className={`sankara-media-group-chip${selectedSystemGroup === 'all' ? ' is-active' : ''}`}
                  onClick={() => setSelectedSystemGroup('all')}
                >
                  All Assets ({systemResults.length})
                </button>
                {systemGroups.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    className={`sankara-media-group-chip${selectedSystemGroup === g.id ? ' is-active' : ''}`}
                    onClick={() => setSelectedSystemGroup(g.id)}
                  >
                    {g.label} <span>{g.count}</span>
                  </button>
                ))}
              </div>
            )}

            <div className="sankara-picker-body">
              {loadingList ? (
                <MediaGridSkeleton cards={8} groups={2} showChips={false} />
              ) : actionError ? (
                <ErrorState
                  title="Could not load images"
                  description={actionError}
                  onAction={() => setListReloadTick((t) => t + 1)}
                />
              ) : pickerTab === 'media' ? (
                groupedMediaSections.length === 0 ? (
                  <EmptyState
                    title="No matching images found"
                    description="Try clearing the search or upload a new image from your computer."
                    actionLabel="Upload from System"
                    onAction={() => fileInputRef.current?.click()}
                  />
                ) : (
                  <div className="sankara-media-groups-stack">
                    {groupedMediaSections.map((sec) => {
                      const collapseKey = `pm:${sec.id}`
                      const isCollapsed =
                        Boolean(collapsedGroups[collapseKey]) && selectedMediaGroup === 'all'
                      return (
                        <section key={sec.id} className="sankara-media-group-section">
                          <button
                            type="button"
                            className="sankara-media-group-head"
                            onClick={() => toggleGroupCollapse(collapseKey)}
                          >
                            {isCollapsed ? <ChevronRight size={15} /> : <ChevronDown size={15} />}
                            <strong>{sec.label}</strong>
                            <span className="sankara-media-group-count">{sec.items.length}</span>
                          </button>

                          {!isCollapsed && (
                            <div className="sankara-picker-grid">
                              {sec.items.map((doc) => {
                                const src =
                                  doc.url ||
                                  (doc.filename ? `/api/media/file/${encodeURIComponent(doc.filename)}` : '')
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
                                      <ImageSkeleton src={src} alt={doc.alt || doc.filename || ''} loading="lazy" />
                                    </div>
                                    <div className="sankara-picker-caption">
                                      <strong title={doc.filename}>
                                        {doc.filename || `Media #${doc.id}`}
                                      </strong>
                                      <span>
                                        {doc.width && doc.height ? `${doc.width}×${doc.height}` : 'Image'}
                                      </span>
                                    </div>
                                  </button>
                                )
                              })}
                            </div>
                          )}
                        </section>
                      )
                    })}
                  </div>
                )
              ) : groupedSystemSections.length === 0 ? (
                <EmptyState
                  title="No system images found"
                  description="Try adjusting your search or filter."
                />
              ) : (
                <div className="sankara-media-groups-stack">
                  {groupedSystemSections.map((sec) => {
                    const collapseKey = `ps:${sec.id}`
                    const isCollapsed =
                      Boolean(collapsedGroups[collapseKey]) && selectedSystemGroup === 'all'
                    return (
                      <section key={sec.id} className="sankara-media-group-section">
                        <button
                          type="button"
                          className="sankara-media-group-head"
                          onClick={() => toggleGroupCollapse(collapseKey)}
                        >
                          {isCollapsed ? <ChevronRight size={15} /> : <ChevronDown size={15} />}
                          <strong>{sec.label}</strong>
                          <span className="sankara-media-group-count">{sec.items.length}</span>
                        </button>

                        {!isCollapsed && (
                          <div className="sankara-picker-grid">
                            {sec.items.map((item) => {
                              const dark = isTransparentIcon(item.filename)
                              const isItemImporting = importingUrl === item.relativeUrl
                              return (
                                <button
                                  key={item.relativeUrl}
                                  type="button"
                                  className="sankara-picker-card"
                                  disabled={isBusy}
                                  onClick={() => void handleSelectSystemAsset(item)}
                                >
                                  <LoadingOverlay active={isItemImporting} label="Importing...">
                                    <div className={`sankara-picker-thumb${dark ? ' is-dark-backdrop' : ''}`}>
                                      <ImageSkeleton src={item.relativeUrl} alt={item.filename} loading="lazy" />
                                    </div>
                                  </LoadingOverlay>
                                  <div className="sankara-picker-caption">
                                    <strong title={item.relativeUrl}>{item.filename}</strong>
                                    <span>{Math.max(1, Math.round(item.size / 1024))} KB</span>
                                  </div>
                                </button>
                              )
                            })}
                          </div>
                        )}
                      </section>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

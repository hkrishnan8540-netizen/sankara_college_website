'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronDown, ChevronRight, FileText, FolderSearch, Grid3X3, MonitorUp, Search } from 'lucide-react'
import {
  createUploadTaskId,
  dispatchAdminToast,
  isImageFile,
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
  MediaGridSkeleton,
  MultiFileUploadProgress,
} from './loading'

interface MediaGroupMeta {
  id: string
  label: string
  count: number
}

interface MediaDocSummary {
  id: number | string
  filename: string
  url: string
  alt: string
  width?: number | null
  height?: number | null
  filesize?: number | null
  mimeType: string
  group: string
  groupLabel: string
}

interface SystemImageItem {
  filename: string
  relativeUrl: string
  folder: string
  group: string
  groupLabel: string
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
  const [totalDocs, setTotalDocs] = useState(0)
  const [mediaGroups, setMediaGroups] = useState<MediaGroupMeta[]>([])
  const [mediaItems, setMediaItems] = useState<MediaDocSummary[]>([])
  const [selectedMediaGroup, setSelectedMediaGroup] = useState<string>('all')

  const [systemGroups, setSystemGroups] = useState<MediaGroupMeta[]>([])
  const [systemImages, setSystemImages] = useState<SystemImageItem[]>([])
  const [selectedSystemGroup, setSelectedSystemGroup] = useState<string>('all')

  const [searchQuery, setSearchQuery] = useState('')
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({})
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [importingUrl, setImportingUrl] = useState<string | null>(null)
  const [dragActive, setDragActive] = useState(false)

  const [uploadTasks, setUploadTasks] = useState<UploadTask[]>([])
  const uploadHandlesRef = useRef<Map<string, XhrUploadHandle>>(new Map())
  const previewUrlsRef = useRef<Map<string, string>>(new Map())
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [reloadTick, setReloadTick] = useState(0)

  // Cleanup active uploads and blob URLs on unmount
  useEffect(() => {
    const handles = uploadHandlesRef.current
    const previews = previewUrlsRef.current
    return () => {
      handles.forEach((h) => h.abort())
      handles.clear()
      previews.forEach((url) => URL.revokeObjectURL(url))
      previews.clear()
    }
  }, [])

  useEffect(() => {
    if (!expanded) return
    let active = true
    setLoading(true)
    setLoadError('')

    const endpoint = tab === 'media' ? '/portal-api/media-groups' : '/portal-api/system-images'
    fetch(endpoint, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((data) => {
        if (!active) return
        if (tab === 'media') {
          setMediaGroups(Array.isArray(data?.groups) ? data.groups : [])
          setMediaItems(Array.isArray(data?.items) ? data.items : [])
          setTotalDocs(Number(data?.total) || 0)
        } else {
          setSystemGroups(Array.isArray(data?.groups) ? data.groups : [])
          setSystemImages(Array.isArray(data?.images) ? data.images : [])
        }
      })
      .catch(() => {
        if (active) {
          setLoadError(
            tab === 'media'
              ? 'Could not load Media Library assets. Please retry.'
              : 'Could not load System Assets folder. Please retry.',
          )
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [expanded, tab, reloadTick])

  const groupedMediaSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const filtered = mediaItems.filter((doc) => {
      if (selectedMediaGroup !== 'all' && doc.group !== selectedMediaGroup) return false
      if (!q) return true
      return (
        doc.filename.toLowerCase().includes(q) ||
        doc.alt.toLowerCase().includes(q) ||
        doc.groupLabel.toLowerCase().includes(q)
      )
    })
    const map = new Map<string, { id: string; label: string; items: MediaDocSummary[] }>()
    for (const g of mediaGroups) {
      map.set(g.id, { id: g.id, label: g.label, items: [] })
    }
    for (const item of filtered) {
      if (!map.has(item.group)) {
        map.set(item.group, { id: item.group, label: item.groupLabel, items: [] })
      }
      map.get(item.group)!.items.push(item)
    }
    return Array.from(map.values()).filter((sec) => sec.items.length > 0)
  }, [mediaGroups, mediaItems, selectedMediaGroup, searchQuery])

  const groupedSystemSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const filtered = systemImages.filter((item) => {
      if (selectedSystemGroup !== 'all' && item.group !== selectedSystemGroup) return false
      if (!q) return true
      return (
        item.filename.toLowerCase().includes(q) ||
        item.groupLabel.toLowerCase().includes(q)
      )
    })
    const map = new Map<string, { id: string; label: string; items: SystemImageItem[] }>()
    for (const g of systemGroups) {
      map.set(g.id, { id: g.id, label: g.label, items: [] })
    }
    for (const item of filtered) {
      if (!map.has(item.group)) {
        map.set(item.group, { id: item.group, label: item.groupLabel, items: [] })
      }
      map.get(item.group)!.items.push(item)
    }
    return Array.from(map.values()).filter((sec) => sec.items.length > 0)
  }, [systemGroups, systemImages, selectedSystemGroup, searchQuery])

  const toggleGroupCollapse = (key: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const startSingleUpload = useCallback(
    (taskId: string, file: File) => {
      const handle = startMediaUploadWithProgress({
        file,
        endpoint: '/api/media',
        onProgress: (loaded, total, percent) => {
          setUploadTasks((prev) =>
            prev.map((t) =>
              t.id === taskId ? { ...t, loaded, size: total || t.size, percent, status: 'uploading' } : t,
            ),
          )
        },
        onProcessing: () => {
          setUploadTasks((prev) =>
            prev.map((t) =>
              t.id === taskId ? { ...t, loaded: t.size, percent: 100, status: 'processing' } : t,
            ),
          )
        },
      })
      uploadHandlesRef.current.set(taskId, handle)

      void handle.promise.then((res) => {
        uploadHandlesRef.current.delete(taskId)
        if (res.status === 'cancelled') {
          setUploadTasks((prev) =>
            prev.map((t) => (t.id === taskId ? { ...t, status: 'cancelled' } : t)),
          )
          dispatchAdminToast({ type: 'cancelled', title: 'Upload cancelled', message: file.name })
          return
        }
        if (res.status === 'error') {
          setUploadTasks((prev) =>
            prev.map((t) => (t.id === taskId ? { ...t, status: 'error', error: res.error } : t)),
          )
          dispatchAdminToast({ type: 'error', title: 'Upload failed', message: `${file.name}: ${res.error}` })
          return
        }
        setUploadTasks((prev) =>
          prev.map((t) =>
            t.id === taskId ? { ...t, loaded: t.size, percent: 100, status: 'success', resultDoc: res.doc } : t,
          ),
        )
        dispatchAdminToast({ type: 'success', title: 'Uploaded', message: file.name })
        setReloadTick((t) => t + 1)
        router.refresh()
      })
    },
    [router],
  )

  const enqueueFiles = useCallback(
    (files: File[]) => {
      if (!files.length) return
      const newTasks: UploadTask[] = []
      const validEntries: { id: string; file: File }[] = []

      for (const file of files) {
        const id = createUploadTaskId(file)
        const err = validateUploadFile(file, {
          acceptExtensions: ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.svg', '.pdf', '.mp4', '.webm', '.doc', '.docx', '.xls', '.xlsx'],
          maxBytes: 50 * 1024 * 1024,
        })
        let previewUrl: string | undefined
        if (isImageFile(file)) {
          previewUrl = URL.createObjectURL(file)
          previewUrlsRef.current.set(id, previewUrl)
        }
        if (err) {
          newTasks.push({
            id,
            file,
            name: file.name,
            size: file.size,
            loaded: 0,
            percent: 0,
            status: 'error',
            error: err,
            previewUrl,
          })
          dispatchAdminToast({ type: 'error', title: 'File validation failed', message: err })
        } else {
          newTasks.push({
            id,
            file,
            name: file.name,
            size: file.size,
            loaded: 0,
            percent: 0,
            status: 'uploading',
            previewUrl,
          })
          validEntries.push({ id, file })
        }
      }

      setUploadTasks((prev) => [...newTasks, ...prev])
      // Start all valid uploads independently with real per-file XHR progress
      for (const entry of validEntries) {
        startSingleUpload(entry.id, entry.file)
      }
    },
    [startSingleUpload],
  )

  const handlePcUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    enqueueFiles(files)
  }

  const handleCancelUpload = (id: string) => {
    uploadHandlesRef.current.get(id)?.abort()
  }

  const handleRetryUpload = (id: string) => {
    const target = uploadTasks.find((t) => t.id === id)
    if (!target) return
    setUploadTasks((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, loaded: 0, percent: 0, status: 'uploading', error: undefined } : t,
      ),
    )
    startSingleUpload(id, target.file)
  }

  const handleDismissUpload = (id: string) => {
    uploadHandlesRef.current.get(id)?.abort()
    uploadHandlesRef.current.delete(id)
    const blob = previewUrlsRef.current.get(id)
    if (blob) {
      URL.revokeObjectURL(blob)
      previewUrlsRef.current.delete(id)
    }
    setUploadTasks((prev) => prev.filter((t) => t.id !== id))
  }

  const handleClearDoneUploads = () => {
    setUploadTasks((prev) => {
      for (const t of prev) {
        const blob = previewUrlsRef.current.get(t.id)
        if (blob) {
          URL.revokeObjectURL(blob)
          previewUrlsRef.current.delete(t.id)
        }
      }
      return []
    })
  }

  const handleImportSystemAsset = async (item: SystemImageItem) => {
    if (importingUrl) return
    setImportingUrl(item.relativeUrl)
    try {
      const res = await fetch('/portal-api/system-images', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ relativeUrl: item.relativeUrl }),
      })
      const json = await res.json()
      if (res.ok && json?.doc?.id) {
        dispatchAdminToast({
          type: 'success',
          title: 'Added to Media Library',
          message: json.doc.filename || item.filename,
        })
        setTab('media')
        setReloadTick((t) => t + 1)
        router.refresh()
      } else {
        dispatchAdminToast({
          type: 'error',
          title: 'Import failed',
          message: json?.error || 'Could not import system asset.',
        })
      }
    } catch {
      dispatchAdminToast({ type: 'error', title: 'Import failed', message: 'Network error occurred.' })
    } finally {
      setImportingUrl(null)
    }
  }

  const anyUploading = uploadTasks.some(
    (t) => t.status === 'uploading' || t.status === 'processing',
  )

  return (
    <div
      className={`sankara-media-gallery-panel sk-dropzone${dragActive ? ' is-drag-active' : ''}`}
      onDragOver={(e) => {
        e.preventDefault()
        if (!dragActive) setDragActive(true)
      }}
      onDragLeave={() => setDragActive(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDragActive(false)
        enqueueFiles(Array.from(e.dataTransfer.files || []))
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx"
        multiple
        style={{ display: 'none' }}
        onChange={handlePcUpload}
      />

      <div className="sankara-media-gallery-head">
        <div className="sankara-media-gallery-title">
          <Grid3X3 size={17} strokeWidth={2} />
          <div>
            <strong>Media &amp; System Assets (Grouped)</strong>
            <span>
              {dragActive
                ? 'Drop files here to upload with real-time progress tracking...'
                : 'Drag & drop or click Upload for multi-file uploads with real-time progress, cancel & retry.'}
            </span>
          </div>
        </div>

        <div className="sankara-media-gallery-btns">
          <ButtonLoader
            className="sankara-upload-btn is-primary"
            loading={anyUploading}
            loadingText="Uploading..."
            icon={<MonitorUp size={14} strokeWidth={2} />}
            onClick={() => fileInputRef.current?.click()}
          >
            <span>Upload</span>
          </ButtonLoader>
          <button
            type="button"
            className="sankara-upload-btn"
            onClick={() => setExpanded((v) => !v)}
          >
            <span>{expanded ? 'Hide Grid' : 'Show Preview Grid'}</span>
          </button>
        </div>
      </div>

      {uploadTasks.length > 0 && (
        <div style={{ padding: '0 14px' }}>
          <MultiFileUploadProgress
            tasks={uploadTasks}
            onCancel={handleCancelUpload}
            onRetry={handleRetryUpload}
            onDismiss={handleDismissUpload}
            onClearDone={handleClearDoneUploads}
          />
        </div>
      )}

      {expanded && (
        <div className="sankara-media-gallery-body">
          <div className="sankara-picker-toolbar is-grouped">
            <div className="sankara-picker-tabs">
              <button
                type="button"
                className={`sankara-tab-pill${tab === 'media' ? ' is-active' : ''}`}
                onClick={() => setTab('media')}
              >
                Media Library ({totalDocs})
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

            <div className="sankara-media-search">
              <Search size={14} />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search file or group (e.g. staff, banner, logo)..."
                aria-label="Search images"
              />
            </div>
          </div>

          {tab === 'media' && mediaGroups.length > 0 && (
            <div className="sankara-media-group-chips" role="tablist" aria-label="Filter media by group">
              <button
                type="button"
                className={`sankara-media-group-chip${selectedMediaGroup === 'all' ? ' is-active' : ''}`}
                onClick={() => setSelectedMediaGroup('all')}
              >
                All Groups ({totalDocs})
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

          {tab === 'system' && systemGroups.length > 0 && (
            <div className="sankara-media-group-chips" role="tablist" aria-label="Filter system assets by group">
              <button
                type="button"
                className={`sankara-media-group-chip${selectedSystemGroup === 'all' ? ' is-active' : ''}`}
                onClick={() => setSelectedSystemGroup('all')}
              >
                All Assets ({systemImages.length})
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

          {loading ? (
            <MediaGridSkeleton cards={10} groups={2} showChips={false} />
          ) : loadError ? (
            <ErrorState
              title="Failed to load media previews"
              description={loadError}
              onAction={() => setReloadTick((t) => t + 1)}
            />
          ) : tab === 'media' ? (
            groupedMediaSections.length === 0 ? (
              <EmptyState
                title="No matching media files"
                description="Upload images, PDFs, or documents from your computer, or clear your filter."
                actionLabel="Upload Files"
                onAction={() => fileInputRef.current?.click()}
              />
            ) : (
              <div className="sankara-media-groups-stack">
                {groupedMediaSections.map((sec) => {
                  const collapseKey = `media:${sec.id}`
                  const isCollapsed = Boolean(collapsedGroups[collapseKey]) && selectedMediaGroup === 'all'
                  return (
                    <section key={sec.id} className="sankara-media-group-section">
                      <button
                        type="button"
                        className="sankara-media-group-head"
                        onClick={() => toggleGroupCollapse(collapseKey)}
                      >
                        {isCollapsed ? <ChevronRight size={16} /> : <ChevronDown size={16} />}
                        <strong>{sec.label}</strong>
                        <span className="sankara-media-group-count">{sec.items.length}</span>
                      </button>

                      {!isCollapsed && (
                        <div className="sankara-media-visual-grid">
                          {sec.items.map((doc) => {
                            const isImage = doc.mimeType.startsWith('image/')
                            const dark = isTransparentIcon(doc.filename)
                            return (
                              <div key={doc.id} className="sankara-media-visual-card">
                                <div className={`sankara-picker-thumb${dark ? ' is-dark-backdrop' : ''}`}>
                                  {isImage && doc.url ? (
                                    <ImageSkeleton src={doc.url} alt={doc.alt || doc.filename} loading="lazy" />
                                  ) : (
                                    <div className="sankara-media-file-preview">
                                      <FileText size={34} strokeWidth={1.6} />
                                      <span>{doc.mimeType === 'application/pdf' ? 'PDF' : 'FILE'}</span>
                                    </div>
                                  )}
                                </div>
                                <div className="sankara-picker-caption">
                                  <strong title={doc.filename}>{doc.filename}</strong>
                                  <span>
                                    {doc.width && doc.height
                                      ? `${doc.width}×${doc.height} px`
                                      : doc.mimeType || 'File'}
                                  </span>
                                </div>
                                <div className="sankara-media-card-actions">
                                  <a
                                    href={`/admin/collections/media/${doc.id}`}
                                    className="sankara-upload-btn is-compact"
                                  >
                                    Edit
                                  </a>
                                </div>
                              </div>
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
              title="No matching system assets"
              description="Try adjusting your search or filter group."
            />
          ) : (
            <div className="sankara-media-groups-stack">
              {groupedSystemSections.map((sec) => {
                const collapseKey = `sys:${sec.id}`
                const isCollapsed = Boolean(collapsedGroups[collapseKey]) && selectedSystemGroup === 'all'
                return (
                  <section key={sec.id} className="sankara-media-group-section">
                    <button
                      type="button"
                      className="sankara-media-group-head"
                      onClick={() => toggleGroupCollapse(collapseKey)}
                    >
                      {isCollapsed ? <ChevronRight size={16} /> : <ChevronDown size={16} />}
                      <strong>{sec.label}</strong>
                      <span className="sankara-media-group-count">{sec.items.length}</span>
                    </button>

                    {!isCollapsed && (
                      <div className="sankara-media-visual-grid">
                        {sec.items.map((item) => {
                          const dark = isTransparentIcon(item.filename)
                          const isImporting = importingUrl === item.relativeUrl
                          return (
                            <div key={item.relativeUrl} className="sankara-media-visual-card">
                              <div className={`sankara-picker-thumb${dark ? ' is-dark-backdrop' : ''}`}>
                                <ImageSkeleton src={item.relativeUrl} alt={item.filename} loading="lazy" />
                              </div>
                              <div className="sankara-picker-caption">
                                <strong title={item.relativeUrl}>{item.filename}</strong>
                                <span>{Math.max(1, Math.round(item.size / 1024))} KB</span>
                              </div>
                              <div className="sankara-media-card-actions">
                                <ButtonLoader
                                  className="sankara-upload-btn is-compact is-primary"
                                  loading={isImporting}
                                  loadingText="Adding..."
                                  disabled={Boolean(importingUrl)}
                                  onClick={() => void handleImportSystemAsset(item)}
                                >
                                  Add to Media
                                </ButtonLoader>
                              </div>
                            </div>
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
      )}
    </div>
  )
}

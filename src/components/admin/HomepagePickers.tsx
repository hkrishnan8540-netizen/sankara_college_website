'use client'

import React, { useEffect, useState } from 'react'
import { useField, useForm } from '@payloadcms/ui'
import type { RelationshipFieldClientComponent, UIFieldClientComponent } from 'payload'
import { Calendar, Check, FileText, Newspaper, Plus, Search, Sparkles, X } from 'lucide-react'
import { EmptyState, ErrorState, ImageSkeleton, InlineLoader, TableSkeleton } from './loading'

interface MediaThumb {
  id: number | string
  filename?: string
  url?: string
  alt?: string
}

interface NewsDocSummary {
  id: number | string
  title: string
  slug: string
  category?: 'news' | 'event' | 'conference'
  dateLabel?: string
  summary?: string
  featuredImage?: number | MediaThumb | null
  richContent?: unknown
  contentHtml?: string
}

interface CircularDocSummary {
  id: number | string
  title: string
  slug: string
  kind?: 'circular' | 'announcement'
  dateLabel?: string
  excerpt?: string
  image?: number | MediaThumb | null
  attachmentFile?: number | MediaThumb | null
  attachmentUrl?: string
  externalUrl?: string
  richContent?: unknown
  contentHtml?: string
}

type PickerDoc = NewsDocSummary | CircularDocSummary

function extractId(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) return val
  if (typeof val === 'string' && /^\d+$/.test(val.trim())) return Number(val.trim())
  if (val && typeof val === 'object' && 'id' in val) {
    return extractId((val as { id?: unknown }).id)
  }
  return null
}

function resolveMediaThumbUrl(val: number | MediaThumb | null | undefined): string {
  if (!val || typeof val !== 'object') return ''
  if (val.url) return val.url
  if (val.filename) return `/api/media/file/${encodeURIComponent(val.filename)}`
  return ''
}

function normalizeText(v: unknown): string {
  return typeof v === 'string' ? v.trim().toLowerCase().replace(/\s+/g, ' ') : ''
}

function normalizeUrlPath(v: unknown): string {
  if (typeof v !== 'string') return ''
  const trimmed = v.trim()
  try {
    return decodeURIComponent(trimmed).replace(/\/+$/, '').toLowerCase()
  } catch {
    return trimmed.replace(/\/+$/, '').toLowerCase()
  }
}

function getNewsFrontendHref(doc: NewsDocSummary): string {
  const slug = doc.slug ? encodeURIComponent(doc.slug) : ''
  if (doc.category === 'event') return slug ? `/sankara-events/${slug}` : '/media/events'
  if (doc.category === 'conference') {
    return slug ? `/conference-seminar/${slug}` : '/media/conference-seminars'
  }
  return slug ? `/sankara-news/${slug}` : '/media/news'
}

function getCircularFrontendHref(doc: CircularDocSummary): string {
  const mediaPdf = resolveMediaThumbUrl(doc.attachmentFile)
  if (mediaPdf) return mediaPdf
  if (doc.attachmentUrl) return doc.attachmentUrl
  if (doc.externalUrl) return doc.externalUrl
  return doc.slug ? `/circular/${encodeURIComponent(doc.slug)}` : '/media/circular'
}

function formatCategoryBadge(mode: 'news' | 'circulars', doc: PickerDoc): string {
  if (mode === 'news') {
    const cat = (doc as NewsDocSummary).category
    if (cat === 'event') return 'Event'
    if (cat === 'conference') return 'Conference'
    return 'News'
  }
  return (doc as CircularDocSummary).kind === 'announcement' ? 'Announcement' : 'Circular'
}

function makeFieldState(value: unknown) {
  return {
    initialValue: value,
    value,
    valid: true,
  }
}

function findMatchingRowIndex(
  doc: PickerDoc,
  rows: Record<string, unknown>[],
  mode: 'news' | 'circulars',
  linkFieldName: string,
): number {
  const docId = extractId(doc.id)
  const docHref = normalizeUrlPath(
    mode === 'news'
      ? getNewsFrontendHref(doc as NewsDocSummary)
      : getCircularFrontendHref(doc as CircularDocSummary),
  )
  const docTitle = normalizeText(doc.title)

  return rows.findIndex((row) => {
    if (!row || typeof row !== 'object') return false
    if (row.showOnHome === false) return false
    const rowLinkId = extractId(row[linkFieldName])
    if (docId && rowLinkId && rowLinkId === docId) return true
    const rowHref = normalizeUrlPath(row.linkHref)
    if (docHref && rowHref && rowHref === docHref) return true
    const rowTitle = normalizeText(row.title)
    if (docTitle && rowTitle && rowTitle === docTitle) return true
    return false
  })
}

interface ModalProps {
  open: boolean
  onClose: () => void
  mode: 'news' | 'circulars'
  initialFilter: string
  heading: string
  subtitle: string
  actionLabel: string
  multiSelect?: boolean
  existingRows?: Record<string, unknown>[]
  linkFieldName?: string
  insertAtTop?: boolean
  onToggleInsertPosition?: (atTop: boolean) => void
  onSelect?: (doc: PickerDoc) => void
  onApplyMulti?: (addedDocs: PickerDoc[], removedRowIndices: number[]) => void
}

function CollectionPickerModal({
  open,
  onClose,
  mode,
  initialFilter,
  heading,
  subtitle,
  actionLabel,
  multiSelect = false,
  existingRows = [],
  linkFieldName = 'linkedNews',
  insertAtTop = true,
  onToggleInsertPosition,
  onSelect,
  onApplyMulti,
}: ModalProps) {
  const [filter, setFilter] = useState(initialFilter)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [docs, setDocs] = useState<PickerDoc[]>([])
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [retryTick, setRetryTick] = useState(0)
  const [addedDocs, setAddedDocs] = useState<Record<string, PickerDoc>>({})
  const [removedIndices, setRemovedIndices] = useState<number[]>([])

  useEffect(() => {
    if (open) {
      setFilter(initialFilter)
      setSearch('')
      setDebouncedSearch('')
      setPage(1)
      setAddedDocs({})
      setRemovedIndices([])
    }
  }, [open, initialFilter])

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedSearch(search.trim())
      setPage(1)
    }, 220)
    return () => window.clearTimeout(t)
  }, [search])

  useEffect(() => {
    if (!open) return
    let active = true
    setLoading(true)
    setErrorMsg('')

    const params = new URLSearchParams({
      limit: '20',
      page: String(page),
      sort: '-updatedAt',
      depth: '1',
    })

    if (mode === 'news' && filter !== 'all') {
      params.set('where[category][equals]', filter)
    } else if (mode === 'circulars' && filter !== 'all') {
      params.set('where[kind][equals]', filter)
    }

    if (debouncedSearch) {
      params.set('where[title][contains]', debouncedSearch)
    }

    const endpoint = mode === 'news' ? '/api/news' : '/api/circulars'
    fetch(`${endpoint}?${params.toString()}`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('Failed to load'))))
      .then((data) => {
        if (!active) return
        setDocs(Array.isArray(data?.docs) ? data.docs : [])
        setTotalPages(Number(data?.totalPages) || 1)
      })
      .catch(() => {
        if (active) setErrorMsg('Could not load items from CMS. Please try again.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [open, mode, filter, debouncedSearch, page, retryTick])

  if (!open) return null

  const tabs =
    mode === 'news'
      ? [
          { key: 'news', label: 'News' },
          { key: 'event', label: 'Events' },
          { key: 'conference', label: 'Conferences' },
          { key: 'all', label: 'All' },
        ]
      : [
          { key: 'circular', label: 'Circulars' },
          { key: 'announcement', label: 'Announcements' },
          { key: 'all', label: 'All' },
        ]

  const addedList = Object.values(addedDocs)
  const changeCount = addedList.length + removedIndices.length

  const toggleDocTick = (doc: PickerDoc) => {
    const matchedIdx = findMatchingRowIndex(doc, existingRows, mode, linkFieldName)
    const key = String(doc.id)

    if (matchedIdx !== -1) {
      setRemovedIndices((prev) =>
        prev.includes(matchedIdx) ? prev.filter((i) => i !== matchedIdx) : [...prev, matchedIdx],
      )
      return
    }

    setAddedDocs((prev) => {
      const next = { ...prev }
      if (next[key]) {
        delete next[key]
      } else {
        next[key] = doc
      }
      return next
    })
  }

  return (
    <div
      className="sankara-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={heading}
      onClick={onClose}
    >
      <div className="sankara-picker-modal sankara-content-modal" onClick={(e) => e.stopPropagation()}>
        <div className="sankara-modal-head">
          <div className="sankara-picker-title">
            {mode === 'news' ? <Newspaper size={18} strokeWidth={2} /> : <FileText size={18} strokeWidth={2} />}
            <div>
              <strong>{heading}</strong>
              <span>{subtitle}</span>
            </div>
          </div>
          <button
            type="button"
            className="sankara-modal-close"
            aria-label="Close picker"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        <div className="sankara-picker-toolbar">
          <div className="sankara-content-toolbar-top">
            <div className="sankara-picker-tabs">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  className={`sankara-tab-pill${filter === tab.key ? ' is-active' : ''}`}
                  onClick={() => {
                    setFilter(tab.key)
                    setPage(1)
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {multiSelect && onToggleInsertPosition && (
              <div className="sankara-pos-toggle" role="group" aria-label="Insert position">
                <span>Add at:</span>
                <button
                  type="button"
                  className={`sankara-pos-btn${insertAtTop ? ' is-active' : ''}`}
                  onClick={() => onToggleInsertPosition(true)}
                >
                  Top (#01)
                </button>
                <button
                  type="button"
                  className={`sankara-pos-btn${!insertAtTop ? ' is-active' : ''}`}
                  onClick={() => onToggleInsertPosition(false)}
                >
                  End
                </button>
              </div>
            )}
          </div>

          <div className="sankara-content-search-wrap">
            <Search size={14} strokeWidth={2} aria-hidden="true" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${mode === 'news' ? 'news or events' : 'circulars or announcements'} by title...`}
            />
          </div>
        </div>

        <div className="sankara-picker-body">
          {loading ? (
            <TableSkeleton
              columns={multiSelect ? 4 : 3}
              rows={5}
              headers={multiSelect ? ['Select', 'Title', 'Type / Date', 'Path'] : ['Title', 'Type / Date', 'Action']}
            />
          ) : errorMsg ? (
            <ErrorState
              title="Could not load entries"
              description={errorMsg}
              onAction={() => setRetryTick((t) => t + 1)}
            />
          ) : docs.length === 0 ? (
            <EmptyState
              title="No matching entries found"
              description="Try changing the filter tab or search query."
            />
          ) : (
            <div className="sankara-content-list">
              {docs.map((doc) => {
                const matchedIdx = multiSelect
                  ? findMatchingRowIndex(doc, existingRows, mode, linkFieldName)
                  : -1
                const isAlreadyOnHome = matchedIdx !== -1
                const isChecked = multiSelect
                  ? isAlreadyOnHome
                    ? !removedIndices.includes(matchedIdx)
                    : Boolean(addedDocs[String(doc.id)])
                  : false
                const badge = formatCategoryBadge(mode, doc)
                const thumbUrl =
                  mode === 'news'
                    ? resolveMediaThumbUrl((doc as NewsDocSummary).featuredImage)
                    : resolveMediaThumbUrl((doc as CircularDocSummary).image)
                const targetHref =
                  mode === 'news'
                    ? getNewsFrontendHref(doc as NewsDocSummary)
                    : getCircularFrontendHref(doc as CircularDocSummary)

                return (
                  <div
                    key={doc.id}
                    className={`sankara-content-row${isChecked ? ' is-checked' : ''}`}
                    onClick={multiSelect ? () => toggleDocTick(doc) : undefined}
                    style={multiSelect ? { cursor: 'pointer' } : undefined}
                  >
                    {multiSelect && (
                      <label
                        className="sankara-content-check-wrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          className="sankara-content-check"
                          checked={isChecked}
                          aria-label={`Select ${doc.title}`}
                          onChange={() => toggleDocTick(doc)}
                        />
                      </label>
                    )}

                    {thumbUrl && (
                      <div className="sankara-content-thumb">
                        <ImageSkeleton src={thumbUrl} alt="" loading="lazy" />
                      </div>
                    )}

                    <div className="sankara-content-info">
                      <div className="sankara-content-badges">
                        <span className={`sankara-content-badge is-${badge.toLowerCase()}`}>
                          {badge}
                        </span>
                        {doc.dateLabel && (
                          <span className="sankara-content-date">{doc.dateLabel}</span>
                        )}
                        {isAlreadyOnHome && !removedIndices.includes(matchedIdx) && (
                          <span className="sankara-content-added">
                            <Check size={11} strokeWidth={2.5} aria-hidden="true" />
                            On Home Page
                          </span>
                        )}
                      </div>
                      <strong title={doc.title}>{doc.title}</strong>
                      <span className="sankara-content-url">{targetHref}</span>
                    </div>

                    {!multiSelect && onSelect && (
                      <button
                        type="button"
                        className="sankara-upload-btn is-primary"
                        onClick={() => onSelect(doc)}
                      >
                        <Plus size={13} strokeWidth={2.2} />
                        <span>{actionLabel}</span>
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {(totalPages > 1 || multiSelect) && (
          <div className="sankara-picker-footer">
            <div className="sankara-picker-footer-nav">
              {totalPages > 1 && (
                <>
                  <button
                    type="button"
                    className="sankara-upload-btn"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    ← Prev
                  </button>
                  <span>
                    Page {page} / {totalPages}
                  </span>
                  <button
                    type="button"
                    className="sankara-upload-btn"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next →
                  </button>
                </>
              )}
            </div>

            {multiSelect && onApplyMulti && (
              <div className="sankara-picker-footer-actions">
                <span className="sankara-picker-sel-summary">
                  {addedList.length > 0 && `+${addedList.length} selected`}
                  {addedList.length > 0 && removedIndices.length > 0 && ' · '}
                  {removedIndices.length > 0 && `${removedIndices.length} unchecked`}
                  {changeCount === 0 && 'Tick items to include on Home Page'}
                </span>
                <button type="button" className="sankara-upload-btn" onClick={onClose}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="sankara-upload-btn is-primary"
                  disabled={changeCount === 0}
                  onClick={() => onApplyMulti(addedList, removedIndices)}
                >
                  <Check size={14} strokeWidth={2.4} />
                  <span>Apply Selected{changeCount > 0 ? ` (${changeCount})` : ''}</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

interface QuickAddConfig {
  mode: 'news' | 'circulars'
  arrayPath: string
  linkFieldName: string
  schemaPathProp?: string
  titleText: string
  descriptionText: string
  modalHeading: string
  modalSubtitle: string
  actionLabel: string
  buttons: { label: string; filter: string; primary?: boolean; icon: React.ReactNode }[]
  buildSubFieldState: (doc: PickerDoc) => Record<string, ReturnType<typeof makeFieldState>>
}

function QuickAddArrayBar({
  mode,
  arrayPath,
  linkFieldName,
  schemaPathProp,
  titleText,
  descriptionText,
  modalHeading,
  modalSubtitle,
  actionLabel,
  buttons,
  buildSubFieldState,
}: QuickAddConfig) {
  const { addFieldRow, removeFieldRow, getDataByPath, setModified } = useForm()
  const [modalOpen, setModalOpen] = useState(false)
  const [initialFilter, setInitialFilter] = useState(buttons[0]?.filter || 'all')
  const [insertAtTop, setInsertAtTop] = useState(true)
  const [snapshotRows, setSnapshotRows] = useState<Record<string, unknown>[]>([])
  const [statusMsg, setStatusMsg] = useState('')

  const openModalWithFilter = (filter: string) => {
    const rawRows = getDataByPath<Record<string, unknown>[]>(arrayPath)
    setSnapshotRows(Array.isArray(rawRows) ? rawRows : [])
    setInitialFilter(filter)
    setModalOpen(true)
  }

  const resolvedSchemaPath = schemaPathProp
    ? schemaPathProp.replace(/[^.]+$/, arrayPath)
    : arrayPath

  const handleApplyMulti = (addedDocs: PickerDoc[], removedRowIndices: number[]) => {
    // 1. Remove unchecked existing rows descending so indices don't shift
    const sortedRemovals = [...removedRowIndices].sort((a, b) => b - a)
    for (const idx of sortedRemovals) {
      removeFieldRow({ path: arrayPath, rowIndex: idx })
    }

    // 2. Add newly ticked items
    const existingAfterRemoval = getDataByPath<unknown[]>(arrayPath)
    let lenAfterRemoval = Array.isArray(existingAfterRemoval) ? existingAfterRemoval.length : 0

    const docsToInsert = insertAtTop ? [...addedDocs].reverse() : addedDocs
    for (const doc of docsToInsert) {
      const rowIndex = insertAtTop ? 0 : lenAfterRemoval
      addFieldRow({
        path: arrayPath,
        schemaPath: resolvedSchemaPath,
        rowIndex,
        subFieldState: buildSubFieldState(doc),
      })
      lenAfterRemoval += 1
    }

    setModified(true)
    setModalOpen(false)
    const parts: string[] = []
    if (addedDocs.length > 0) parts.push(`added ${addedDocs.length} ticked`)
    if (sortedRemovals.length > 0) parts.push(`removed ${sortedRemovals.length} unticked`)
    setStatusMsg(`Updated Home Page selection (${parts.join(', ')}). Click Save above to publish.`)
  }

  return (
    <div className="sankara-quick-add-bar">
      <div className="sankara-quick-add-info">
        <strong>{titleText}</strong>
        <span>{descriptionText}</span>
      </div>

      <div className="sankara-quick-add-btns">
        {buttons.map((btn) => (
          <button
            key={btn.label}
            type="button"
            className={`sankara-upload-btn${btn.primary ? ' is-primary' : ''}`}
            onClick={() => openModalWithFilter(btn.filter)}
          >
            {btn.icon}
            <span>{btn.label}</span>
          </button>
        ))}
      </div>

      {statusMsg && <div className="sankara-quick-add-status">{statusMsg}</div>}

      <CollectionPickerModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        mode={mode}
        initialFilter={initialFilter}
        heading={modalHeading}
        subtitle={modalSubtitle}
        actionLabel={actionLabel}
        multiSelect
        existingRows={snapshotRows}
        linkFieldName={linkFieldName}
        insertAtTop={insertAtTop}
        onToggleInsertPosition={setInsertAtTop}
        onApplyMulti={handleApplyMulti}
      />
    </div>
  )
}

interface LinkedPickerConfig {
  path: string
  mode: 'news' | 'circulars'
  initialFilter: string
  labelText: string
  emptyText: string
  pickButtonText: string
  changeButtonText: string
  modalHeading: string
  modalSubtitle: string
  modalActionLabel: string
  primaryButton?: boolean
  buttonIcon: React.ReactNode
  onApply: (
    doc: PickerDoc,
    updateSibling: (fieldName: string, val: unknown) => void,
  ) => void
}

function LinkedEntityPickerBase({
  path,
  mode,
  initialFilter,
  labelText,
  emptyText,
  pickButtonText,
  changeButtonText,
  modalHeading,
  modalSubtitle,
  modalActionLabel,
  primaryButton,
  buttonIcon,
  onApply,
}: LinkedPickerConfig) {
  const { value, setValue } = useField<unknown>({ path })
  const { dispatchFields, setModified } = useForm()
  const [modalOpen, setModalOpen] = useState(false)
  const [linkedTitle, setLinkedTitle] = useState('')
  const [linkedBadge, setLinkedBadge] = useState('')
  const [loadingLinked, setLoadingLinked] = useState(false)

  const linkedId = extractId(value)
  const endpoint = mode === 'news' ? '/api/news' : '/api/circulars'
  const lastDot = path.lastIndexOf('.')
  const parentPrefix = lastDot >= 0 ? path.slice(0, lastDot + 1) : ''

  useEffect(() => {
    if (!linkedId) {
      setLinkedTitle('')
      setLinkedBadge('')
      setLoadingLinked(false)
      return
    }
    let active = true
    setLoadingLinked(true)
    fetch(`${endpoint}/${linkedId}?depth=0`, { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((doc: PickerDoc | null) => {
        if (active && doc?.id) {
          setLinkedTitle(doc.title || `Item #${doc.id}`)
          setLinkedBadge(formatCategoryBadge(mode, doc))
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingLinked(false)
      })
    return () => {
      active = false
    }
  }, [linkedId, endpoint, mode])

  const updateSibling = (fieldName: string, nextVal: unknown) => {
    dispatchFields({
      type: 'UPDATE',
      path: `${parentPrefix}${fieldName}`,
      value: nextVal,
      valid: true,
    })
  }

  const handleSelect = (doc: PickerDoc) => {
    setValue(doc.id)
    setLinkedTitle(doc.title)
    setLinkedBadge(formatCategoryBadge(mode, doc))
    onApply(doc, updateSibling)
    setModified(true)
    setModalOpen(false)
  }

  return (
    <div className="sankara-rel-picker">
      <div className="sankara-rel-picker-bar">
        <span className="sankara-rel-picker-label">{labelText}</span>
        {loadingLinked ? (
          <InlineLoader size="xs" label="Loading linked item..." />
        ) : linkedId && linkedTitle ? (
          <span className="sankara-rel-selected">
            {linkedBadge && <em>{linkedBadge}</em>}
            <span>{linkedTitle}</span>
          </span>
        ) : (
          <span className="sankara-rel-none">{emptyText}</span>
        )}
        <div className="sankara-rel-actions">
          <button
            type="button"
            className={`sankara-upload-btn is-compact${primaryButton ? ' is-primary' : ''}`}
            onClick={() => setModalOpen(true)}
          >
            {buttonIcon}
            <span>{linkedId ? changeButtonText : pickButtonText}</span>
          </button>
          {linkedId && (
            <button
              type="button"
              className="sankara-upload-btn is-compact"
              onClick={() => {
                setValue(null)
                setLinkedTitle('')
                setLinkedBadge('')
                setModified(true)
              }}
            >
              Unlink
            </button>
          )}
        </div>
      </div>

      <CollectionPickerModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        mode={mode}
        initialFilter={initialFilter}
        heading={modalHeading}
        subtitle={modalSubtitle}
        actionLabel={modalActionLabel}
        onSelect={handleSelect}
      />
    </div>
  )
}

/**
 * Quick-Add & Tick-Box Selector for Tab 4 (Latest News & Events).
 */
export const QuickAddHomeNewsBar: UIFieldClientComponent = (props) => (
  <QuickAddArrayBar
    mode="news"
    arrayPath="homeNewsItems"
    linkFieldName="linkedNews"
    schemaPathProp={props.schemaPath}
    titleText="Select Existing News or Events (Tick Box Picker)"
    descriptionText="Tick whichever News or Events should appear on the Home Page carousel, or toggle Show on Home inside each card."
    modalHeading="Tick News & Events to Show on Home Page"
    modalSubtitle="Check/uncheck items across News, Events, and Conferences, then click Apply Selected."
    actionLabel="Select"
    buttons={[
      {
        label: 'Select Existing News',
        filter: 'news',
        primary: true,
        icon: <Newspaper size={14} strokeWidth={2} />,
      },
      {
        label: 'Select Existing Events',
        filter: 'event',
        icon: <Calendar size={14} strokeWidth={2} />,
      },
    ]}
    buildSubFieldState={(picked) => {
      const doc = picked as NewsDocSummary
      return {
        linkedNews: makeFieldState(doc.id),
        title: makeFieldState(doc.title || ''),
        badgeNumber: makeFieldState(''),
        dateLabel: makeFieldState(doc.dateLabel || ''),
        showOnHome: makeFieldState(true),
        linkHref: makeFieldState(getNewsFrontendHref(doc)),
        summary: makeFieldState(doc.summary || ''),
      }
    }}
  />
)

/**
 * Inline row picker inside each homeNewsItems entry.
 */
export const RowNewsPickerField: RelationshipFieldClientComponent = (props) => (
  <LinkedEntityPickerBase
    path={props.path}
    mode="news"
    initialFilter="news"
    labelText="Linked News / Event Page:"
    emptyText="Custom entry (not linked to a page)"
    pickButtonText="Choose Existing News / Event"
    changeButtonText="Change News / Event"
    modalHeading="Select Existing News / Event"
    modalSubtitle="Choosing an entry automatically fills Headline, Date, Summary, and Target URL."
    modalActionLabel="Use This Item"
    buttonIcon={<Newspaper size={12} strokeWidth={2} />}
    onApply={(picked, updateSibling) => {
      const doc = picked as NewsDocSummary
      updateSibling('title', doc.title || '')
      updateSibling('dateLabel', doc.dateLabel || '')
      updateSibling('linkHref', getNewsFrontendHref(doc))
      updateSibling('showOnHome', true)
      if (doc.summary) updateSibling('summary', doc.summary)
    }}
  />
)

/**
 * Featured Event Highlight picker inside Tab 3 (Welcome & Highlight Split).
 */
export const HighlightNewsPickerField: RelationshipFieldClientComponent = (props) => (
  <LinkedEntityPickerBase
    path={props.path}
    mode="news"
    initialFilter="event"
    labelText="Highlight Event / News:"
    emptyText="Pick an existing Event or News item to populate Highlight Photo, Caption & Link"
    pickButtonText="Pick Existing Event / News"
    changeButtonText="Change Event / News"
    modalHeading="Select Existing Event / News for Highlight Box"
    modalSubtitle="Updates the Home Page Highlight Feature box caption, target link, and photo."
    modalActionLabel="Use in Highlight Box"
    primaryButton
    buttonIcon={<Sparkles size={12} strokeWidth={2} />}
    onApply={(picked, updateSibling) => {
      const doc = picked as NewsDocSummary
      updateSibling('highlightText', doc.title || '')
      updateSibling('highlightCtaHref', getNewsFrontendHref(doc))
      const imgId = extractId(doc.featuredImage)
      if (imgId) updateSibling('highlightImage', imgId)
    }}
  />
)

/**
 * Quick-Add & Tick-Box Selector for Circulars (Tab 6).
 */
export const QuickAddCircularBar: UIFieldClientComponent = (props) => (
  <>
    <QuickAddArrayBar
      mode="circulars"
      arrayPath="homeCirculars"
      linkFieldName="linkedCircular"
      schemaPathProp={props.schemaPath}
      titleText="Select Existing Circulars (Tick Box Picker)"
      descriptionText="Tick circulars to show in the Home Page Circular box, or toggle Show on Home inside each item."
      modalHeading="Tick Circulars to Show on Home Page"
      modalSubtitle="Check/uncheck Circulars & Notices, then click Apply Selected."
      actionLabel="Select"
      buttons={[
        {
          label: 'Select Existing Circulars',
          filter: 'circular',
          primary: true,
          icon: <FileText size={14} strokeWidth={2} />,
        },
      ]}
      buildSubFieldState={(picked) => {
        const doc = picked as CircularDocSummary
        const imgId = extractId(doc.image)
        const pdfId = extractId(doc.attachmentFile)
        return {
          linkedCircular: makeFieldState(doc.id),
          title: makeFieldState(doc.title || ''),
          linkHref: makeFieldState(getCircularFrontendHref(doc)),
          showOnHome: makeFieldState(true),
          excerpt: makeFieldState(doc.excerpt || ''),
          ...(imgId ? { image: makeFieldState(imgId) } : {}),
          ...(pdfId ? { pdfFile: makeFieldState(pdfId) } : {}),
        }
      }}
    />
    <QuickAddArrayBar
      mode="news"
      arrayPath="homeCirculars"
      linkFieldName="linkedNews"
      schemaPathProp={props.schemaPath}
      titleText="Add Existing News or Events to Circulars"
      descriptionText="Choose previously created News or Events; their title, link, summary, and photo are copied into the Circular cards."
      modalHeading="Add Existing News or Events to Circulars"
      modalSubtitle="Select News or Events to add as cards in the Home Page Circular section."
      actionLabel="Select"
      buttons={[
        { label: 'Add Existing News', filter: 'news', primary: true, icon: <Newspaper size={14} strokeWidth={2} /> },
        { label: 'Add Existing Events', filter: 'event', icon: <Calendar size={14} strokeWidth={2} /> },
      ]}
      buildSubFieldState={(picked) => {
        const doc = picked as NewsDocSummary
        const imageId = extractId(doc.featuredImage)
        return {
          title: makeFieldState(doc.title || ''),
          linkHref: makeFieldState(getNewsFrontendHref(doc)),
          showOnHome: makeFieldState(true),
          excerpt: makeFieldState(doc.summary || ''),
          ...(imageId ? { image: makeFieldState(imageId) } : {}),
        }
      }}
    />
  </>
)

/** Fill a new Circular / Announcement form from an existing News, Event, or Circular document. */
export const CreateCircularFromExistingField: UIFieldClientComponent = () => {
  const { dispatchFields, setModified } = useForm()
  const [modalOpen, setModalOpen] = useState(false)
  const [pickerMode, setPickerMode] = useState<'news' | 'circulars'>('news')
  const [initialFilter, setInitialFilter] = useState('news')
  const [status, setStatus] = useState('')

  const updateField = (path: string, value: unknown) => {
    dispatchFields({ type: 'UPDATE', path, value, valid: true })
  }

  const openPicker = (mode: 'news' | 'circulars', filter: string) => {
    setPickerMode(mode)
    setInitialFilter(filter)
    setStatus('')
    setModalOpen(true)
  }

  const fillFromExisting = (picked: PickerDoc) => {
    const title = picked.title || ''
    const baseSlug = (picked.slug || title)
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
    const isCircular = 'kind' in picked
    const suffix = isCircular ? `-copy-${Date.now().toString(36)}` : ''

    updateField('title', title)
    updateField('slug', `${baseSlug || 'notice'}${suffix}`)
    updateField('dateLabel', picked.dateLabel || '')
    updateField('showOnHome', true)

    if (isCircular) {
      const doc = picked as CircularDocSummary
      updateField('kind', doc.kind || 'circular')
      updateField('excerpt', doc.excerpt || '')
      updateField('image', extractId(doc.image))
      updateField('attachmentFile', extractId(doc.attachmentFile))
      updateField('attachmentUrl', doc.attachmentUrl || '')
      updateField('externalUrl', doc.externalUrl || '')
      if (doc.richContent) updateField('richContent', doc.richContent)
      updateField('contentHtml', doc.contentHtml || '')
      setStatus(`Copied “${title}” into the form. Review it, then create the new item.`)
    } else {
      const doc = picked as NewsDocSummary
      updateField('kind', 'circular')
      updateField('excerpt', doc.summary || '')
      updateField('image', extractId(doc.featuredImage))
      updateField('attachmentFile', null)
      updateField('attachmentUrl', '')
      updateField('externalUrl', getNewsFrontendHref(doc))
      if (doc.richContent) updateField('richContent', doc.richContent)
      updateField('contentHtml', doc.contentHtml || '')
      setStatus(`Copied ${formatCategoryBadge('news', doc)} “${title}” into the Circular form.`)
    }

    setModified(true)
    setModalOpen(false)
  }

  return (
    <div className="sankara-quick-add-bar">
      <div className="sankara-quick-add-info">
        <strong>Create from Existing</strong>
        <span>Start a new Circular or Announcement using a previously created News, Event, or Circular.</span>
      </div>
      <div className="sankara-quick-add-btns">
        <button type="button" className="sankara-upload-btn is-primary" onClick={() => openPicker('news', 'news')}>
          <Newspaper size={14} strokeWidth={2} />
          <span>Existing News / Event</span>
        </button>
        <button type="button" className="sankara-upload-btn" onClick={() => openPicker('circulars', 'all')}>
          <FileText size={14} strokeWidth={2} />
          <span>Existing Circular / Announcement</span>
        </button>
      </div>
      {status && <div className="sankara-quick-add-status">{status}</div>}
      <CollectionPickerModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        mode={pickerMode}
        initialFilter={initialFilter}
        heading="Create from Existing Item"
        subtitle="Choose an existing item to copy into this new Circular or Announcement form."
        actionLabel="Use This Item"
        onSelect={fillFromExisting}
      />
    </div>
  )
}

/**
 * Inline row picker inside each homeCirculars entry.
 */
export const RowCircularPickerField: RelationshipFieldClientComponent = (props) => (
  <LinkedEntityPickerBase
    path={props.path}
    mode="circulars"
    initialFilter="circular"
    labelText="Linked Circular:"
    emptyText="Custom circular (not linked)"
    pickButtonText="Choose Existing Circular"
    changeButtonText="Change Circular"
    modalHeading="Select Existing Circular"
    modalSubtitle="Automatically fills Circular Title, Excerpt, Link, Photo, and PDF."
    modalActionLabel="Use This Circular"
    buttonIcon={<FileText size={12} strokeWidth={2} />}
    onApply={(picked, updateSibling) => {
      const doc = picked as CircularDocSummary
      updateSibling('title', doc.title || '')
      updateSibling('linkHref', getCircularFrontendHref(doc))
      updateSibling('showOnHome', true)
      if (doc.excerpt) updateSibling('excerpt', doc.excerpt)
      const imgId = extractId(doc.image)
      if (imgId) updateSibling('image', imgId)
      const pdfId = extractId(doc.attachmentFile)
      if (pdfId) updateSibling('pdfFile', pdfId)
    }}
  />
)

/**
 * Quick-Add & Tick-Box Selector for Announcements Ticker (Tab 6).
 */
export const QuickAddAnnouncementBar: UIFieldClientComponent = (props) => (
  <QuickAddArrayBar
    mode="circulars"
    arrayPath="homeAnnouncements"
    linkFieldName="linkedCircular"
    schemaPathProp={props.schemaPath}
    titleText="Select Existing Announcements (Tick Box Picker)"
    descriptionText="Tick announcements to show in the Home Page ticker, or toggle Show on Home inside each item."
    modalHeading="Tick Announcements to Show on Home Page"
    modalSubtitle="Check/uncheck Announcements & Circulars, then click Apply Selected."
    actionLabel="Select"
    buttons={[
      {
        label: 'Select Existing Announcements',
        filter: 'announcement',
        primary: true,
        icon: <Plus size={14} strokeWidth={2} />,
      },
    ]}
    buildSubFieldState={(picked) => {
      const doc = picked as CircularDocSummary
      const pdfId = extractId(doc.attachmentFile)
      return {
        linkedCircular: makeFieldState(doc.id),
        title: makeFieldState(doc.title || ''),
        linkHref: makeFieldState(getCircularFrontendHref(doc)),
        showOnHome: makeFieldState(true),
        ...(pdfId ? { pdfFile: makeFieldState(pdfId) } : {}),
      }
    }}
  />
)

/**
 * Inline row picker inside each homeAnnouncements entry.
 */
export const RowAnnouncementPickerField: RelationshipFieldClientComponent = (props) => (
  <LinkedEntityPickerBase
    path={props.path}
    mode="circulars"
    initialFilter="announcement"
    labelText="Linked Notice:"
    emptyText="Custom announcement (not linked)"
    pickButtonText="Choose Existing Announcement"
    changeButtonText="Change Announcement"
    modalHeading="Select Existing Announcement / Notice"
    modalSubtitle="Automatically fills Announcement Title, Link URL, and PDF (if attached)."
    modalActionLabel="Use This Announcement"
    buttonIcon={<FileText size={12} strokeWidth={2} />}
    onApply={(picked, updateSibling) => {
      const doc = picked as CircularDocSummary
      updateSibling('title', doc.title || '')
      updateSibling('linkHref', getCircularFrontendHref(doc))
      updateSibling('showOnHome', true)
      const pdfId = extractId(doc.attachmentFile)
      if (pdfId) updateSibling('pdfFile', pdfId)
    }}
  />
)

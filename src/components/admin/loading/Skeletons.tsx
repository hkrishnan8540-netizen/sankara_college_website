'use client'

import React, { useState } from 'react'
import { ImageOff } from 'lucide-react'

export interface SkeletonBlockProps {
  width?: string | number
  height?: string | number
  radius?: string | number
  className?: string
  style?: React.CSSProperties
}

export function SkeletonBlock({
  width = '100%',
  height = 14,
  radius = 6,
  className = '',
  style,
}: SkeletonBlockProps) {
  return (
    <span
      className={`sk-shimmer${className ? ` ${className}` : ''}`}
      aria-hidden="true"
      style={{ width, height, borderRadius: radius, ...style }}
    />
  )
}

export interface ImageSkeletonProps {
  src?: string | null
  alt?: string
  className?: string
  imgClassName?: string
  loading?: 'lazy' | 'eager'
  fallbackLabel?: string
  aspectRatio?: string
}

export function ImageSkeleton({
  src,
  alt = '',
  className = '',
  imgClassName = '',
  loading = 'lazy',
  fallbackLabel = 'Image unavailable',
  aspectRatio,
}: ImageSkeletonProps) {
  const [state, setState] = useState<'loading' | 'loaded' | 'error'>(src ? 'loading' : 'error')
  const [lastSrc, setLastSrc] = useState(src)

  if (src !== lastSrc) {
    setLastSrc(src)
    setState(src ? 'loading' : 'error')
  }

  return (
    <div
      className={`sk-image-wrap${state === 'loading' ? ' is-loading' : ''}${state === 'error' ? ' is-error' : ''}${className ? ` ${className}` : ''}`}
      style={aspectRatio ? { aspectRatio } : undefined}
    >
      {state === 'loading' && <span className="sk-shimmer sk-image-shimmer" aria-hidden="true" />}
      {src && state !== 'error' ? (
        <img
          src={src}
          alt={alt}
          loading={loading}
          className={`sk-image-el${state === 'loaded' ? ' is-ready' : ''}${imgClassName ? ` ${imgClassName}` : ''}`}
          onLoad={() => setState('loaded')}
          onError={() => setState('error')}
        />
      ) : (
        <div className="sk-image-fallback" role="img" aria-label={fallbackLabel}>
          <ImageOff size={18} strokeWidth={1.7} aria-hidden="true" />
          <span>{fallbackLabel}</span>
        </div>
      )}
    </div>
  )
}

export function CardSkeleton({
  count = 1,
  className = '',
}: {
  count?: number
  className?: string
}) {
  return (
    <>
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className={`sk-card${className ? ` ${className}` : ''}`} aria-hidden="true">
          <div className="sk-card-head">
            <SkeletonBlock width={38} height={38} radius={10} />
            <div className="sk-card-head-meta">
              <SkeletonBlock width="58%" height={13} />
              <SkeletonBlock width="38%" height={11} />
            </div>
          </div>
          <SkeletonBlock width="86%" height={12} />
          <SkeletonBlock width="68%" height={12} />
          <div className="sk-card-foot">
            <SkeletonBlock width={82} height={22} radius={999} />
            <SkeletonBlock width={94} height={13} />
          </div>
        </div>
      ))}
    </>
  )
}

export function TableSkeleton({
  columns = 5,
  rows = 6,
  headers,
  className = '',
}: {
  columns?: number
  rows?: number
  headers?: string[]
  className?: string
}) {
  const cols = headers && headers.length > 0 ? headers.length : columns
  return (
    <div className={`sk-table-wrap${className ? ` ${className}` : ''}`} role="status" aria-label="Loading table rows">
      <div className="sk-table-toolbar">
        <SkeletonBlock width={240} height={34} radius={8} />
        <div className="sk-table-toolbar-right">
          <SkeletonBlock width={92} height={34} radius={8} />
          <SkeletonBlock width={118} height={34} radius={8} />
        </div>
      </div>
      <div className="sk-table-scroll">
        <table className="sk-table">
          <thead>
            <tr>
              {Array.from({ length: cols }).map((_, cIdx) => (
                <th key={cIdx}>
                  {headers && headers[cIdx] ? (
                    headers[cIdx]
                  ) : (
                    <SkeletonBlock width={cIdx === 0 ? '48%' : '62%'} height={11} />
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: rows }).map((_, rIdx) => (
              <tr key={rIdx}>
                {Array.from({ length: cols }).map((_, cIdx) => (
                  <td key={cIdx}>
                    <SkeletonBlock
                      width={cIdx === 0 ? '78%' : cIdx === cols - 1 ? '44%' : `${52 + ((rIdx * 11 + cIdx * 17) % 34)}%`}
                      height={13}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="sk-table-pagination">
        <SkeletonBlock width={140} height={12} />
        <div className="sk-table-toolbar-right">
          <SkeletonBlock width={32} height={30} radius={6} />
          <SkeletonBlock width={32} height={30} radius={6} />
          <SkeletonBlock width={32} height={30} radius={6} />
        </div>
      </div>
    </div>
  )
}

export function FormSkeleton({
  fields = 6,
  withTabs = true,
  className = '',
}: {
  fields?: number
  withTabs?: boolean
  className?: string
}) {
  return (
    <div className={`sk-form-wrap${className ? ` ${className}` : ''}`} role="status" aria-label="Loading form">
      <div className="sk-form-topbar">
        <div className="sk-form-title-grp">
          <SkeletonBlock width={220} height={22} />
          <SkeletonBlock width={310} height={12} />
        </div>
        <div className="sk-table-toolbar-right">
          <SkeletonBlock width={94} height={34} radius={8} />
          <SkeletonBlock width={116} height={34} radius={8} />
        </div>
      </div>

      {withTabs && (
        <div className="sk-form-tabs">
          <SkeletonBlock width={128} height={34} radius={8} />
          <SkeletonBlock width={116} height={34} radius={8} />
          <SkeletonBlock width={136} height={34} radius={8} />
          <SkeletonBlock width={104} height={34} radius={8} />
        </div>
      )}

      <div className="sk-form-grid">
        {Array.from({ length: fields }).map((_, idx) => {
          const isWide = idx === 2 || idx === 5
          return (
            <div key={idx} className={`sk-form-field${isWide ? ' is-wide' : ''}`}>
              <SkeletonBlock width={isWide ? 180 : 120} height={12} />
              <SkeletonBlock width="100%" height={isWide ? 96 : 38} radius={8} />
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function MediaGridSkeleton({
  cards = 8,
  groups = 2,
  showChips = true,
  className = '',
}: {
  cards?: number
  groups?: number
  showChips?: boolean
  className?: string
}) {
  const perGroup = Math.max(2, Math.ceil(cards / Math.max(1, groups)))
  return (
    <div className={`sk-media-wrap${className ? ` ${className}` : ''}`} role="status" aria-label="Loading media previews">
      {showChips && (
        <div className="sk-media-chips">
          {Array.from({ length: 5 }).map((_, i) => (
            <SkeletonBlock key={i} width={88 + (i % 3) * 24} height={28} radius={999} />
          ))}
        </div>
      )}
      {Array.from({ length: groups }).map((_, gIdx) => (
        <div key={gIdx} className="sk-media-group">
          <div className="sk-media-group-head">
            <SkeletonBlock width={150} height={15} />
            <SkeletonBlock width={32} height={18} radius={999} />
          </div>
          <div className="sk-media-grid">
            {Array.from({ length: perGroup }).map((_, cIdx) => (
              <div key={cIdx} className="sk-media-card">
                <SkeletonBlock width="100%" height={110} radius={6} />
                <SkeletonBlock width="78%" height={11} />
                <SkeletonBlock width="46%" height={10} />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

export function DashboardSkeleton() {
  return (
    <div className="sk-dashboard" role="status" aria-label="Loading dashboard">
      <div className="sk-dash-header">
        <SkeletonBlock width={200} height={26} />
        <div className="sk-table-toolbar-right">
          <SkeletonBlock width={104} height={34} radius={8} />
          <SkeletonBlock width={98} height={34} radius={8} />
          <SkeletonBlock width={118} height={34} radius={8} />
          <SkeletonBlock width={132} height={34} radius={8} />
        </div>
      </div>

      <div className="sk-kpi-grid">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="sk-kpi-card">
            <SkeletonBlock width={44} height={44} radius={10} />
            <div className="sk-card-head-meta">
              <SkeletonBlock width="60%" height={11} />
              <SkeletonBlock width="40%" height={22} />
              <SkeletonBlock width="78%" height={10} />
            </div>
          </div>
        ))}
      </div>

      <SkeletonBlock width="100%" height={42} radius={10} />

      <div className="sk-cards-grid-3">
        <CardSkeleton count={6} />
      </div>
    </div>
  )
}

export function SidebarSkeleton() {
  return (
    <div className="sk-sidebar" role="status" aria-label="Loading navigation">
      <div className="sk-sidebar-brand">
        <SkeletonBlock width={38} height={38} radius={8} />
        <div className="sk-card-head-meta">
          <SkeletonBlock width="72%" height={12} />
          <SkeletonBlock width="48%" height={10} />
        </div>
      </div>
      {Array.from({ length: 8 }).map((_, i) => (
        <div key={i} className="sk-sidebar-item">
          <SkeletonBlock width={16} height={16} radius={4} />
          <SkeletonBlock width={`${56 + (i % 3) * 14}%`} height={12} />
        </div>
      ))}
    </div>
  )
}

export function HeaderSkeleton() {
  return (
    <div className="sk-header" role="status" aria-label="Loading header">
      <SkeletonBlock width={160} height={16} />
      <div className="sk-table-toolbar-right">
        <SkeletonBlock width={94} height={28} radius={999} />
        <SkeletonBlock width={108} height={28} radius={999} />
        <SkeletonBlock width={78} height={28} radius={999} />
      </div>
    </div>
  )
}

export type PageSkeletonVariant =
  | 'dashboard'
  | 'list'
  | 'form'
  | 'media'
  | 'settings'
  | 'editor'

export function PageSkeleton({
  variant = 'dashboard',
  withChrome = false,
}: {
  variant?: PageSkeletonVariant
  withChrome?: boolean
}) {
  const body =
    variant === 'list' ? (
      <TableSkeleton columns={5} rows={8} />
    ) : variant === 'media' ? (
      <MediaGridSkeleton cards={12} groups={2} />
    ) : variant === 'form' || variant === 'settings' || variant === 'editor' ? (
      <FormSkeleton fields={8} withTabs={variant !== 'settings'} />
    ) : (
      <DashboardSkeleton />
    )

  if (!withChrome) {
    return <div className="sk-page-wrap">{body}</div>
  }

  return (
    <div className="sk-chrome-wrap">
      <SidebarSkeleton />
      <div className="sk-chrome-main">
        <HeaderSkeleton />
        <div className="sk-page-wrap">{body}</div>
      </div>
    </div>
  )
}

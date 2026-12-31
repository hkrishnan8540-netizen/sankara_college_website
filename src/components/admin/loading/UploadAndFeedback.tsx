'use client'

import React from 'react'
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  FileText,
  Film,
  Image as ImageIcon,
  Inbox,
  RotateCcw,
  X,
} from 'lucide-react'
import {
  formatBytes,
  isImageFile,
  isVideoFile,
  type UploadTask,
} from '@/lib/adminLoading'
import { ProcessingIndicator, ProgressBar } from './Primitives'

export interface UploadProgressProps {
  task: UploadTask<unknown>
  onCancel?: (id: string) => void
  onRetry?: (id: string) => void
  onDismiss?: (id: string) => void
}

function getFileIcon(file: File) {
  if (isImageFile(file)) return <ImageIcon size={16} strokeWidth={1.9} aria-hidden="true" />
  if (isVideoFile(file)) return <Film size={16} strokeWidth={1.9} aria-hidden="true" />
  return <FileText size={16} strokeWidth={1.9} aria-hidden="true" />
}

export function UploadProgress({
  task,
  onCancel,
  onRetry,
  onDismiss,
}: UploadProgressProps) {
  const isUploading = task.status === 'uploading'
  const isProcessing = task.status === 'processing'
  const isSuccess = task.status === 'success'
  const isError = task.status === 'error'
  const isCancelled = task.status === 'cancelled'
  const isQueued = task.status === 'queued'

  const tone = isSuccess
    ? 'success'
    : isError
      ? 'error'
      : isCancelled
        ? 'cancelled'
        : 'primary'

  const statusText = isQueued
    ? 'Queued...'
    : isUploading
      ? `Uploading ${task.name}`
      : isProcessing
        ? `Processing ${task.name}`
        : isSuccess
          ? `Uploaded ${task.name}`
          : isCancelled
            ? `Cancelled ${task.name}`
            : `Failed: ${task.name}`

  const sizeDetail =
    isUploading || isProcessing
      ? `${task.percent}% – ${formatBytes(task.loaded)} / ${formatBytes(task.size)}`
      : `${formatBytes(task.size)}`

  return (
    <div className={`sk-upload-item is-${task.status}`} role="status" aria-live="polite">
      <div className="sk-upload-item-row">
        <div className="sk-upload-thumb">
          {task.previewUrl && isImageFile(task.file) ? (
            <img src={task.previewUrl} alt="" />
          ) : (
            getFileIcon(task.file)
          )}
        </div>

        <div className="sk-upload-meta">
          <div className="sk-upload-title-row">
            <strong title={task.name}>{statusText}</strong>
            <span className="sk-upload-size">{sizeDetail}</span>
          </div>

          <ProgressBar
            percent={isSuccess ? 100 : isProcessing ? 100 : task.percent}
            indeterminate={isProcessing}
            tone={tone}
            size="sm"
            ariaLabel={`Upload progress for ${task.name}`}
          />

          <div className="sk-upload-sub-row">
            {isQueued && <span className="sk-upload-note">Waiting in upload queue</span>}
            {isUploading && (
              <span className="sk-upload-note">
                Sending file bytes... ({task.percent}%)
              </span>
            )}
            {isProcessing && (
              <ProcessingIndicator label="100% uploaded · Processing & saving on server..." />
            )}
            {isSuccess && (
              <span className="sk-upload-note is-success">
                <CheckCircle2 size={13} strokeWidth={2.2} aria-hidden="true" />
                Upload complete
              </span>
            )}
            {isCancelled && (
              <span className="sk-upload-note is-cancelled">
                <Ban size={13} strokeWidth={2.2} aria-hidden="true" />
                Upload cancelled
              </span>
            )}
            {isError && (
              <span className="sk-upload-note is-error">
                <AlertCircle size={13} strokeWidth={2.2} aria-hidden="true" />
                {task.error || 'Upload failed'}
              </span>
            )}
          </div>
        </div>

        <div className="sk-upload-actions">
          {(isUploading || isQueued) && onCancel && (
            <button
              type="button"
              className="sk-upload-action-btn is-cancel"
              onClick={() => onCancel(task.id)}
              title="Cancel upload"
            >
              <X size={13} />
              <span>Cancel</span>
            </button>
          )}
          {(isError || isCancelled) && onRetry && (
            <button
              type="button"
              className="sk-upload-action-btn is-retry"
              onClick={() => onRetry(task.id)}
              title="Retry upload"
            >
              <RotateCcw size={13} />
              <span>Retry</span>
            </button>
          )}
          {(isSuccess || isError || isCancelled) && onDismiss && (
            <button
              type="button"
              className="sk-upload-icon-close"
              onClick={() => onDismiss(task.id)}
              aria-label={`Dismiss ${task.name}`}
              title="Dismiss"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export interface MultiFileUploadProgressProps {
  tasks: UploadTask<unknown>[]
  onCancel?: (id: string) => void
  onRetry?: (id: string) => void
  onDismiss?: (id: string) => void
  onClearDone?: () => void
}

export function MultiFileUploadProgress({
  tasks,
  onCancel,
  onRetry,
  onDismiss,
  onClearDone,
}: MultiFileUploadProgressProps) {
  if (!tasks.length) return null

  const activeCount = tasks.filter(
    (t) => t.status === 'queued' || t.status === 'uploading' || t.status === 'processing',
  ).length
  const doneCount = tasks.filter((t) => t.status === 'success').length
  const failedCount = tasks.filter((t) => t.status === 'error' || t.status === 'cancelled').length
  const totalBytes = tasks.reduce((sum, t) => sum + t.size, 0)
  const loadedBytes = tasks.reduce(
    (sum, t) => sum + (t.status === 'success' || t.status === 'processing' ? t.size : t.loaded),
    0,
  )
  const overallPct = totalBytes > 0 ? Math.min(100, Math.round((loadedBytes / totalBytes) * 100)) : 0

  return (
    <div className="sk-multi-upload" role="region" aria-label="File uploads progress">
      <div className="sk-multi-upload-head">
        <div>
          <strong>
            {activeCount > 0
              ? `Uploading ${activeCount} of ${tasks.length} file(s)...`
              : `${doneCount} completed${failedCount > 0 ? ` · ${failedCount} failed/cancelled` : ''}`}
          </strong>
          <span>
            {overallPct}% · {formatBytes(loadedBytes)} / {formatBytes(totalBytes)}
          </span>
        </div>
        {activeCount === 0 && onClearDone && (
          <button type="button" className="sk-upload-action-btn" onClick={onClearDone}>
            Clear list
          </button>
        )}
      </div>

      <div className="sk-multi-upload-list">
        {tasks.map((task) => (
          <UploadProgress
            key={task.id}
            task={task}
            onCancel={onCancel}
            onRetry={onRetry}
            onDismiss={onDismiss}
          />
        ))}
      </div>
    </div>
  )
}

export interface FeedbackStateProps {
  title: string
  description?: string
  actionLabel?: string
  onAction?: () => void
  className?: string
}

export function ErrorState({
  title = 'Something went wrong',
  description = 'Could not load this content. Please try again.',
  actionLabel = 'Retry',
  onAction,
  className = '',
}: FeedbackStateProps) {
  return (
    <div className={`sk-feedback-state is-error${className ? ` ${className}` : ''}`} role="alert">
      <AlertCircle size={22} strokeWidth={1.9} aria-hidden="true" />
      <strong>{title}</strong>
      {description && <p>{description}</p>}
      {onAction && (
        <button type="button" className="sk-feedback-btn" onClick={onAction}>
          <RotateCcw size={13} />
          <span>{actionLabel}</span>
        </button>
      )}
    </div>
  )
}

export function EmptyState({
  title = 'No records found',
  description = 'Try adjusting your search or filter, or add a new item.',
  actionLabel,
  onAction,
  className = '',
}: FeedbackStateProps) {
  return (
    <div className={`sk-feedback-state is-empty${className ? ` ${className}` : ''}`}>
      <Inbox size={24} strokeWidth={1.7} aria-hidden="true" />
      <strong>{title}</strong>
      {description && <p>{description}</p>}
      {onAction && actionLabel && (
        <button type="button" className="sk-feedback-btn is-primary" onClick={onAction}>
          <span>{actionLabel}</span>
        </button>
      )}
    </div>
  )
}

export function SuccessState({
  title = 'Done',
  description,
  className = '',
}: Omit<FeedbackStateProps, 'actionLabel' | 'onAction'>) {
  return (
    <div className={`sk-feedback-state is-success${className ? ` ${className}` : ''}`} role="status">
      <CheckCircle2 size={22} strokeWidth={1.9} aria-hidden="true" />
      <strong>{title}</strong>
      {description && <p>{description}</p>}
    </div>
  )
}

export function CancelledState({
  title = 'Operation cancelled',
  description = 'No changes were saved.',
  actionLabel,
  onAction,
  className = '',
}: FeedbackStateProps) {
  return (
    <div className={`sk-feedback-state is-cancelled${className ? ` ${className}` : ''}`} role="status">
      <Ban size={20} strokeWidth={1.9} aria-hidden="true" />
      <strong>{title}</strong>
      {description && <p>{description}</p>}
      {onAction && actionLabel && (
        <button type="button" className="sk-feedback-btn" onClick={onAction}>
          <RotateCcw size={13} />
          <span>{actionLabel}</span>
        </button>
      )}
    </div>
  )
}

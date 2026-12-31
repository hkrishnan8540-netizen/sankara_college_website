'use client'

import React from 'react'

export type SpinnerSize = 'xs' | 'sm' | 'md' | 'lg'

export interface SpinnerProps {
  size?: SpinnerSize
  label?: string
  className?: string
}

export function Spinner({ size = 'sm', label = 'Loading', className = '' }: SpinnerProps) {
  return (
    <span
      className={`sk-spinner is-${size}${className ? ` ${className}` : ''}`}
      role="status"
      aria-label={label}
    />
  )
}

export interface InlineLoaderProps {
  label?: string
  size?: SpinnerSize
  className?: string
}

export function InlineLoader({ label = 'Loading...', size = 'sm', className = '' }: InlineLoaderProps) {
  return (
    <span className={`sk-inline-loader${className ? ` ${className}` : ''}`} role="status" aria-live="polite">
      <Spinner size={size} label={label} />
      <span>{label}</span>
    </span>
  )
}

export interface ButtonLoaderProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean
  loadingText?: string
  icon?: React.ReactNode
  spinnerSize?: SpinnerSize
}

export function ButtonLoader({
  loading = false,
  loadingText,
  icon,
  spinnerSize = 'xs',
  disabled,
  className = '',
  children,
  type = 'button',
  ...rest
}: ButtonLoaderProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`sk-btn-loader${loading ? ' is-loading' : ''}${className ? ` ${className}` : ''}`}
      {...rest}
    >
      {loading ? (
        <>
          <Spinner size={spinnerSize} label={loadingText || 'Processing'} />
          <span>{loadingText || children}</span>
        </>
      ) : (
        <>
          {icon}
          {children}
        </>
      )}
    </button>
  )
}

export interface FullPageLoaderProps {
  label?: string
  sublabel?: string
}

export function FullPageLoader({
  label = 'Loading Sri Sankara CMS...',
  sublabel = 'Preparing admin workspace',
}: FullPageLoaderProps) {
  return (
    <div className="sk-fullpage-loader" role="status" aria-live="polite">
      <div className="sk-fullpage-card">
        <Spinner size="lg" label={label} />
        <strong>{label}</strong>
        {sublabel && <span>{sublabel}</span>}
      </div>
    </div>
  )
}

export interface LoadingOverlayProps {
  active: boolean
  label?: string
  className?: string
  children: React.ReactNode
}

export function LoadingOverlay({
  active,
  label = 'Loading...',
  className = '',
  children,
}: LoadingOverlayProps) {
  return (
    <div className={`sk-overlay-wrap${className ? ` ${className}` : ''}`} aria-busy={active || undefined}>
      {children}
      {active && (
        <div className="sk-overlay-mask" role="status" aria-live="polite">
          <div className="sk-overlay-pill">
            <Spinner size="sm" label={label} />
            <span>{label}</span>
          </div>
        </div>
      )}
    </div>
  )
}

export interface ProgressBarProps {
  percent: number
  indeterminate?: boolean
  tone?: 'primary' | 'success' | 'error' | 'cancelled'
  size?: 'sm' | 'md'
  className?: string
  ariaLabel?: string
}

export function ProgressBar({
  percent,
  indeterminate = false,
  tone = 'primary',
  size = 'md',
  className = '',
  ariaLabel = 'Upload progress',
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)))
  return (
    <div
      className={`sk-progress-track is-${size} is-${tone}${indeterminate ? ' is-indeterminate' : ''}${className ? ` ${className}` : ''}`}
      role="progressbar"
      aria-label={ariaLabel}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={indeterminate ? undefined : clamped}
    >
      <div
        className="sk-progress-fill"
        style={indeterminate ? undefined : { width: `${clamped}%` }}
      />
    </div>
  )
}

export function ProcessingIndicator({ label = 'Processing on server...' }: { label?: string }) {
  return (
    <div className="sk-processing-indicator" role="status" aria-live="polite">
      <Spinner size="xs" label={label} />
      <span>{label}</span>
    </div>
  )
}

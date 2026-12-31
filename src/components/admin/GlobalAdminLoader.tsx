'use client'

import React, { useEffect, useRef, useState } from 'react'
import { usePathname, useSearchParams } from 'next/navigation'
import { AlertCircle, AlertTriangle, Ban, CheckCircle2, Info, X } from 'lucide-react'
import {
  ADMIN_NAV_START_EVENT,
  ADMIN_TOAST_EVENT,
  dispatchAdminToast,
  inferActionLoadingLabel,
  type AdminToastPayload,
} from '@/lib/adminLoading'
import { Spinner } from './loading'

interface ActiveToast extends AdminToastPayload {
  id: string
}

const ACTION_BTN_SELECTOR = [
  'button[type="submit"]',
  '.form-submit button',
  '.btn--style-primary',
  '.confirmation-modal button',
  '.delete-document button',
  '.doc-controls__controls button',
  '.list-controls button',
  '.collection-list .btn',
].join(', ')

const IGNORE_URL_RE = /(_next\/static|_next\/image|favicon\.ico|__nextjs|hot-update|\.woff2?|\.css|\.js(\?|$))/i
const TABLE_FETCH_RE = /\/api\/(?!globals\/|media\/file\/)[a-z0-9-]+(\?|$)/i

/**
 * Global Universal Loading System mounted once across the entire Payload CMS Admin Panel.
 * Automatically provides:
 * - Route transition top progress bar on every /admin navigation
 * - Subtle background API sync pill (no full-screen blocking)
 * - Automatic inline spinner state on Payload built-in async buttons (Save, Publish, Delete, Login, etc.)
 * - Automatic table loading state during pagination/sorting/filtering/search fetches
 * - Global toast notifications for success, error, warning, info, and cancelled states
 */
export function GlobalAdminLoader() {
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const [navLoading, setNavLoading] = useState(false)
  const [navProgress, setNavProgress] = useState(0)
  const [activeFetches, setActiveFetches] = useState(0)
  const [toasts, setToasts] = useState<ActiveToast[]>([])

  const activeFetchesRef = useRef(0)
  const navTimerRef = useRef<number | null>(null)
  const navFailSafeRef = useRef<number | null>(null)
  const tableLoadingTimerRef = useRef<number | null>(null)
  const lastClickedBtnRef = useRef<{ el: HTMLButtonElement; timer: number } | null>(null)

  const clearButtonSpinner = (btn: HTMLButtonElement) => {
    btn.removeAttribute('data-sk-loading')
    btn.removeAttribute('aria-busy')
    const prevLabel = btn.getAttribute('data-sk-loading-label')
    if (prevLabel !== null) {
      btn.removeAttribute('data-sk-loading-label')
    }
    if (btn.getAttribute('data-sk-forced-disabled') === '1') {
      btn.disabled = false
      btn.removeAttribute('data-sk-forced-disabled')
    }
  }

  const markButtonLoading = (btn: HTMLButtonElement) => {
    if (btn.getAttribute('data-sk-loading') === '1') return
    if (btn.classList.contains('sk-btn-loader')) return // Already managed by ButtonLoader
    if (btn.closest('.nav, .sankara-theme-switch, .sankara-rte-toolbar')) return
    const text = (btn.textContent || '').trim()
    const loadingLabel = inferActionLoadingLabel(text)
    btn.setAttribute('data-sk-loading', '1')
    btn.setAttribute('data-sk-loading-label', loadingLabel)
    btn.setAttribute('aria-busy', 'true')
    if (!btn.disabled) {
      // Delay hard disable by one tick so native form submission still triggers
      window.setTimeout(() => {
        if (btn.getAttribute('data-sk-loading') === '1' && !btn.disabled) {
          btn.disabled = true
          btn.setAttribute('data-sk-forced-disabled', '1')
        }
      }, 0)
    }

    if (lastClickedBtnRef.current) {
      window.clearTimeout(lastClickedBtnRef.current.timer)
    }
    const safetyTimer = window.setTimeout(() => {
      clearButtonSpinner(btn)
      if (lastClickedBtnRef.current?.el === btn) {
        lastClickedBtnRef.current = null
      }
    }, 10000)
    lastClickedBtnRef.current = { el: btn, timer: safetyTimer }
  }

  const setTableLoadingState = (loading: boolean) => {
    if (typeof document === 'undefined') return
    const tables = document.querySelectorAll<HTMLElement>(
      '.collection-list .table, .list-drawer .table',
    )
    tables.forEach((tbl) => {
      if (loading) {
        tbl.setAttribute('data-sk-table-loading', '1')
        tbl.setAttribute('aria-busy', 'true')
      } else {
        tbl.removeAttribute('data-sk-table-loading')
        tbl.removeAttribute('aria-busy')
      }
    })
  }

  // Stop navigation loader when route/query actually changes
  const routeKey = `${pathname || ''}?${searchParams?.toString() || ''}`
  useEffect(() => {
    if (navTimerRef.current) {
      window.clearInterval(navTimerRef.current)
      navTimerRef.current = null
    }
    if (navFailSafeRef.current) {
      window.clearTimeout(navFailSafeRef.current)
      navFailSafeRef.current = null
    }
    setNavProgress(100)
    const doneTimer = window.setTimeout(() => {
      setNavLoading(false)
      setNavProgress(0)
    }, 220)
    // Clear any lingering button spinner once navigation succeeds
    if (lastClickedBtnRef.current) {
      clearButtonSpinner(lastClickedBtnRef.current.el)
      window.clearTimeout(lastClickedBtnRef.current.timer)
      lastClickedBtnRef.current = null
    }
    setTableLoadingState(false)
    return () => window.clearTimeout(doneTimer)
  }, [routeKey])

  // Start navigation loader on internal /admin link clicks and custom nav event
  useEffect(() => {
    if (typeof window === 'undefined') return

    const startNav = () => {
      setNavLoading(true)
      setNavProgress((prev) => (prev > 12 && prev < 85 ? prev : 18))
      if (navTimerRef.current) window.clearInterval(navTimerRef.current)
      navTimerRef.current = window.setInterval(() => {
        setNavProgress((prev) => {
          if (prev >= 88) return prev
          return prev + Math.max(2, Math.round((88 - prev) * 0.14))
        })
      }, 240)
      if (navFailSafeRef.current) window.clearTimeout(navFailSafeRef.current)
      navFailSafeRef.current = window.setTimeout(() => {
        setNavLoading(false)
        setNavProgress(0)
        if (navTimerRef.current) {
          window.clearInterval(navTimerRef.current)
          navTimerRef.current = null
        }
      }, 8000)
    }

    const onCustomNavStart = () => startNav()

    const onDocumentClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const target = event.target as HTMLElement | null
      if (!target) return

      const anchor = target.closest<HTMLAnchorElement>('a[href]')
      if (anchor) {
        const href = anchor.getAttribute('href') || ''
        if (
          href &&
          !href.startsWith('#') &&
          !href.startsWith('mailto:') &&
          !href.startsWith('tel:') &&
          anchor.target !== '_blank' &&
          !anchor.hasAttribute('download')
        ) {
          try {
            const url = new URL(href, window.location.origin)
            if (
              url.origin === window.location.origin &&
              url.pathname.startsWith('/admin') &&
              `${url.pathname}${url.search}` !== `${window.location.pathname}${window.location.search}`
            ) {
              startNav()
            }
          } catch {
            // Ignore malformed hrefs
          }
        }
        return
      }

      // Auto-attach inline loading state for Payload built-in async buttons
      const btn = target.closest<HTMLButtonElement>(ACTION_BTN_SELECTOR)
      if (btn && !btn.disabled) {
        const btnType = (btn.getAttribute('type') || '').toLowerCase()
        const txt = (btn.textContent || '').trim().toLowerCase()
        const isActionText =
          /(save|update|publish|unpublish|delete|confirm|upload|log in|login|sign in|log out|sign out|duplicate|create|restore|reset|apply|import|export)/i.test(
            txt,
          )
        if (btnType === 'submit' || isActionText) {
          // Only mark as loading if an actual fetch starts within 120ms OR it's a submit button
          if (btnType === 'submit') {
            markButtonLoading(btn)
          } else {
            window.setTimeout(() => {
              if (activeFetchesRef.current > 0) {
                markButtonLoading(btn)
              }
            }, 60)
          }
        }
      }
    }

    const onFormSubmit = (event: SubmitEvent) => {
      const submitter = event.submitter as HTMLButtonElement | null
      if (submitter && submitter.tagName === 'BUTTON') {
        markButtonLoading(submitter)
      }
    }

    window.addEventListener(ADMIN_NAV_START_EVENT, onCustomNavStart)
    document.addEventListener('click', onDocumentClick, true)
    document.addEventListener('submit', onFormSubmit, true)

    return () => {
      window.removeEventListener(ADMIN_NAV_START_EVENT, onCustomNavStart)
      document.removeEventListener('click', onDocumentClick, true)
      document.removeEventListener('submit', onFormSubmit, true)
    }
  }, [])

  // Read-only global fetch observer for accurate background sync & table loading indicators
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.fetch !== 'function') return
    const originalFetch = window.fetch.bind(window)

    let activeTableFetches = 0

    window.fetch = async (...args: Parameters<typeof fetch>): Promise<Response> => {
      const reqInput = args[0]
      const urlStr =
        typeof reqInput === 'string'
          ? reqInput
          : reqInput instanceof URL
            ? reqInput.href
            : reqInput?.url || ''

      const shouldTrack = Boolean(urlStr && !IGNORE_URL_RE.test(urlStr))
      const isTableFetch = shouldTrack && TABLE_FETCH_RE.test(urlStr)

      if (shouldTrack) {
        activeFetchesRef.current += 1
        setActiveFetches(activeFetchesRef.current)
      }
      if (isTableFetch) {
        activeTableFetches += 1
        if (tableLoadingTimerRef.current) window.clearTimeout(tableLoadingTimerRef.current)
        tableLoadingTimerRef.current = window.setTimeout(() => {
          if (activeTableFetches > 0) setTableLoadingState(true)
        }, 120)
      }

      try {
        return await originalFetch(...args)
      } finally {
        if (shouldTrack) {
          activeFetchesRef.current = Math.max(0, activeFetchesRef.current - 1)
          setActiveFetches(activeFetchesRef.current)
          if (activeFetchesRef.current === 0 && lastClickedBtnRef.current) {
            clearButtonSpinner(lastClickedBtnRef.current.el)
            window.clearTimeout(lastClickedBtnRef.current.timer)
            lastClickedBtnRef.current = null
          }
        }
        if (isTableFetch) {
          activeTableFetches = Math.max(0, activeTableFetches - 1)
          if (activeTableFetches === 0) {
            if (tableLoadingTimerRef.current) {
              window.clearTimeout(tableLoadingTimerRef.current)
              tableLoadingTimerRef.current = null
            }
            setTableLoadingState(false)
          }
        }
      }
    }

    return () => {
      window.fetch = originalFetch
      if (tableLoadingTimerRef.current) window.clearTimeout(tableLoadingTimerRef.current)
    }
  }, [])

  // Broken image graceful fallback across built-in admin tables & drawers
  useEffect(() => {
    if (typeof window === 'undefined') return
    const handleImgError = (event: Event) => {
      const el = event.target
      if (!(el instanceof HTMLImageElement)) return
      if (el.getAttribute('data-sk-fallback-applied') === '1') return
      el.setAttribute('data-sk-fallback-applied', '1')
      el.classList.add('sk-broken-img')
      el.alt = el.alt || 'Image unavailable'
    }
    document.addEventListener('error', handleImgError, true)
    return () => document.removeEventListener('error', handleImgError, true)
  }, [])

  // Toast event listener
  useEffect(() => {
    if (typeof window === 'undefined') return
    const onToast = (event: Event) => {
      const detail = (event as CustomEvent<AdminToastPayload>).detail
      if (!detail?.title) return
      const id = detail.id || `toast-${Date.now()}`
      const next: ActiveToast = { ...detail, id }
      setToasts((prev) => [...prev.slice(-4), next])
      const duration = detail.durationMs ?? (detail.type === 'error' ? 5200 : 3400)
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id))
      }, duration)
    }
    window.addEventListener(ADMIN_TOAST_EVENT, onToast)
    return () => window.removeEventListener(ADMIN_TOAST_EVENT, onToast)
  }, [])

  // Surface unhandled async promise rejections cleanly as non-crashing error toast
  useEffect(() => {
    if (typeof window === 'undefined') return
    const onUnhandled = (event: PromiseRejectionEvent) => {
      const msg =
        event.reason instanceof Error
          ? event.reason.message
          : typeof event.reason === 'string'
            ? event.reason
            : ''
      if (!msg || /abort|cancel/i.test(msg)) return
      dispatchAdminToast({
        type: 'error',
        title: 'Background request failed',
        message: msg.slice(0, 140),
      })
    }
    window.addEventListener('unhandledrejection', onUnhandled)
    return () => window.removeEventListener('unhandledrejection', onUnhandled)
  }, [])

  const showTopBar = navLoading || activeFetches > 0

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }

  return (
    <>
      {showTopBar && (
        <div className="sk-top-progress" aria-hidden="true">
          <div
            className={`sk-top-progress-bar${navLoading ? '' : ' is-indeterminate'}`}
            style={navLoading ? { width: `${navProgress}%` } : undefined}
          />
        </div>
      )}

      {activeFetches > 0 && !navLoading && (
        <div className="sk-bg-sync-pill" role="status" aria-live="polite">
          <Spinner size="xs" label="Syncing" />
          <span>{activeFetches > 1 ? `Syncing (${activeFetches})...` : 'Syncing...'}</span>
        </div>
      )}

      {toasts.length > 0 && (
        <div className="sk-toast-stack" role="region" aria-label="Notifications">
          {toasts.map((toast) => (
            <div key={toast.id} className={`sk-toast is-${toast.type}`} role="status">
              <span className="sk-toast-icon" aria-hidden="true">
                {toast.type === 'success' && <CheckCircle2 size={16} />}
                {toast.type === 'error' && <AlertCircle size={16} />}
                {toast.type === 'warning' && <AlertTriangle size={16} />}
                {toast.type === 'cancelled' && <Ban size={16} />}
                {toast.type === 'info' && <Info size={16} />}
              </span>
              <div className="sk-toast-body">
                <strong>{toast.title}</strong>
                {toast.message && <p>{toast.message}</p>}
              </div>
              <button
                type="button"
                className="sk-toast-close"
                aria-label="Dismiss notification"
                onClick={() => dismissToast(toast.id)}
              >
                <X size={13} />
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  )
}

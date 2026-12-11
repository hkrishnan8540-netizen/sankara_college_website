'use client'

import React, { useEffect, useState } from 'react'
import { useTheme } from '@payloadcms/ui'
import { Moon, Sun } from 'lucide-react'

type ThemeChoice = 'light' | 'dark' | 'auto'

const THEME_OPTIONS: { value: 'light' | 'dark'; label: string; title: string }[] = [
  { value: 'light', label: 'Light', title: 'Light Theme' },
  { value: 'dark', label: 'Dark', title: 'Dark Theme' },
]

/**
 * Switches Payload Admin Panel between Light and Dark themes (while still defaulting to OS before selection).
 */
export function AdminThemeSwitcher() {
  const { theme, autoMode, setTheme } = useTheme()
  const applyTheme = setTheme as unknown as (next: ThemeChoice) => void
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  // Keep System Default synced when OS/browser color scheme changes before an explicit choice is made
  useEffect(() => {
    if (!autoMode || typeof window === 'undefined' || !window.matchMedia) return
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const handleOsChange = () => {
      applyTheme('auto')
    }
    media.addEventListener('change', handleOsChange)
    return () => media.removeEventListener('change', handleOsChange)
  }, [autoMode, applyTheme])

  const activeTheme: 'light' | 'dark' | null = !mounted
    ? null
    : theme === 'dark'
      ? 'dark'
      : 'light'

  return (
    <div className="sankara-theme-switch" role="group" aria-label="Admin theme">
      {THEME_OPTIONS.map((opt) => {
        const isActive = activeTheme === opt.value
        return (
          <button
            key={opt.value}
            type="button"
            title={opt.title}
            aria-pressed={isActive}
            className={`sankara-theme-btn${isActive ? ' is-active' : ''}`}
            onClick={() => applyTheme(opt.value)}
          >
            {opt.value === 'light' ? (
              <Sun size={13} strokeWidth={2} aria-hidden="true" />
            ) : (
              <Moon size={13} strokeWidth={2} aria-hidden="true" />
            )}
            <span>{opt.label}</span>
          </button>
        )
      })}
    </div>
  )
}

/**
 * Displays the Light / Dark theme switcher beneath the Login form.
 */
export function AdminLoginThemeBar() {
  return (
    <div className="sankara-login-theme-wrap">
      <span className="sankara-login-theme-label">Theme</span>
      <AdminThemeSwitcher />
    </div>
  )
}

'use client'

import React from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@payloadcms/ui'
import { LogIn, LogOut, User } from 'lucide-react'

/**
 * Top header bar authentication status with explicit Account, Log In, and Log Out controls.
 */
export function AdminAuthActions() {
  const { user, logOut } = useAuth()
  const router = useRouter()

  const handleLogout = async () => {
    try {
      await logOut()
    } finally {
      router.push('/admin/login')
      router.refresh()
    }
  }

  if (!user) {
    return (
      <div className="sankara-header-auth">
        <a href="/admin/login" className="sankara-auth-btn is-login">
          <LogIn size={14} strokeWidth={2} aria-hidden="true" />
          <span>Log In</span>
        </a>
      </div>
    )
  }

  const displayLabel =
    (user as { name?: string | null; email?: string | null }).name ||
    (user as { email?: string | null }).email ||
    'Admin'

  return (
    <div className="sankara-header-auth">
      <a href="/admin/account" className="sankara-auth-user" title="Account settings">
        <User size={14} strokeWidth={2} aria-hidden="true" />
        <span>{displayLabel}</span>
      </a>
      <button type="button" onClick={handleLogout} className="sankara-auth-btn is-logout">
        <LogOut size={14} strokeWidth={2} aria-hidden="true" />
        <span>Log Out</span>
      </button>
    </div>
  )
}

'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@payloadcms/ui'
import { LogIn, LogOut, User } from 'lucide-react'
import { AdminThemeSwitcher } from './AdminThemeSwitcher'
import { dispatchAdminToast } from '@/lib/adminLoading'
import { ButtonLoader } from './loading'

/**
 * Top header bar authentication status and theme controls (Light, Dark, System Default).
 */
export function AdminAuthActions() {
  const { user, logOut } = useAuth()
  const router = useRouter()
  const [signingOut, setSigningOut] = useState(false)

  const handleLogout = async () => {
    if (signingOut) return
    setSigningOut(true)
    try {
      await logOut()
      dispatchAdminToast({ type: 'success', title: 'Signed out' })
      router.push('/admin/login')
      router.refresh()
    } catch {
      dispatchAdminToast({ type: 'error', title: 'Could not sign out. Please retry.' })
      setSigningOut(false)
    }
  }

  if (!user) {
    return (
      <div className="sankara-header-auth">
        <AdminThemeSwitcher />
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
      <AdminThemeSwitcher />
      <a href="/admin/account" className="sankara-auth-user" title="Account settings">
        <User size={14} strokeWidth={2} aria-hidden="true" />
        <span>{displayLabel}</span>
      </a>
      <ButtonLoader
        loading={signingOut}
        loadingText="Signing out..."
        icon={<LogOut size={14} strokeWidth={2} aria-hidden="true" />}
        onClick={() => void handleLogout()}
        className="sankara-auth-btn is-logout"
      >
        <span>Log Out</span>
      </ButtonLoader>
    </div>
  )
}

'use client'

import React from 'react'
import { usePathname } from 'next/navigation'
import { PageSkeleton, type PageSkeletonVariant } from './loading'

function getSkeletonVariantForPath(pathname: string): PageSkeletonVariant {
  const clean = pathname.replace(/\/+$/, '') || '/admin'
  if (clean === '/admin') return 'dashboard'
  if (clean === '/admin/collections/media') return 'media'
  if (/^\/admin\/collections\/[^/]+$/.test(clean)) return 'list'
  if (clean.startsWith('/admin/collections/')) return 'form'
  if (clean.startsWith('/admin/globals/site-settings') || clean.startsWith('/admin/globals/website-design') || clean === '/admin/account') {
    return 'settings'
  }
  if (clean.startsWith('/admin/globals/')) return 'editor'
  return 'dashboard'
}

export function AdminRouteSkeleton() {
  const pathname = usePathname() || '/admin'
  const variant = getSkeletonVariantForPath(pathname)
  return <PageSkeleton variant={variant} />
}

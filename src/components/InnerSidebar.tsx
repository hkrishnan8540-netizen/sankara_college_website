'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { SiteSetting } from '@/payload-types'
import { resolveMediaUrl } from '@/lib/mediaUrl'

interface SidebarLink {
  label: string
  href: string
  active?: boolean | null
}

export function InnerSidebar({
  sidebarTitle,
  sidebarLinks,
  siteSettings,
}: {
  sidebarTitle?: string | null
  sidebarLinks?: SidebarLink[] | null
  siteSettings: SiteSetting
}) {
  const pathname = usePathname()
  const [facIdx, setFacIdx] = useState(0)

  const facilities = siteSettings?.sidebarFacilities || []
  const activeFac = facilities[facIdx % Math.max(1, facilities.length)]
  const links = sidebarLinks && sidebarLinks.length > 0
    ? sidebarLinks
    : (siteSettings?.quickLinks || []).slice(0, 6).map((q) => ({
        label: q.label,
        href: q.href,
        active: false,
      }))

  return (
    <div className="depart-r">
      {/* Contextual Sub-menu */}
      <div className="fac-list">
        <h2>{sidebarTitle || 'Quick Navigation'}</h2>
        <ul>
          {links.map((item, idx) => {
            const normalizedHref = item.href.replace(/\/+$/, '') || '/'
            const isActive =
              item.active || (pathname && pathname.replace(/\/+$/, '') === normalizedHref)
            return (
              <li key={idx} className={isActive ? 'active' : undefined}>
                <Link href={item.href}>{item.label}</Link>
              </li>
            )
          })}
        </ul>
      </div>

      {/* Radio Enabled Learning Widget */}
      <div className="radio-learn">
        {resolveMediaUrl(siteSettings?.radioWidgetImage) && (
          <img src={resolveMediaUrl(siteSettings?.radioWidgetImage)} alt="Radio Enabled Learning" />
        )}
        <div className="radio-cap">
          <h2>
            Radio
            <br />
            Enabled
            <br /> Learning
          </h2>
          <Link href={siteSettings?.radioWidgetHref || '/media/radio-enabled-learning'}>
            Live Stream
          </Link>
        </div>
      </div>

      {/* Facilities Carousel */}
      {facilities.length > 0 && activeFac && (
        <div className="facility-car">
          <h2>{siteSettings?.facilitiesHeading || 'Facilities'}</h2>
          <div className="owl-carousel owl-loaded" id="dept-car">
            <div className="item">
              <Link href={activeFac.href || '/about-us/the-campus'}>
                <div className="fac-img">
                  {resolveMediaUrl(activeFac.image) && (
                    <img src={resolveMediaUrl(activeFac.image)} alt={activeFac.caption} />
                  )}
                </div>
                <p>{activeFac.caption}</p>
              </Link>
            </div>
            {facilities.length > 1 && (
              <div className="owl-dots">
                {facilities.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Facility slide ${idx + 1}`}
                    className={`owl-dot ${idx === facIdx ? 'active' : ''}`}
                    onClick={() => setFacIdx(idx)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

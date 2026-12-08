import React from 'react'
import Link from 'next/link'

export interface BreadcrumbItem {
  label: string
  href?: string | null
}

export function InnerBanner({
  title,
  breadcrumbs,
  bannerImageUrl,
  showBreadcrumbs = true,
}: {
  title: string
  breadcrumbs: BreadcrumbItem[]
  bannerImageUrl?: string | null
  showBreadcrumbs?: boolean
}) {
  const bgUrl = bannerImageUrl || '/api/media/file/inner-banner.jpg'
  return (
    <div
      className="inn-banner"
      style={{
        background: `url(${bgUrl}) no-repeat 0 0`,
        backgroundSize: 'cover',
      }}
    >
      <div className="row">
        <div className="inn-cap">
          <h1>{title}</h1>
          {showBreadcrumbs && (
            <ul className="breadcrum" id="breadcrumbs">
              {breadcrumbs.length > 0 ? (
                breadcrumbs.map((bc, idx) => (
                  <li key={idx}>
                    {bc.href ? (
                      <Link href={bc.href} className={idx === 0 ? 'home' : undefined}>
                        {bc.label}
                      </Link>
                    ) : (
                      <span>{bc.label}</span>
                    )}
                  </li>
                ))
              ) : (
                <>
                  <li>
                    <Link href="/" className="home">
                      Home
                    </Link>
                  </li>
                  <li>{title}</li>
                </>
              )}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}

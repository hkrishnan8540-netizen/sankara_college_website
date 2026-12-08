import React from 'react'
import Link from 'next/link'
import { getSiteShellData } from '@/lib/cms'
import { resolveMediaUrl } from '@/lib/mediaUrl'
import { InnerBanner } from '@/components/InnerBanner'

export default async function FrontendNotFound() {
  let bannerImg = '/api/media/file/inner-banner.jpg'
  try {
    const { siteSettings } = await getSiteShellData()
    bannerImg = resolveMediaUrl(siteSettings?.innerBannerImage, '/api/media/file/inner-banner.jpg')
  } catch {
    // Fallback banner if DB isn't initialized yet
  }

  return (
    <div id="primary" className="content-area">
      <main id="main" className="site-main" role="main">
        <InnerBanner
          title="Page Not Found"
          breadcrumbs={[
            { label: 'Home', href: '/' },
            { label: '404', href: '' },
          ]}
          bannerImageUrl={bannerImg}
        />
        <div className="depart-pad">
          <div className="row" style={{ textAlign: 'center', padding: '40px 20px' }}>
            <h1>Page Not Found</h1>
            <p style={{ float: 'none' }}>The requested page could not be found.</p>
            <div className="link-btn">
              <Link href="/">Return to Home</Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

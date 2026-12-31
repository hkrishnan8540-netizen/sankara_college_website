import type { Metadata } from 'next'
import React from 'react'
import './sankara-theme.css'
import { getSiteShellData } from '@/lib/cms'
import { buildWebsiteDesignCss } from '@/lib/designTheme'
import { resolveMediaUrl } from '@/lib/mediaUrl'
import { SiteHeader } from '@/components/SiteHeader'
import { SiteFooter } from '@/components/SiteFooter'
import { LivePreviewListener } from '@/components/LivePreviewListener'

export async function generateMetadata(): Promise<Metadata> {
  const { siteSettings } = await getSiteShellData()
  const faviconUrl = resolveMediaUrl(siteSettings?.favicon)

  return {
    title: {
      default:
        siteSettings?.seoTitle ||
        'Sri Sankara Arts and Science College (Autonomous) | Enathur, Kanchipuram',
      template:
        siteSettings?.seoTitleTemplate || '%s | Sri Sankara Arts and Science College',
    },
    description:
      siteSettings?.seoDescription ||
      'Sri Sankara Arts and Science College (Autonomous), Enathur, Kanchipuram - 631 561, Affiliated to University of Madras, ISO 9001:2015 Certified.',
    ...(faviconUrl ? { icons: { icon: faviconUrl } } : {}),
  }
}

export const dynamic = 'force-dynamic'

export default async function FrontendLayout({ children }: { children: React.ReactNode }) {
  const { siteSettings, navigation, websiteDesign } = await getSiteShellData()
  const designCss = buildWebsiteDesignCss(websiteDesign)

  return (
    <html lang="en">
      <head>
        {designCss && <style id="website-design-vars" dangerouslySetInnerHTML={{ __html: designCss }} />}
      </head>
      <body>
        <a href="#main" className="skip-to-main">Skip to main content</a>
        <LivePreviewListener />
        <div id="page">
          <SiteHeader
            siteSettings={siteSettings}
            navigation={navigation}
            showHeaderAcharyas={websiteDesign?.showHeaderAcharyas}
            showNewsTicker={websiteDesign?.showNewsTicker}
            pageLayoutConfig={websiteDesign?.pageLayoutConfig}
          />
          {children}
          <SiteFooter
            siteSettings={siteSettings}
            navigation={navigation}
            calendarDate={new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10)}
            showFooterCalendar={websiteDesign?.showFooterCalendar}
            showSocialLinks={websiteDesign?.showSocialLinks}
          />
        </div>
      </body>
    </html>
  )
}

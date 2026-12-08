import React from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getNewsBySlug, getSiteShellData } from '@/lib/cms'
import { resolveMediaUrl, rewriteLegacyHtmlLocalLinks } from '@/lib/mediaUrl'
import { InnerBanner } from '@/components/InnerBanner'
import { InnerSidebar } from '@/components/InnerSidebar'
import { HtmlContentViewer } from '@/components/HtmlContentViewer'
import { RichTextRenderer } from '@/components/RichTextRenderer'

export const dynamic = 'force-dynamic'

export default async function SingleNewsPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const [item, { siteSettings }] = await Promise.all([
    getNewsBySlug(slug),
    getSiteShellData(),
  ])

  if (!item) {
    notFound()
  }

  const parentLabel =
    item.category === 'event'
      ? 'Events'
      : item.category === 'conference'
        ? 'Conference Seminars'
        : 'News'
  const parentHref =
    item.category === 'event'
      ? '/media/events'
      : item.category === 'conference'
        ? '/media/conference-seminars'
        : '/media/news'

  return (
    <div id="primary" className="content-area">
      <main id="main" className="site-main" role="main">
        <InnerBanner
          title={parentLabel}
          breadcrumbs={[
            { label: 'Home', href: '/' },
            { label: 'Media', href: '/media' },
            { label: parentLabel, href: parentHref },
            { label: item.title, href: '' },
          ]}
          bannerImageUrl={resolveMediaUrl(
            siteSettings?.innerBannerImage,
            '/api/media/file/inner-banner.jpg',
          )}
        />

        <div className="depart-pad">
          <div className="row">
            <div className="depart-l news-l">
              <h1>{item.title}</h1>
              {item.dateLabel && (
                <div className="date">
                  <ul>
                    <li className="date-txt">{item.dateLabel}</li>
                    <li className="admin">Sri Sankara College</li>
                  </ul>
                </div>
              )}

              {resolveMediaUrl(item.featuredImage) && (
                <img src={resolveMediaUrl(item.featuredImage)} alt={item.title} />
              )}

              <RichTextRenderer content={item.richContent} />
              {item.contentHtml && <HtmlContentViewer html={rewriteLegacyHtmlLocalLinks(item.contentHtml)} />}

              <div className="link-btn" style={{ textAlign: 'left', marginTop: '30px' }}>
                <Link href={parentHref}>&larr; Back to {parentLabel}</Link>
              </div>
            </div>

            <InnerSidebar
              sidebarTitle="Media"
              sidebarLinks={[
                { label: 'News', href: '/media/news', active: item.category === 'news' },
                { label: 'Events', href: '/media/events', active: item.category === 'event' },
                {
                  label: 'Conference Seminars',
                  href: '/media/conference-seminars',
                  active: item.category === 'conference',
                },
                { label: 'Archives', href: '/media/archives' },
                { label: 'Radio Enabled Learning', href: '/media/radio-enabled-learning' },
              ]}
              siteSettings={siteSettings}
            />
          </div>
        </div>
      </main>
    </div>
  )
}

import React from 'react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getCircularBySlug, getSiteShellData } from '@/lib/cms'
import { isDocumentPath, isExternalHttpUrl, resolveMediaUrl, rewriteLegacyHtmlLocalLinks, toLocalDocumentViewerUrl } from '@/lib/mediaUrl'
import { InnerBanner } from '@/components/InnerBanner'
import { InnerSidebar } from '@/components/InnerSidebar'
import { HtmlContentViewer } from '@/components/HtmlContentViewer'
import { RichTextRenderer } from '@/components/RichTextRenderer'

export const dynamic = 'force-dynamic'

export default async function SingleCircularPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const [item, { siteSettings }] = await Promise.all([
    getCircularBySlug(slug),
    getSiteShellData(),
  ])

  if (!item) {
    notFound()
  }

  const bannerImg = resolveMediaUrl(siteSettings?.innerBannerImage)
  const rawAttachment = resolveMediaUrl(item.attachmentFile) || item.attachmentUrl
  const attachmentHref = rawAttachment ? toLocalDocumentViewerUrl(rawAttachment, item.title) : ''
  const noticeHref = item.externalUrl ? toLocalDocumentViewerUrl(item.externalUrl, item.title) : ''

  return (
    <div id="primary" className="content-area">
      <main id="main" className="site-main" role="main">
        <InnerBanner
          title={item.kind === 'announcement' ? 'Announcement' : 'Circular'}
          breadcrumbs={[
            { label: 'Home', href: '/' },
            { label: item.kind === 'announcement' ? 'Announcement' : 'Circular', href: '' },
          ]}
          bannerImageUrl={bannerImg}
        />
        <div className="depart-pad">
          <div className="row">
            <div className="depart-l news-l">
              <h1>{item.title}</h1>
              {item.dateLabel && (
                <div className="date">
                  <ul>
                    <li className="date-txt">{item.dateLabel}</li>
                    <li className="admin">College Administration</li>
                  </ul>
                </div>
              )}
              <RichTextRenderer content={item.richContent} />
              {item.contentHtml && <HtmlContentViewer html={rewriteLegacyHtmlLocalLinks(item.contentHtml)} />}
              {noticeHref && (
                <p style={{ float: 'none', marginTop: '16px' }}>
                  {isExternalHttpUrl(noticeHref) ? (
                    <a
                      href={noticeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: '#5f0030', textDecoration: 'underline', fontWeight: 700 }}
                    >
                      Open Notice &rarr;
                    </a>
                  ) : isDocumentPath(noticeHref) ? (
                    <a href={noticeHref} download style={{ color: '#5f0030', textDecoration: 'underline', fontWeight: 700 }}>
                      Download Notice Document &darr;
                    </a>
                  ) : (
                    <Link href={noticeHref} style={{ color: '#5f0030', textDecoration: 'underline', fontWeight: 700 }}>
                      Open Notice &rarr;
                    </Link>
                  )}
                </p>
              )}
              {attachmentHref && (
                <p style={{ float: 'none', marginTop: '16px' }}>
                  {isExternalHttpUrl(attachmentHref) ? (
                    <a
                      href={attachmentHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: '#5f0030', textDecoration: 'underline', fontWeight: 700 }}
                    >
                      Open Attachment &rarr;
                    </a>
                  ) : isDocumentPath(attachmentHref) ? (
                    <a href={attachmentHref} download style={{ color: '#5f0030', textDecoration: 'underline', fontWeight: 700 }}>
                      Download Attachment &darr;
                    </a>
                  ) : (
                    <Link href={attachmentHref} style={{ color: '#5f0030', textDecoration: 'underline', fontWeight: 700 }}>
                      Open Attachment &rarr;
                    </Link>
                  )}
                </p>
              )}
              <div className="link-btn" style={{ textAlign: 'left', marginTop: '30px' }}>
                <Link href="/">&larr; Back to Home</Link>
              </div>
            </div>
            <InnerSidebar siteSettings={siteSettings} />
          </div>
        </div>
      </main>
    </div>
  )
}

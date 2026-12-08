import React from 'react'
import Link from 'next/link'
import { InnerBanner } from '@/components/InnerBanner'
import { getSiteShellData } from '@/lib/cms'
import { resolveMediaUrl } from '@/lib/mediaUrl'
import { renderLocalDocumentForView } from '@/lib/documentRenderer'

export const dynamic = 'force-dynamic'

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export default async function ViewDocumentPage({
  searchParams,
}: {
  searchParams: Promise<{ file?: string; title?: string }>
}) {
  const { file = '', title = '' } = await searchParams
  const [{ siteSettings }, doc] = await Promise.all([
    getSiteShellData(),
    renderLocalDocumentForView(file),
  ])

  const displayTitle = title.trim() || doc.filename || 'Document Viewer'
  const bannerImg = resolveMediaUrl(siteSettings?.innerBannerImage, '/api/media/file/inner-banner.jpg')
  const badgeLabel =
    doc.fileType === 'pdf'
      ? 'PDF Document'
      : doc.fileType === 'docx' || doc.fileType === 'doc'
        ? 'Word Document'
        : doc.fileType === 'ppt'
          ? 'PowerPoint Presentation'
          : doc.fileType === 'text'
            ? 'Text / Data File'
            : 'Document'

  return (
    <div id="primary" className="content-area">
      <main id="main" className="site-main" role="main">
        <InnerBanner
          title={displayTitle}
          breadcrumbs={[
            { label: 'Home', href: '/' },
            { label: 'Document Viewer', href: '' },
            { label: displayTitle, href: '' },
          ]}
          bannerImageUrl={bannerImg}
        />

        <div className="depart-pad">
          <div className="row">
            <div className="doc-viewer-shell">
              <div className="doc-viewer-toolbar">
                <div className="doc-viewer-meta">
                  <span className="doc-viewer-badge">{badgeLabel}</span>
                  <strong>{doc.filename}</strong>
                  {doc.sizeBytes > 0 && <span className="doc-viewer-size">{formatBytes(doc.sizeBytes)}</span>}
                </div>
                <div className="doc-viewer-actions">
                  {doc.exists && (
                    <>
                      <a href={doc.rawUrl} target="_blank" rel="noopener noreferrer" className="doc-btn doc-btn-secondary">
                        Open Direct File
                      </a>
                      <a href={doc.rawUrl} download={doc.filename} className="doc-btn doc-btn-primary">
                        Download
                      </a>
                    </>
                  )}
                  <Link href="/" className="doc-btn doc-btn-outline">
                    Back to Home
                  </Link>
                </div>
              </div>

              {!doc.exists && (
                <div className="doc-viewer-notice">
                  <h3>Document Not Available Locally</h3>
                  <p>{doc.errorMessage || 'Unable to locate this file on our website storage.'}</p>
                </div>
              )}

              {doc.exists && doc.fileType === 'pdf' && (
                <div className="doc-viewer-frame-wrap">
                  <iframe
                    src={`${doc.rawUrl}#view=FitH`}
                    title={displayTitle}
                    className="doc-viewer-iframe"
                  />
                  <p className="doc-viewer-fallback-note">
                    If the PDF viewer does not appear automatically on mobile,{' '}
                    <a href={doc.rawUrl} target="_blank" rel="noopener noreferrer">
                      click here to open the local PDF directly
                    </a>
                    .
                  </p>
                </div>
              )}

              {doc.exists && doc.fileType === 'docx' && doc.htmlContent && (
                <article
                  className="doc-viewer-prose"
                  dangerouslySetInnerHTML={{ __html: doc.htmlContent }}
                />
              )}

              {doc.exists && (doc.fileType === 'doc' || doc.fileType === 'ppt' || doc.fileType === 'text') && doc.textBlocks && (
                <div className="doc-viewer-prose">
                  {doc.textBlocks.map((block, idx) => (
                    <p key={idx}>{block}</p>
                  ))}
                </div>
              )}

              {doc.exists && doc.fileType === 'unsupported' && (
                <div className="doc-viewer-notice">
                  <h3>Ready to Download</h3>
                  <p>{doc.errorMessage}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

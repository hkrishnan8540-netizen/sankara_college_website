'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { isDocumentPath, isExternalHttpUrl, toLocalDocumentViewerUrl } from '@/lib/mediaUrl'

export interface CarouselNewsItem {
  id: number | string
  title: string
  slug?: string | null
  dateLabel?: string | null
  homeOrder?: number | null
  customHref?: string | null
}

function isExternalUrl(url: string) {
  return isExternalHttpUrl(url)
}

export function LatestNewsCarousel({
  heading,
  items,
}: {
  heading: string
  items: CarouselNewsItem[]
}) {
  const [startIndex, setStartIndex] = useState(0)
  const visibleCount = 4

  if (!items.length) return null

  const visibleItems: { item: CarouselNewsItem; badge: string }[] = []
  const count = Math.min(visibleCount, items.length)
  for (let i = 0; i < count; i++) {
    const idx = (startIndex + i) % items.length
    const badgeNum = idx + 1
    visibleItems.push({
      item: items[idx],
      badge: String(badgeNum).padStart(2, '0'),
    })
  }

  return (
    <div className="latest-news">
      <div className="row">
        <div className="latest-news-heading-row">
          <h2 className="latest-news-heading">{heading}</h2>
          <Link className="latest-news-explore" href="/media/news">
            Explore News <span aria-hidden="true">→</span>
          </Link>
        </div>
        <div className="owl-carousel owl-theme owl-loaded" id="latest-news">
          <div className="owl-stage-outer">
            <div className="latest-news-owl-grid">
              {visibleItems.map(({ item, badge }) => {
                const rawHref =
                  item.customHref ||
                  (item.slug ? `/sankara-news/${encodeURIComponent(item.slug)}` : '/media/news')
                const href = toLocalDocumentViewerUrl(rawHref, item.title)
                const ext = isExternalUrl(href)
                const download = !ext && isDocumentPath(href)
                const inner = (
                  <>
                    <div className="news-card-num" aria-hidden="true">{badge}</div>
                    <p>{item.title}</p>
                    {item.dateLabel && <span>{item.dateLabel}</span>}
                    <div className="plus-ico">+</div>
                  </>
                )
                return (
                  <div className="owl-item" key={`${item.id}-${badge}`}>
                    <div className="item">
                      {download ? (
                        <a href={href} download>{inner}</a>
                      ) : ext ? (
                        <a href={href} target="_blank" rel="noopener noreferrer">
                          {inner}
                        </a>
                      ) : (
                        <Link href={href}>{inner}</Link>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {items.length > visibleCount && (
            <div className="owl-controls">
              <div className="owl-nav">
                <button type="button" aria-label="Previous news"
                  className="owl-prev"
                  onClick={() => setStartIndex((s) => (s - 1 + items.length) % items.length)}
                >
                  prev
                </button>
                <button type="button" aria-label="Next news"
                  className="owl-next"
                  onClick={() => setStartIndex((s) => (s + 1) % items.length)}
                >
                  next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

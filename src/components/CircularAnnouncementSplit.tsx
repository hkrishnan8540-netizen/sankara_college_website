'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import type { Media } from '@/payload-types'
import { isDocumentPath, isExternalHttpUrl, resolveMediaUrl, toLocalDocumentViewerUrl } from '@/lib/mediaUrl'

export interface HomeCircularCard {
  id: number | string
  title: string
  slug?: string | null
  excerpt?: string | null
  image?: number | Media | null
  externalUrl?: string | null
}

interface Props {
  circularHeading: string
  announcementHeading: string
  circulars: HomeCircularCard[]
  announcements: HomeCircularCard[]
}

function isExternalUrl(url: string) {
  return isExternalHttpUrl(url)
}

export function CircularAnnouncementSplit({
  circularHeading,
  announcementHeading,
  circulars,
  announcements,
}: Props) {
  const [cirIdx, setCirIdx] = useState(0)
  const [annIdx, setAnnIdx] = useState(0)
  const [annUserPaused, setAnnUserPaused] = useState(false)
  const [annHovered, setAnnHovered] = useState(false)
  const [annFocused, setAnnFocused] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReducedMotion(preference.matches)
    update()
    preference.addEventListener('change', update)
    return () => preference.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    if (annUserPaused || annHovered || annFocused || reducedMotion || announcements.length <= 1) return
    const timer = setInterval(() => {
      setAnnIdx((i) => (i + 1) % announcements.length)
    }, 3500)
    return () => clearInterval(timer)
  }, [annUserPaused, annHovered, annFocused, reducedMotion, announcements.length])

  const rotatedAnnouncements: HomeCircularCard[] = []
  if (announcements.length) {
    for (let i = 0; i < announcements.length; i++) {
      rotatedAnnouncements.push(announcements[(annIdx + i) % announcements.length])
    }
  }

  const visibleCirculars: HomeCircularCard[] = []
  if (circulars.length) {
    const count = Math.min(3, circulars.length)
    for (let i = 0; i < count; i++) {
      visibleCirculars.push(circulars[(cirIdx + i) % circulars.length])
    }
  }

  return (
    <div className="circular">
      <div className="row">
        <div className="cir-lft">
          <h2>{circularHeading}</h2>
          <div className="owl-carousel owl-theme owl-loaded" id="circular-news">
            <div className="owl-stage-outer">
              <div className="circular-owl-grid">
                {visibleCirculars.map((c) => {
                  const rawHref =
                    c.externalUrl ||
                    (c.slug ? `/circular/${encodeURIComponent(c.slug)}` : '/media/circular')
                  const href = toLocalDocumentViewerUrl(rawHref, c.title)
                  const ext = isExternalUrl(href)
                  const download = !ext && isDocumentPath(href)
                  return (
                    <div className="owl-item" key={c.id}>
                      <div className="item">
                        <div className="cir-img">
                          {resolveMediaUrl(c.image) ? <img src={resolveMediaUrl(c.image)} alt="" /> : null}
                        </div>
                        <h3>
                          {download ? (
                            <a href={href} download>{c.title}</a>
                          ) : ext ? (
                            <a href={href} target="_blank" rel="noopener noreferrer">
                              {c.title}
                            </a>
                          ) : (
                            <Link href={href}>{c.title}</Link>
                          )}
                        </h3>
                        <p>{c.excerpt}</p>
                        {download ? (
                          <a className="link" href={href} download>Read More</a>
                        ) : ext ? (
                          <a className="link" href={href} target="_blank" rel="noopener noreferrer">
                            Read More
                          </a>
                        ) : (
                          <Link className="link" href={href}>
                            Read More
                          </Link>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {circulars.length > 1 && <div className="owl-controls">
              <div className="owl-nav">
                <button type="button" aria-label="Previous circular"
                  className="owl-prev"
                  onClick={() =>
                    circulars.length > 1 &&
                    setCirIdx((i) => (i - 1 + circulars.length) % circulars.length)
                  }
                >
                  prev
                </button>
                <button type="button" aria-label="Next circular"
                  className="owl-next"
                  onClick={() =>
                    circulars.length > 1 && setCirIdx((i) => (i + 1) % circulars.length)
                  }
                >
                  next
                </button>
              </div>
            </div>}
          </div>
        </div>

        <div
          className="cir-rht"
          onMouseEnter={() => setAnnHovered(true)}
          onMouseLeave={() => setAnnHovered(false)}
          onFocus={() => setAnnFocused(true)}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setAnnFocused(false)
          }}
        >
          <div className="home-announcement-heading">
            <h2>{announcementHeading}</h2>
            <Link className="home-announcement-explore" href="/media/announcements">
              Explore Announcements <span aria-hidden="true">→</span>
            </Link>
          </div>
          <div className="demo5">
            <ul>
              {rotatedAnnouncements.map((ann) => {
                const rawHref =
                  ann.externalUrl ||
                  (ann.slug ? `/circular/${encodeURIComponent(ann.slug)}` : '/media/circular')
                const href = toLocalDocumentViewerUrl(rawHref, ann.excerpt || ann.title)
                const ext = isExternalUrl(href)
                const download = !ext && isDocumentPath(href)
                return (
                  <li key={ann.id}>
                    {download ? (
                      <a href={href} download>
                        <p className="font-13">{ann.excerpt || ann.title}</p>
                      </a>
                    ) : ext ? (
                      <a target="_blank" href={href} rel="noopener noreferrer">
                        <p className="font-13">{ann.excerpt || ann.title}</p>
                      </a>
                    ) : (
                      <Link href={href}>
                        <p className="font-13">{ann.excerpt || ann.title}</p>
                      </Link>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
          <div className="list-group">
            {announcements.length > 1 && !reducedMotion && (
              <button
                type="button"
                className="ann-pause-btn"
                aria-label={annUserPaused ? 'Resume announcements' : 'Pause announcements'}
                aria-pressed={annUserPaused}
                onClick={() => setAnnUserPaused((value) => !value)}
              >
                {annUserPaused ? 'Resume' : 'Pause'}
              </button>
            )}
            <button type="button" aria-label="Move announcement up"
              className="list-group-item btnUp"
              onClick={() => {
                if (announcements.length > 1) setAnnIdx((i) => (i + 1) % announcements.length)
              }}
            >
              Move Up
            </button>
            <button type="button" aria-label="Move announcement down"
              className="list-group-item btnDown"
              onClick={() => {
                if (announcements.length > 1)
                  setAnnIdx((i) => (i - 1 + announcements.length) % announcements.length)
              }}
            >
              Move Down
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

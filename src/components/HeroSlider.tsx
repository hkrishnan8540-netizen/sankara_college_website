'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import type { Media } from '@/payload-types'
import { resolveMediaUrl } from '@/lib/mediaUrl'

interface Slide {
  title?: string | null
  image: number | Media
  altText?: string | null
  linkUrl?: string | null
}

interface PortalBtn {
  label: string
  icon: number | Media
  href: string
}

export function HeroSlider({
  slides,
  portalButtons,
  showPortalButtons = true,
}: {
  slides: Slide[]
  portalButtons: PortalBtn[]
  showPortalButtons?: boolean
}) {
  const [index, setIndex] = useState(0)

  useEffect(() => {
    if (slides.length <= 1) return
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % slides.length)
    }, 5000)
    return () => clearInterval(timer)
  }, [slides.length])

  if (!slides.length) return null
  const current = slides[index]
  const currentSrc = resolveMediaUrl(current.image)

  return (
    <div className="hm-slider">
      <div id="slider" className="nivoSlider">
        {currentSrc && (
          <img
            src={currentSrc}
            alt={current.altText || ''}
            className="nivo-main-image"
          />
        )}
        {slides.length > 1 && (
          <div className="nivo-directionNav">
            <a
              className="nivo-prevNav"
              onClick={(e) => {
                e.preventDefault()
                setIndex((i) => (i - 1 + slides.length) % slides.length)
              }}
            >
              Prev
            </a>
            <a
              className="nivo-nextNav"
              onClick={(e) => {
                e.preventDefault()
                setIndex((i) => (i + 1) % slides.length)
              }}
            >
              Next
            </a>
          </div>
        )}
      </div>

      {showPortalButtons && portalButtons.length > 0 && (
        <div className="row">
          <div className="cap-wid app-btns">
            {portalButtons.map((btn, idx) => {
              const iconSrc = resolveMediaUrl(btn.icon)
              return (
                <Link key={idx} href={btn.href}>
                  {iconSrc && <img src={iconSrc} alt="" />} {btn.label}
                </Link>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

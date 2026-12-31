'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import type { Media } from '@/payload-types'
import { resolveMediaUrl, toLocalDocumentViewerUrl } from '@/lib/mediaUrl'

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
  const [paused, setPaused] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)
  const [focused, setFocused] = useState(false)

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReducedMotion(preference.matches)
    update()
    preference.addEventListener('change', update)
    return () => preference.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    if (slides.length <= 1 || paused || reducedMotion || focused) return
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % slides.length)
    }, 5000)
    return () => clearInterval(timer)
  }, [slides.length, paused, reducedMotion, focused])

  if (!slides.length) return null
  const current = slides[index]
  const currentSrc = resolveMediaUrl(current.image)

  return (
    <div className="hm-slider" onFocus={() => setFocused(true)}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false) }}>
      <div id="slider" className="nivoSlider">
        {currentSrc && (() => {
          const image = <img
            src={currentSrc}
            alt={current.altText || ''}
            className="nivo-main-image"
          />
          return current.linkUrl ? (
            <Link href={toLocalDocumentViewerUrl(current.linkUrl, current.title || current.altText || 'Campus highlight')}
              aria-label={current.title || current.altText || 'Campus highlight'}>{image}</Link>
          ) : image
        })()}
        {slides.length > 1 && (
          <div className="nivo-directionNav">
            <button type="button" aria-label="Previous slide"
              className="nivo-prevNav"
              onClick={() => {
                setIndex((i) => (i - 1 + slides.length) % slides.length)
              }}
            >
              Prev
            </button>
            <button type="button" aria-label="Next slide"
              className="nivo-nextNav"
              onClick={() => {
                setIndex((i) => (i + 1) % slides.length)
              }}
            >
              Next
            </button>
          </div>
        )}
        {slides.length > 1 && !reducedMotion && (
          <button type="button" className="slider-pause" onClick={() => setPaused((value) => !value)}>
            {paused ? 'Resume slides' : 'Pause slides'}
          </button>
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

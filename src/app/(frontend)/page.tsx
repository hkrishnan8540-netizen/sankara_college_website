import React from 'react'
import Link from 'next/link'
import { getHomepageData } from '@/lib/cms'
import { resolveMediaUrl } from '@/lib/mediaUrl'
import { HeroSlider } from '@/components/HeroSlider'
import { LatestNewsCarousel } from '@/components/LatestNewsCarousel'
import { CircularAnnouncementSplit } from '@/components/CircularAnnouncementSplit'
import {
  normalizePageLayoutConfig,
  renderCustomSectionHtml,
} from '@/lib/pageLayoutConfig'
import { renderFormattedTextHtml } from '@/lib/richTextHtml'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const { homepage, websiteDesign, featuredNews, circularItems, announcementItems } =
    await getHomepageData()

  const heroSlides = homepage?.heroSlides || []
  const portalButtons = homepage?.portalButtons || []
  const quickAccessCards = homepage?.quickAccessCards || []
  const campusCards = homepage?.campusCards || []
  const welcomeImageSrc = resolveMediaUrl(homepage?.welcomeBgImage)
  const highlightImageSrc = resolveMediaUrl(homepage?.highlightImage)

  const layoutConfig = normalizePageLayoutConfig(websiteDesign?.pageLayoutConfig)
  const vis = layoutConfig.sectionVisibility

  const showHeroSlider =
    vis['home-hero'] !== undefined ? vis['home-hero'] !== false : websiteDesign?.showHeroSlider !== false
  const showPortalButtons =
    vis['home-portals'] !== undefined
      ? vis['home-portals'] !== false
      : websiteDesign?.showPortalButtons !== false
  const showQuickAccess =
    vis['home-quick'] !== undefined
      ? vis['home-quick'] !== false
      : websiteDesign?.showQuickAccess !== false
  const showWelcomeSection =
    vis['home-welcome'] !== undefined
      ? vis['home-welcome'] !== false
      : websiteDesign?.showWelcomeSection !== false
  const showHighlightBox =
    vis['home-highlight'] !== undefined
      ? vis['home-highlight'] !== false
      : websiteDesign?.showHighlightBox !== false
  const showLatestNews =
    vis['home-news'] !== undefined
      ? vis['home-news'] !== false
      : websiteDesign?.showLatestNews !== false
  const showCampusShowcase =
    vis['home-campus'] !== undefined
      ? vis['home-campus'] !== false
      : websiteDesign?.showCampusShowcase !== false
  const showCircularsSplit =
    vis['home-notices'] !== undefined
      ? vis['home-notices'] !== false
      : websiteDesign?.showCircularsSplit !== false
  const orderPreset = websiteDesign?.homeSectionOrder || 'default'

  const sectionsMap: Record<string, React.ReactNode> = {
    'home-hero': showHeroSlider ? (
      <HeroSlider
        key="home-hero"
        slides={heroSlides}
        portalButtons={portalButtons}
        showPortalButtons={showPortalButtons}
      />
    ) : null,

    'home-quick': showQuickAccess ? (
      <div key="home-quick" className="facility-hm">
        <div className="row">
          <ul>
            {quickAccessCards.map((card, idx) => {
              const iconSrc = resolveMediaUrl(card.icon)
              return (
                <li key={idx}>
                  <Link href={card.href}>
                    {iconSrc && <img src={iconSrc} alt={card.title} />}
                    <div className="fac-txt">
                      <div className="fac-title">{card.title}</div>
                      <span>{card.linkLabel || 'Read More'}</span>
                    </div>
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    ) : null,

    'home-welcome': showWelcomeSection ? (
      <div key="home-welcome" className="welcome-pad">
        <div className="fullwid">
          <div className="wel-lft" style={!showHighlightBox ? { width: '100%' } : undefined}>
            {welcomeImageSrc && <img src={welcomeImageSrc} alt="Sri Sankara Arts and Science College Welcome" />}
            <div className="wel-caption">
              <h1>
                <span>{homepage?.welcomePrefix || 'Welcome to'}</span>
                {homepage?.welcomeHeading || 'Sankara College'}
              </h1>
              <div
                className="cms-rich-paragraph"
                dangerouslySetInnerHTML={{
                  __html: renderFormattedTextHtml(homepage?.welcomeDescription),
                }}
              />
              <p>
                <Link href={homepage?.welcomeCtaHref || '/about-us/history'}>
                  {homepage?.welcomeCtaLabel || 'View More'}
                </Link>
              </p>
            </div>
          </div>

          {showHighlightBox && (
            <div className="wel-rht">
              <div className="awar-img">
                {highlightImageSrc && <img src={highlightImageSrc} alt={homepage?.highlightText || 'College Highlight'} />}
              </div>
              <p>{homepage?.highlightText}</p>
              <Link href={homepage?.highlightCtaHref || '/media/events'}>
                {homepage?.highlightCtaLabel || 'Read More'}
              </Link>
            </div>
          )}
        </div>
      </div>
    ) : null,

    'home-news': showLatestNews ? (
      <LatestNewsCarousel
        key="home-news"
        heading={homepage?.latestNewsHeading || 'Latest News & Events'}
        items={featuredNews}
      />
    ) : null,

    'home-campus': showCampusShowcase ? (
      <div key="home-campus" className="campus">
        <div className="fullwid">
          <ul>
            {campusCards.map((card, idx) => (
              <li key={idx}>
                <div className={`camp-title ${card.theme === 'maroon' ? 'pink' : ''}`}>
                  <Link href={card.href}>
                    <h2>
                      {card.titleLine1}
                      <br /> {card.titleLine2}
                    </h2>
                    <span>
                      <img src="/api/media/file/camp-arr.png" alt="" />
                    </span>
                  </Link>
                </div>
                {resolveMediaUrl(card.image) && (
                  <div className="camp-img">
                    <img src={resolveMediaUrl(card.image)} alt={`${card.titleLine1} ${card.titleLine2}`} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    ) : null,

    'home-notices': showCircularsSplit ? (
      <CircularAnnouncementSplit
        key="home-notices"
        circularHeading={homepage?.circularHeading || 'Circular'}
        announcementHeading={homepage?.announcementHeading || 'Announcement'}
        circulars={circularItems}
        announcements={announcementItems}
      />
    ) : null,
  }

  // Register custom sections added to Home Page via Dashboard "+ Add Section"
  const customHomeSections = (layoutConfig.customSections['home-main'] || []).filter(
    (cs) => cs.enabled !== false && vis[cs.id] !== false,
  )
  for (const cs of customHomeSections) {
    sectionsMap[cs.id] = (
      <div
        key={cs.id}
        className="sankara-home-custom-wrap"
        dangerouslySetInnerHTML={{
          __html: `<div class="row">${renderCustomSectionHtml(cs)}</div>`,
        }}
      />
    )
  }

  const presetKeys =
    orderPreset === 'news-first'
      ? ['home-hero', 'home-quick', 'home-news', 'home-notices', 'home-welcome', 'home-campus']
      : orderPreset === 'welcome-first'
        ? ['home-hero', 'home-welcome', 'home-quick', 'home-news', 'home-campus', 'home-notices']
        : ['home-hero', 'home-quick', 'home-welcome', 'home-news', 'home-campus', 'home-notices']

  const allDefaultKeys = [...presetKeys, ...customHomeSections.map((cs) => cs.id)]
  const savedHomeOrder = layoutConfig.sectionOrder['home-main'] || []

  const orderedKeys =
    savedHomeOrder.length > 0
      ? [
          ...savedHomeOrder.filter((k) => k in sectionsMap),
          ...allDefaultKeys.filter((k) => !savedHomeOrder.includes(k)),
        ]
      : allDefaultKeys

  return (
    <div id="primary" className="content-area">
      <main id="main" className="site-main" role="main">
        {orderedKeys.map((k) => sectionsMap[k])}
      </main>
    </div>
  )
}

import React from 'react'
import Link from 'next/link'
import { getHomepageData } from '@/lib/cms'
import { resolveMediaUrl } from '@/lib/mediaUrl'
import { HeroSlider } from '@/components/HeroSlider'
import { LatestNewsCarousel } from '@/components/LatestNewsCarousel'
import { CircularAnnouncementSplit } from '@/components/CircularAnnouncementSplit'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const { homepage, websiteDesign, featuredNews, circularItems, announcementItems } =
    await getHomepageData()

  const heroSlides = homepage?.heroSlides || []
  const portalButtons = homepage?.portalButtons || []
  const quickAccessCards = homepage?.quickAccessCards || []
  const campusCards = homepage?.campusCards || []

  const showHeroSlider = websiteDesign?.showHeroSlider !== false
  const showPortalButtons = websiteDesign?.showPortalButtons !== false
  const showQuickAccess = websiteDesign?.showQuickAccess !== false
  const showWelcomeSection = websiteDesign?.showWelcomeSection !== false
  const showHighlightBox = websiteDesign?.showHighlightBox !== false
  const showLatestNews = websiteDesign?.showLatestNews !== false
  const showCampusShowcase = websiteDesign?.showCampusShowcase !== false
  const showCircularsSplit = websiteDesign?.showCircularsSplit !== false
  const orderPreset = websiteDesign?.homeSectionOrder || 'default'

  const sectionsMap: Record<string, React.ReactNode> = {
    hero: showHeroSlider ? (
      <HeroSlider
        key="hero"
        slides={heroSlides}
        portalButtons={portalButtons}
        showPortalButtons={showPortalButtons}
      />
    ) : null,

    quickAccess: showQuickAccess ? (
      <div key="quickAccess" className="facility-hm">
        <div className="row">
          <ul>
            {quickAccessCards.map((card, idx) => {
              const iconSrc = resolveMediaUrl(card.icon)
              return (
                <li key={idx}>
                  <Link href={card.href}>
                    {iconSrc && <img src={iconSrc} alt={card.title} />}
                    <div className="fac-txt">
                      <h3>{card.title}</h3>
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

    welcome: showWelcomeSection ? (
      <div key="welcome" className="welcome-pad">
        <div className="fullwid">
          <div className="wel-lft" style={!showHighlightBox ? { width: '100%' } : undefined}>
            <img
              src={resolveMediaUrl(homepage?.welcomeBgImage, '/api/media/file/wel-img.jpg')}
              alt="Sri Sankara Arts and Science College Welcome"
            />
            <div className="wel-caption">
              <h1>
                <span>{homepage?.welcomePrefix || 'Welcome to'}</span>
                {homepage?.welcomeHeading || 'Sankara College'}
              </h1>
              <p>{homepage?.welcomeDescription}</p>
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
                <img
                  src={resolveMediaUrl(homepage?.highlightImage, '/api/media/file/awarness-img.jpg')}
                  alt={homepage?.highlightText || 'College Highlight'}
                />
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

    latestNews: showLatestNews ? (
      <LatestNewsCarousel
        key="latestNews"
        heading={homepage?.latestNewsHeading || 'Latest News & Events'}
        items={featuredNews}
      />
    ) : null,

    campus: showCampusShowcase ? (
      <div key="campus" className="campus">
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
                <div className="camp-img">
                  <img
                    src={resolveMediaUrl(card.image)}
                    alt={`${card.titleLine1} ${card.titleLine2}`}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    ) : null,

    circulars: showCircularsSplit ? (
      <CircularAnnouncementSplit
        key="circulars"
        circularHeading={homepage?.circularHeading || 'Circular'}
        announcementHeading={homepage?.announcementHeading || 'Announcement'}
        circulars={circularItems}
        announcements={announcementItems}
      />
    ) : null,
  }

  const orderedKeys =
    orderPreset === 'news-first'
      ? ['hero', 'quickAccess', 'latestNews', 'circulars', 'welcome', 'campus']
      : orderPreset === 'welcome-first'
        ? ['hero', 'welcome', 'quickAccess', 'latestNews', 'campus', 'circulars']
        : ['hero', 'quickAccess', 'welcome', 'latestNews', 'campus', 'circulars']

  return (
    <div id="primary" className="content-area">
      <main id="main" className="site-main" role="main">
        {orderedKeys.map((k) => sectionsMap[k])}
      </main>
    </div>
  )
}

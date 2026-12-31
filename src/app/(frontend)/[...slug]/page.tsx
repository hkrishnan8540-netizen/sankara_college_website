import React from 'react'
import { notFound } from 'next/navigation'
import {
  getAboutUsGlobal,
  getAcademicsPortalGlobal,
  getActivitiesPortalGlobal,
  getAdmissionsPortalGlobal,
  getCourseByPath,
  getDepartmentBySlug,
  getDepartmentsList,
  getAnnouncements,
  getGalleryAlbums,
  getMediaPortalGlobal,
  getNewsByCategory,
  getNirfIqacPortalGlobal,
  getPageByPath,
  getSiteShellData,
} from '@/lib/cms'
import {
  renderAboutApprovalsHtml,
  renderAboutCampusHtml,
  renderAboutCommitteeHtml,
  renderAboutGovernanceHtml,
  renderAboutHistoryHtml,
  renderAboutSpecialFeaturesHtml,
  renderAboutVisionHtml,
  renderAnnouncementListingHtml,
  renderAcademicsPageHtml,
  renderActivityPageHtml,
  renderAdmissionPageHtml,
  renderContactUsHtml,
  renderCourseHtml,
  renderDepartmentAboutHtml,
  renderDepartmentsIndexHtml,
  renderDepartmentStaffHtml,
  renderDepartmentSubSectionHtml,
  renderDepartmentSyllabusHtml,
  renderGalleryHtml,
  renderMediaListingHtml,
  renderMediaPortalHtml,
  renderNirfIqacPageHtml,
  renderStructuredGenericPageHtml,
} from '@/lib/sectionRenderers'
import { InnerBanner } from '@/components/InnerBanner'
import { HtmlContentViewer } from '@/components/HtmlContentViewer'
import { resolveMediaUrl, rewriteLegacyHtmlLocalLinks } from '@/lib/mediaUrl'
import { lexicalToHtmlString } from '@/lib/richTextHtml'
import {
  getCustomSectionsForRoute,
  getModuleIdForPath,
  normalizePageLayoutConfig,
  renderCustomSectionHtml,
  resolveSubPageIdForRoute,
} from '@/lib/pageLayoutConfig'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params
  const pathStr = slug.map((s) => decodeURIComponent(s)).join('/').replace(/^\/+|\/+$/g, '')
  const page = await getPageByPath(pathStr)
  return {
    title: page?.title || 'Sri Sankara Arts and Science College',
  }
}

export default async function DynamicCmsPage({
  params,
}: {
  params: Promise<{ slug: string[] }>
}) {
  const { slug } = await params
  const rawPath = slug.map((s) => decodeURIComponent(s)).join('/').replace(/^\/+|\/+$/g, '')

  const [page, { siteSettings, websiteDesign }] = await Promise.all([
    getPageByPath(rawPath),
    getSiteShellData(),
  ])

  const layoutConfig = normalizePageLayoutConfig(websiteDesign?.pageLayoutConfig)
  const moduleId = getModuleIdForPath(rawPath)
  if (moduleId && layoutConfig.pageVisibility[moduleId] === false) {
    notFound()
  }
  const subPageId = resolveSubPageIdForRoute(rawPath)
  if (layoutConfig.subPageVisibility[subPageId] === false) {
    notFound()
  }
  const extraSubPageIds: string[] = []
  const secVis = layoutConfig.sectionVisibility
  const subVis = layoutConfig.subPageVisibility

  let dynamicHtml: string | null = null

  // 1. About Us sections (all 12 pages from AboutUs global)
  if (rawPath === 'about-us' || rawPath.startsWith('about-us/')) {
    const aboutUs = await getAboutUsGlobal()
    if (rawPath === 'about-us' || rawPath === 'about-us/history') {
      dynamicHtml = renderAboutHistoryHtml(aboutUs, secVis)
    } else if (rawPath === 'about-us/vision-and-mission') {
      dynamicHtml = renderAboutVisionHtml(aboutUs, secVis)
    } else if (rawPath === 'about-us/management-commitee') {
      dynamicHtml = renderAboutCommitteeHtml(aboutUs, secVis)
    } else if (rawPath === 'about-us/the-campus') {
      dynamicHtml = renderAboutCampusHtml(aboutUs, secVis)
    } else if (rawPath === 'about-us/approvals-and-recognitions') {
      dynamicHtml = renderAboutApprovalsHtml(aboutUs, page, siteSettings, secVis)
    } else if (rawPath === 'about-us/special-features') {
      dynamicHtml = renderAboutSpecialFeaturesHtml(aboutUs, page, siteSettings, secVis)
    } else {
      const govSlug = rawPath.slice('about-us/'.length)
      dynamicHtml = renderAboutGovernanceHtml(govSlug, aboutUs, page, siteSettings, secVis)
    }
  }
  // 2. Departments index & per-department structured sections
  else if (rawPath === 'departments') {
    const depts = await getDepartmentsList()
    dynamicHtml = renderDepartmentsIndexHtml(depts, secVis, subVis)
  } else if (rawPath.startsWith('departments/')) {
    const segs = rawPath.split('/')
    const deptSlug = segs[1]
    const subSlug = segs.slice(2).join('/')
    const dept = await getDepartmentBySlug(deptSlug)
    if (dept) {
      extraSubPageIds.push(`dept-${dept.id}`)
      if (subVis[`dept-${dept.id}`] === false) {
        notFound()
      }
      if (!subSlug || subSlug === 'about-the-department' || subSlug === 'about-the-library') {
        dynamicHtml = renderDepartmentAboutHtml(dept, page, rawPath, siteSettings, secVis)
      } else if (subSlug === 'staff-details') {
        dynamicHtml = renderDepartmentStaffHtml(dept, page, rawPath, siteSettings, secVis)
      } else if (subSlug === 'syllabus' || subSlug === 'programme-syllabus') {
        dynamicHtml = renderDepartmentSyllabusHtml(dept, page, rawPath, siteSettings, secVis)
      } else {
        dynamicHtml = renderDepartmentSubSectionHtml(dept, subSlug, page, rawPath, siteSettings, secVis)
      }
    }
  }
  // 3. Courses (structured UG & PG semester accordions)
  else if (rawPath.startsWith('courses/under-graduate/') || rawPath.startsWith('courses/post-graduate/')) {
    const course = await getCourseByPath(rawPath)
    if (course) {
      extraSubPageIds.push(`course-${course.id}`)
      if (subVis[`course-${course.id}`] === false) {
        notFound()
      }
      dynamicHtml = renderCourseHtml(course, page, rawPath, siteSettings, secVis)
    }
  }
  // 4. Admissions & Online Fees Payment
  else if (
    rawPath === 'admission' ||
    rawPath === 'admission/online-admission' ||
    rawPath === 'admission/admission-procedure' ||
    rawPath === 'admission/fee-structure' ||
    rawPath === 'admission/examination-account' ||
    rawPath === 'admission/semester-account' ||
    rawPath === 'admission/download-applications' ||
    rawPath === 'admission/minutes-of-the-admission-committee-meetings' ||
    rawPath === 'online-fees-payment'
  ) {
    const ap = await getAdmissionsPortalGlobal()
    dynamicHtml = renderAdmissionPageHtml(rawPath, ap, page, siteSettings, secVis)
  }
  // 5. Activities Portal
  else if (rawPath === 'activities' || rawPath.startsWith('activities/')) {
    const ap = await getActivitiesPortalGlobal()
    dynamicHtml = renderActivityPageHtml(rawPath, ap, page, siteSettings, secVis, subVis)
  }
  // 6. Academics Portal
  else if (
    rawPath === 'academics' ||
    rawPath === 'academics/academic-calendar' ||
    rawPath === 'academics/publications' ||
    rawPath === 'academics/regulations' ||
    rawPath === 'academics/colloborative-programme'
  ) {
    const ac = await getAcademicsPortalGlobal()
    dynamicHtml = renderAcademicsPageHtml(rawPath, ac, page, siteSettings, secVis)
  }
  // 7. Media listings + Radio Enabled Learning + Archives
  else if (
    rawPath === 'media' ||
    rawPath === 'media/news' ||
    rawPath === 'media/events' ||
    rawPath === 'media/announcements' ||
    rawPath === 'media/conference-seminars'
  ) {
    if (rawPath === 'media/announcements') {
      const announcements = await getAnnouncements()
      dynamicHtml = renderAnnouncementListingHtml(announcements, page, siteSettings, secVis)
    } else {
      const cat =
        rawPath === 'media/events'
          ? 'event'
          : rawPath === 'media/conference-seminars'
            ? 'conference'
            : 'news'
      const items = await getNewsByCategory(cat)
      dynamicHtml = renderMediaListingHtml(rawPath, items, page, siteSettings, secVis)
    }
  } else if (
    rawPath === 'media/archives' ||
    rawPath === 'media/radio-enabled-learning' ||
    rawPath.startsWith('media/radio-enabled-learning/')
  ) {
    const mp = await getMediaPortalGlobal()
    dynamicHtml = renderMediaPortalHtml(rawPath, mp, page, siteSettings, secVis, subVis)
  }
  // 8. NIRF, IQAC & Mandatory Disclosure
  else if (rawPath === 'nirf' || rawPath.startsWith('nirf/')) {
    const np = await getNirfIqacPortalGlobal()
    dynamicHtml = renderNirfIqacPageHtml(rawPath, np, page, siteSettings, secVis)
  }
  // 9. Photo Gallery (from GalleryAlbums collection)
  else if (rawPath === 'gallery') {
    const albums = await getGalleryAlbums()
    dynamicHtml = renderGalleryHtml(albums, page, siteSettings, secVis)
  }
  // 10. Contact Us (from SiteSettings global)
  else if (rawPath === 'contact-us') {
    dynamicHtml = renderContactUsHtml(siteSettings, secVis)
  }

  if (!dynamicHtml && (!page || page.status === 'draft')) {
    notFound()
  }

  let finalHtml = dynamicHtml || ''
  if (!finalHtml && page) {
    if (page.useStructuredContent || (!page.contentHtml && page.richContent)) {
      finalHtml = renderStructuredGenericPageHtml(page, siteSettings)
    } else {
      const baseHtml = page.contentHtml || ''
      const richHtml = lexicalToHtmlString(page.richContent)
      if (richHtml && baseHtml.includes('<div class="depart-r">')) {
        finalHtml = baseHtml.replace('<div class="depart-r">', `${richHtml}\n</div><div class="depart-r">`).replace(/<\/div>\s*<\/div>\s*<div class="depart-r">/, '</div><div class="depart-r">')
      } else {
        finalHtml = `${richHtml}${baseHtml}`
      }
    }
  }

  const defaultBreadcrumbs = [
    { label: 'Home', href: '/' },
    { label: page?.bannerTitle || page?.title || rawPath.split('/').pop() || 'Page', href: '' },
  ]
  const bannerImg = resolveMediaUrl(siteSettings?.innerBannerImage)

  const dashboardCustomSections = getCustomSectionsForRoute(layoutConfig, rawPath, extraSubPageIds)
  const pageCustomSections = (page?.customSections || [])
    .filter((s) => s && s.enabled !== false && typeof s.title === 'string' && s.title.trim())
    .map((s, idx) => ({
      id: typeof s.id === 'string' ? s.id : `page-cs-${idx}`,
      title: s.title,
      body: s.body || '',
      style: (s.style === 'grey-box' || s.style === 'highlight-card' || s.style === 'cta-banner'
        ? s.style
        : 'standard') as 'standard' | 'grey-box' | 'highlight-card' | 'cta-banner',
      enabled: s.enabled !== false,
      imageUrl: s.image ? resolveMediaUrl(s.image) : undefined,
      ctaLabel: s.ctaLabel || undefined,
      ctaHref: s.ctaHref || undefined,
    }))

  const allCustomSectionsHtml = [...dashboardCustomSections, ...pageCustomSections]
    .map((cs) => renderCustomSectionHtml(cs))
    .join('\n')

  return (
    <div id="primary" className="content-area">
      <main id="main" className="site-main" role="main">
        {websiteDesign?.showInnerBanner !== false && (
          <InnerBanner
            title={page?.bannerTitle || page?.title || 'Sri Sankara College'}
            breadcrumbs={
              page?.breadcrumbs && page.breadcrumbs.length > 0 ? page.breadcrumbs : defaultBreadcrumbs
            }
            bannerImageUrl={bannerImg}
            showBreadcrumbs={websiteDesign?.showBreadcrumbs !== false}
          />
        )}
        {finalHtml && <HtmlContentViewer html={rewriteLegacyHtmlLocalLinks(finalHtml)} />}
        {allCustomSectionsHtml && (
          <div className="sankara-inner-custom-wrap">
            <div
              className="row"
              dangerouslySetInnerHTML={{
                __html: rewriteLegacyHtmlLocalLinks(allCustomSectionsHtml),
              }}
            />
          </div>
        )}
      </main>
    </div>
  )
}

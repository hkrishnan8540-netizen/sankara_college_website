import { getPayload } from 'payload'
import config from '@payload-config'
import { resolveMediaUrl } from './mediaUrl'

export async function getCmsPayload() {
  return getPayload({ config })
}

export async function getWebsiteDesignGlobal() {
  const payload = await getCmsPayload()
  return payload.findGlobal({ slug: 'website-design' }).catch(() => null)
}

export async function getSiteShellData() {
  const payload = await getCmsPayload()
  const [siteSettings, navigation, websiteDesign] = await Promise.all([
    payload.findGlobal({ slug: 'site-settings' }),
    payload.findGlobal({ slug: 'navigation' }),
    payload.findGlobal({ slug: 'website-design' }).catch(() => null),
  ])
  return { siteSettings, navigation, websiteDesign }
}

export async function getHomepageData() {
  const payload = await getCmsPayload()
  const [homepage, websiteDesign, newsRes, circularsRes] = await Promise.all([
    payload.findGlobal({ slug: 'homepage' }),
    payload.findGlobal({ slug: 'website-design' }).catch(() => null),
    payload.find({
      collection: 'news',
      where: { featuredOnHome: { equals: true } },
      sort: 'homeOrder',
      limit: 12,
    }),
    payload.find({
      collection: 'circulars',
      where: { showOnHome: { equals: true } },
      sort: 'sortOrder',
      limit: 20,
    }),
  ])

  const circularItems = circularsRes.docs.filter((c) => c.kind === 'circular')
  const announcementItems = circularsRes.docs.filter((c) => c.kind === 'announcement')

  const homepageNews = (homepage?.homeNewsItems || []).filter((n) => Boolean(n?.title))
  let featuredNews =
    homepageNews.length > 0
      ? homepageNews.map((n, idx) => ({
          id: idx + 1,
          title: n.title,
          slug: '',
          dateLabel: n.dateLabel || '',
          homeOrder: Number.parseInt(n.badgeNumber || String(idx + 1), 10) || idx + 1,
          customHref: n.pdfFile
            ? resolveMediaUrl(n.pdfFile)
            : n.linkHref || '/media/news',
        }))
      : newsRes.docs

  if (featuredNews.length === 0) {
    const fallbackNews = await payload.find({
      collection: 'news',
      where: { category: { equals: 'news' } },
      sort: 'sortOrder',
      limit: 10,
    })
    featuredNews = fallbackNews.docs
  }

  const homeCir = (homepage?.homeCirculars || []).filter((c) => Boolean(c?.title))
  const homeAnn = (homepage?.homeAnnouncements || []).filter((a) => Boolean(a?.title))

  const finalCirculars =
    homeCir.length > 0
      ? homeCir.map((c, idx) => ({
          id: idx + 1,
          title: c.title,
          slug: '',
          excerpt: c.excerpt || '',
          image: c.image || null,
          externalUrl: c.pdfFile ? resolveMediaUrl(c.pdfFile) : c.linkHref || '/media/circular',
        }))
      : circularItems

  const finalAnnouncements =
    homeAnn.length > 0
      ? homeAnn.map((a, idx) => ({
          id: idx + 1,
          title: a.title,
          slug: '',
          excerpt: a.title,
          externalUrl: a.pdfFile ? resolveMediaUrl(a.pdfFile) : a.linkHref || '/media/circular',
        }))
      : announcementItems

  return {
    homepage,
    websiteDesign,
    featuredNews,
    circularItems: finalCirculars,
    announcementItems: finalAnnouncements,
  }
}

export async function getPageByPath(rawPath: string) {
  const cleanPath = decodeURIComponent(rawPath).replace(/^\/+|\/+$/g, '')
  const payload = await getCmsPayload()
  const res = await payload.find({
    collection: 'pages',
    where: { path: { equals: cleanPath } },
    limit: 1,
  })
  return res.docs[0] || null
}

export async function getNewsByCategory(category: 'news' | 'event' | 'conference') {
  const payload = await getCmsPayload()
  const res = await payload.find({
    collection: 'news',
    where: { category: { equals: category } },
    sort: 'sortOrder',
    limit: 250,
  })
  return res.docs
}

export async function getNewsBySlug(rawSlug: string) {
  const cleanSlug = decodeURIComponent(rawSlug).replace(/^\/+|\/+$/g, '')
  const payload = await getCmsPayload()
  const res = await payload.find({
    collection: 'news',
    where: {
      or: [{ slug: { equals: cleanSlug } }, { slug: { equals: rawSlug } }],
    },
    limit: 1,
  })
  return res.docs[0] || null
}

export async function getCircularBySlug(rawSlug: string) {
  const cleanSlug = decodeURIComponent(rawSlug).replace(/^\/+|\/+$/g, '')
  const payload = await getCmsPayload()
  const res = await payload.find({
    collection: 'circulars',
    where: { slug: { equals: cleanSlug } },
    limit: 1,
  })
  return res.docs[0] || null
}

export async function getDepartmentsList() {
  const payload = await getCmsPayload()
  const res = await payload.find({
    collection: 'departments',
    sort: 'sortOrder',
    limit: 50,
  })
  return res.docs
}

export async function getCoursesList() {
  const payload = await getCmsPayload()
  const res = await payload.find({
    collection: 'courses',
    sort: 'sortOrder',
    limit: 100,
  })
  return res.docs
}

export async function getGalleryAlbums() {
  const payload = await getCmsPayload()
  const res = await payload.find({
    collection: 'gallery-albums',
    sort: 'sortOrder',
    limit: 20,
  })
  return res.docs
}

export async function getAboutUsGlobal() {
  const payload = await getCmsPayload()
  return payload.findGlobal({ slug: 'about-us' })
}

export async function getAdmissionsPortalGlobal() {
  const payload = await getCmsPayload()
  return payload.findGlobal({ slug: 'admissions-portal' })
}

export async function getAcademicsPortalGlobal() {
  const payload = await getCmsPayload()
  return payload.findGlobal({ slug: 'academics-portal' })
}

export async function getActivitiesPortalGlobal() {
  const payload = await getCmsPayload()
  return payload.findGlobal({ slug: 'activities-portal' })
}

export async function getMediaPortalGlobal() {
  const payload = await getCmsPayload()
  return payload.findGlobal({ slug: 'media-portal' })
}

export async function getNirfIqacPortalGlobal() {
  const payload = await getCmsPayload()
  return payload.findGlobal({ slug: 'nirf-iqac-portal' })
}

export async function getDepartmentBySlug(slug: string) {
  const clean = decodeURIComponent(slug).replace(/^\/+|\/+$/g, '')
  const payload = await getCmsPayload()
  const res = await payload.find({
    collection: 'departments',
    where: { slug: { equals: clean } },
    limit: 1,
  })
  return res.docs[0] || null
}

export async function getCourseByPath(rawPath: string) {
  const clean = decodeURIComponent(rawPath).replace(/^\/+|\/+$/g, '')
  const payload = await getCmsPayload()
  const res = await payload.find({
    collection: 'courses',
    where: { pagePath: { equals: clean } },
    limit: 1,
  })
  return res.docs[0] || null
}

export async function searchSiteContent(query: string) {
  const q = query.trim()
  if (!q) {
    return { pages: [], courses: [], departments: [], news: [], circulars: [] }
  }
  const payload = await getCmsPayload()
  const [pagesRes, coursesRes, deptsRes, newsRes, circularsRes] = await Promise.all([
    payload.find({
      collection: 'pages',
      where: {
        or: [{ title: { contains: q } }, { path: { contains: q } }, { contentHtml: { contains: q } }],
      },
      limit: 20,
    }),
    payload.find({
      collection: 'courses',
      where: {
        or: [{ title: { contains: q } }, { overviewHtml: { contains: q } }],
      },
      limit: 15,
    }),
    payload.find({
      collection: 'departments',
      where: {
        or: [{ name: { contains: q } }, { shortDescription: { contains: q } }],
      },
      limit: 15,
    }),
    payload.find({
      collection: 'news',
      where: {
        or: [{ title: { contains: q } }, { summary: { contains: q } }],
      },
      limit: 20,
    }),
    payload.find({
      collection: 'circulars',
      where: {
        or: [{ title: { contains: q } }, { excerpt: { contains: q } }],
      },
      limit: 10,
    }),
  ])

  return {
    pages: pagesRes.docs,
    courses: coursesRes.docs,
    departments: deptsRes.docs,
    news: newsRes.docs,
    circulars: circularsRes.docs,
  }
}

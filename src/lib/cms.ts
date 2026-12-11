import { getPayload } from 'payload'
import config from '@payload-config'
import { resolveMediaUrl } from './mediaUrl'

export async function getCmsPayload() {
  return getPayload({ config })
}

export async function getWebsiteDesignGlobal() {
  const payload = await getCmsPayload()
  return payload.findGlobal({ slug: 'website-design', depth: 2 }).catch(() => null)
}

export async function getSiteShellData() {
  const payload = await getCmsPayload()
  const [siteSettings, navigation, websiteDesign] = await Promise.all([
    payload.findGlobal({ slug: 'site-settings', depth: 2 }),
    payload.findGlobal({ slug: 'navigation', depth: 2 }),
    payload.findGlobal({ slug: 'website-design', depth: 2 }).catch(() => null),
  ])
  return { siteSettings, navigation, websiteDesign }
}

function resolveNewsDocHref(doc: { slug?: string | null; category?: string | null }): string {
  const slug = doc.slug ? encodeURIComponent(doc.slug) : ''
  if (doc.category === 'event') return slug ? `/sankara-events/${slug}` : '/media/events'
  if (doc.category === 'conference') return slug ? `/conference-seminar/${slug}` : '/media/conference-seminars'
  return slug ? `/sankara-news/${slug}` : '/media/news'
}

function resolveCircularDocHref(doc: {
  slug?: string | null
  attachmentFile?: unknown
  attachmentUrl?: string | null
  externalUrl?: string | null
}): string {
  if (doc.attachmentFile) {
    const u = resolveMediaUrl(doc.attachmentFile as Parameters<typeof resolveMediaUrl>[0])
    if (u) return u
  }
  if (doc.attachmentUrl) return doc.attachmentUrl
  if (doc.externalUrl) return doc.externalUrl
  return doc.slug ? `/circular/${encodeURIComponent(doc.slug)}` : '/media/circular'
}

export async function getHomepageData() {
  const payload = await getCmsPayload()
  const [homepage, websiteDesign, newsRes, circularsRes] = await Promise.all([
    payload.findGlobal({ slug: 'homepage', depth: 2 }),
    payload.findGlobal({ slug: 'website-design', depth: 2 }).catch(() => null),
    payload.find({
      collection: 'news',
      where: { featuredOnHome: { equals: true } },
      sort: 'homeOrder',
      limit: 12,
      depth: 2,
    }),
    payload.find({
      collection: 'circulars',
      where: { showOnHome: { equals: true } },
      sort: 'sortOrder',
      limit: 20,
      depth: 2,
    }),
  ])

  const circularItems = circularsRes.docs.filter((c) => c.kind === 'circular')
  const announcementItems = circularsRes.docs.filter((c) => c.kind === 'announcement')

  const homepageNews = (homepage?.homeNewsItems || []).filter(
    (n) =>
      n?.showOnHome !== false &&
      Boolean(n?.title || (n?.linkedNews && typeof n.linkedNews === 'object')),
  )
  let featuredNews =
    homepageNews.length > 0
      ? homepageNews.map((n, idx) => {
          const linked =
            n.linkedNews && typeof n.linkedNews === 'object' ? n.linkedNews : null
          return {
            id: n.id || idx + 1,
            title: n.title || linked?.title || '',
            slug: linked?.slug || '',
            dateLabel: n.dateLabel || linked?.dateLabel || '',
            homeOrder: Number.parseInt(n.badgeNumber || String(idx + 1), 10) || idx + 1,
            customHref: n.pdfFile
              ? resolveMediaUrl(n.pdfFile)
              : n.linkHref || (linked ? resolveNewsDocHref(linked) : '/media/news'),
          }
        })
      : newsRes.docs

  if (featuredNews.length === 0) {
    const fallbackNews = await payload.find({
      collection: 'news',
      where: { category: { equals: 'news' } },
      sort: 'sortOrder',
      limit: 10,
      depth: 2,
    })
    featuredNews = fallbackNews.docs
  }

  const homeCir = (homepage?.homeCirculars || []).filter(
    (c) =>
      c?.showOnHome !== false &&
      Boolean(c?.title || (c?.linkedCircular && typeof c.linkedCircular === 'object')),
  )
  const homeAnn = (homepage?.homeAnnouncements || []).filter(
    (a) =>
      a?.showOnHome !== false &&
      Boolean(a?.title || (a?.linkedCircular && typeof a.linkedCircular === 'object')),
  )

  const finalCirculars =
    homeCir.length > 0
      ? homeCir.map((c, idx) => {
          const linked =
            c.linkedCircular && typeof c.linkedCircular === 'object' ? c.linkedCircular : null
          return {
            id: c.id || idx + 1,
            title: c.title || linked?.title || '',
            slug: linked?.slug || '',
            excerpt: c.excerpt || linked?.excerpt || '',
            image: c.image || linked?.image || null,
            externalUrl: c.pdfFile
              ? resolveMediaUrl(c.pdfFile)
              : c.linkHref || (linked ? resolveCircularDocHref(linked) : '/media/circular'),
          }
        })
      : circularItems

  const finalAnnouncements =
    homeAnn.length > 0
      ? homeAnn.map((a, idx) => {
          const linked =
            a.linkedCircular && typeof a.linkedCircular === 'object' ? a.linkedCircular : null
          const title = a.title || linked?.title || ''
          return {
            id: a.id || idx + 1,
            title,
            slug: linked?.slug || '',
            excerpt: title,
            externalUrl: a.pdfFile
              ? resolveMediaUrl(a.pdfFile)
              : a.linkHref || (linked ? resolveCircularDocHref(linked) : '/media/circular'),
          }
        })
      : announcementItems

  const highlightLinked =
    homepage?.highlightLinkedNews && typeof homepage.highlightLinkedNews === 'object'
      ? homepage.highlightLinkedNews
      : null
  const resolvedHomepage = highlightLinked
    ? {
        ...homepage,
        highlightText: homepage.highlightText || highlightLinked.title,
        highlightImage: homepage.highlightImage || highlightLinked.featuredImage,
        highlightCtaHref: homepage.highlightCtaHref || resolveNewsDocHref(highlightLinked),
      }
    : homepage

  return {
    homepage: resolvedHomepage,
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
    depth: 2,
  })
  return res.docs
}

export async function getAnnouncements() {
  const payload = await getCmsPayload()
  const res = await payload.find({
    collection: 'circulars',
    where: { kind: { equals: 'announcement' } },
    sort: 'sortOrder',
    limit: 250,
    depth: 2,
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
    depth: 2,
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
    depth: 2,
  })
  return res.docs[0] || null
}

export async function getDepartmentsList() {
  const payload = await getCmsPayload()
  const res = await payload.find({
    collection: 'departments',
    sort: 'sortOrder',
    limit: 50,
    depth: 2,
  })
  return res.docs
}

export async function getCoursesList() {
  const payload = await getCmsPayload()
  const res = await payload.find({
    collection: 'courses',
    sort: 'sortOrder',
    limit: 100,
    depth: 2,
  })
  return res.docs
}

export async function getGalleryAlbums() {
  const payload = await getCmsPayload()
  const res = await payload.find({
    collection: 'gallery-albums',
    sort: 'sortOrder',
    limit: 20,
    depth: 2,
  })
  return res.docs
}

export async function getAboutUsGlobal() {
  const payload = await getCmsPayload()
  return payload.findGlobal({ slug: 'about-us', depth: 2 })
}

export async function getAdmissionsPortalGlobal() {
  const payload = await getCmsPayload()
  return payload.findGlobal({ slug: 'admissions-portal', depth: 2 })
}

export async function getAcademicsPortalGlobal() {
  const payload = await getCmsPayload()
  return payload.findGlobal({ slug: 'academics-portal', depth: 2 })
}

export async function getActivitiesPortalGlobal() {
  const payload = await getCmsPayload()
  return payload.findGlobal({ slug: 'activities-portal', depth: 2 })
}

export async function getMediaPortalGlobal() {
  const payload = await getCmsPayload()
  return payload.findGlobal({ slug: 'media-portal', depth: 2 })
}

export async function getNirfIqacPortalGlobal() {
  const payload = await getCmsPayload()
  return payload.findGlobal({ slug: 'nirf-iqac-portal', depth: 2 })
}

export async function getDepartmentBySlug(slug: string) {
  const clean = decodeURIComponent(slug).replace(/^\/+|\/+$/g, '')
  const payload = await getCmsPayload()
  const res = await payload.find({
    collection: 'departments',
    where: { slug: { equals: clean } },
    limit: 1,
    depth: 2,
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
    depth: 2,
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


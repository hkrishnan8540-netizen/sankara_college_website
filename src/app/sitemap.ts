import type { MetadataRoute } from 'next'
import { getCmsPayload } from '@/lib/cms'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const payload = await getCmsPayload()
  const [siteSettings, pagesRes, deptsRes, coursesRes, newsRes, circularsRes] = await Promise.all([
    payload.findGlobal({ slug: 'site-settings' }),
    payload.find({
      collection: 'pages',
      where: { status: { not_equals: 'draft' } },
      limit: 1000,
    }),
    payload.find({ collection: 'departments', limit: 100 }),
    payload.find({ collection: 'courses', limit: 200 }),
    payload.find({ collection: 'news', limit: 500 }),
    payload.find({ collection: 'circulars', limit: 200 }),
  ])

  const rawBase =
    siteSettings?.siteBaseUrl || process.env.NEXT_PUBLIC_SITE_URL || 'http://127.0.0.1:3005'
  const baseUrl = rawBase.replace(/\/+$/, '')

  const urlSet = new Set<string>([
    '',
    '/about-us/history',
    '/departments',
    '/gallery',
    '/contact-us',
    '/media/announcements',
  ])

  for (const p of pagesRes.docs) {
    if (p.path) urlSet.add(`/${p.path.replace(/^\/+|\/+$/g, '')}`)
  }
  for (const d of deptsRes.docs) {
    if (d.slug) {
      urlSet.add(`/departments/${d.slug}`)
      urlSet.add(`/departments/${d.slug}/staff-details`)
      urlSet.add(`/departments/${d.slug}/syllabus`)
      for (const s of d.deptSubSections || []) {
        if (s.subSlug) urlSet.add(`/departments/${d.slug}/${s.subSlug}`)
      }
    }
  }
  for (const c of coursesRes.docs) {
    if (c.pagePath) urlSet.add(`/${c.pagePath.replace(/^\/+|\/+$/g, '')}`)
  }
  for (const n of newsRes.docs) {
    if (!n.slug) continue
    const prefix =
      n.category === 'event'
        ? '/sankara-events/'
        : n.category === 'conference'
          ? '/conference-seminar/'
          : '/sankara-news/'
    urlSet.add(`${prefix}${encodeURIComponent(n.slug)}`)
  }
  for (const c of circularsRes.docs) {
    if (c.slug) urlSet.add(`/circular/${encodeURIComponent(c.slug)}`)
  }

  const now = new Date()
  return Array.from(urlSet).map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: now,
  }))
}

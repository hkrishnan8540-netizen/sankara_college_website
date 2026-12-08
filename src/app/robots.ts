import type { MetadataRoute } from 'next'
import { getCmsPayload } from '@/lib/cms'

export const dynamic = 'force-dynamic'

export default async function robots(): Promise<MetadataRoute.Robots> {
  const payload = await getCmsPayload()
  const siteSettings = await payload.findGlobal({ slug: 'site-settings' })
  const rawBase =
    siteSettings?.siteBaseUrl || process.env.NEXT_PUBLIC_SITE_URL || 'http://127.0.0.1:3005'
  const baseUrl = rawBase.replace(/\/+$/, '')

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin/', '/api/'],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  }
}

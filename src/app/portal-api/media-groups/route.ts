import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

export const dynamic = 'force-dynamic'

export interface MediaGroupMeta {
  id: string
  label: string
  count: number
}

export interface GroupedMediaItem {
  id: number | string
  filename: string
  url: string
  alt: string
  width?: number | null
  height?: number | null
  filesize?: number | null
  mimeType: string
  group: string
  groupLabel: string
}

const GROUP_ORDER: { id: string; label: string }[] = [
  { id: 'staff', label: 'Staff & Faculty Photos' },
  { id: 'management', label: 'Patrons & Management Committee' },
  { id: 'banners', label: 'Hero Banners & Homepage' },
  { id: 'campus', label: 'Campus, Blocks & Departments' },
  { id: 'gallery', label: 'Gallery Photos' },
  { id: 'news', label: 'News, Events & Circulars' },
  { id: 'icons', label: 'Logos, Badges & Icons' },
  { id: 'documents', label: 'PDFs & Documents' },
  { id: 'other', label: 'Other Images' },
]

const GROUP_LABELS: Record<string, string> = Object.fromEntries(
  GROUP_ORDER.map((g) => [g.id, g.label]),
)

function extractId(ref: unknown): number | string | null {
  if (typeof ref === 'number' || typeof ref === 'string') return ref
  if (ref && typeof ref === 'object' && 'id' in ref) {
    const v = (ref as { id?: unknown }).id
    if (typeof v === 'number' || typeof v === 'string') return v
  }
  return null
}

function addRef(set: Set<string>, ref: unknown) {
  const id = extractId(ref)
  if (id !== null && id !== '') set.add(String(id))
}

function isIconFilename(filename: string): boolean {
  const f = filename.toLowerCase()
  return (
    f.includes('-ico.') ||
    f.includes('logo') ||
    f.includes('naac') ||
    f.includes('iso-') ||
    f.includes('favicon') ||
    f.includes('camp-arr') ||
    f.includes('gallery-search') ||
    f.includes('pagination-') ||
    f.includes('arrow') ||
    f.includes('quick') ||
    f.includes('ftr-')
  )
}

export async function GET(req: Request) {
  try {
    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers: req.headers })
    if (!user) {
      return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 })
    }

    const url = new URL(req.url)
    const onlyImages = url.searchParams.get('type') === 'images'
    const filterGroup = (url.searchParams.get('group') || '').trim()
    const q = (url.searchParams.get('q') || '').trim().toLowerCase()

    const [
      mediaRes,
      deptsRes,
      galleryRes,
      newsRes,
      circularsRes,
      aboutUs,
      homepage,
      siteSettings,
      admissionsPortal,
    ] = await Promise.all([
      payload.find({ collection: 'media', limit: 2000, depth: 0, sort: '-updatedAt' }),
      payload.find({ collection: 'departments', limit: 100, depth: 0 }),
      payload.find({ collection: 'gallery-albums', limit: 50, depth: 0 }),
      payload.find({ collection: 'news', limit: 500, depth: 0 }),
      payload.find({ collection: 'circulars', limit: 200, depth: 0 }),
      payload.findGlobal({ slug: 'about-us', depth: 0 }).catch(() => null),
      payload.findGlobal({ slug: 'homepage', depth: 0 }).catch(() => null),
      payload.findGlobal({ slug: 'site-settings', depth: 0 }).catch(() => null),
      payload.findGlobal({ slug: 'admissions-portal', depth: 0 }).catch(() => null),
    ])

    const staffIds = new Set<string>()
    const managementIds = new Set<string>()
    const bannerIds = new Set<string>()
    const campusIds = new Set<string>()
    const galleryIds = new Set<string>()
    const newsIds = new Set<string>()
    const iconIds = new Set<string>()

    // 1. Departments: Staff photos, Icons, About images
    for (const d of deptsRes.docs) {
      addRef(iconIds, d.icon)
      addRef(campusIds, d.aboutImage)
      for (const s of d.staffMembers || []) {
        addRef(staffIds, s.photo)
      }
    }

    // 2. About Us: Patrons & Committee vs Campus & Blocks
    if (aboutUs) {
      for (const p of aboutUs.patronCards || []) addRef(managementIds, p.image)
      for (const m of aboutUs.committeeMembers || []) addRef(managementIds, m.photo)
      addRef(campusIds, aboutUs.genesisImage)
      addRef(campusIds, aboutUs.collectorThumb)
      addRef(campusIds, aboutUs.collectorFull)
      for (const v of aboutUs.visionPillars || []) addRef(campusIds, v.image)
      for (const c of aboutUs.campusBlocks || []) addRef(campusIds, c.image)
      for (const img of aboutUs.inaugurationImages || []) {
        addRef(campusIds, img.thumbImage)
        addRef(campusIds, img.fullImage)
      }
    }

    // 3. Homepage
    if (homepage) {
      for (const s of homepage.heroSlides || []) addRef(bannerIds, s.image)
      for (const p of homepage.portalButtons || []) addRef(iconIds, p.icon)
      for (const qCard of homepage.quickAccessCards || []) addRef(iconIds, qCard.icon)
      addRef(bannerIds, homepage.welcomeBgImage)
      addRef(bannerIds, homepage.highlightImage)
      for (const c of homepage.campusCards || []) addRef(bannerIds, c.image)
      for (const cir of homepage.homeCirculars || []) addRef(newsIds, cir.image)
    }

    // 4. Site Settings
    if (siteSettings) {
      addRef(iconIds, siteSettings.logo)
      addRef(iconIds, siteSettings.naacBadge)
      addRef(iconIds, siteSettings.isoBadge)
      addRef(iconIds, siteSettings.favicon)
      addRef(iconIds, siteSettings.radioWidgetImage)
      addRef(bannerIds, siteSettings.innerBannerImage)
      for (const a of siteSettings.acharyaPortraits || []) addRef(iconIds, a.image)
      for (const sf of siteSettings.sidebarFacilities || []) addRef(campusIds, sf.image)
      for (const sl of siteSettings.socialLinks || []) addRef(iconIds, sl.icon)
    }

    // 5. Admissions fee schedule image
    if (admissionsPortal) {
      addRef(campusIds, admissionsPortal.feeStructureImage)
    }

    // 6. Gallery Albums
    for (const album of galleryRes.docs) {
      for (const photo of album.photos || []) addRef(galleryIds, photo.image)
    }

    // 7. News & Circulars
    for (const n of newsRes.docs) addRef(newsIds, n.featuredImage)
    for (const c of circularsRes.docs) addRef(newsIds, c.image)

    const items: GroupedMediaItem[] = []
    const groupCounts: Record<string, number> = {}

    for (const doc of mediaRes.docs) {
      const idStr = String(doc.id)
      const mimeType = doc.mimeType || ''
      const isImage = mimeType.startsWith('image/')
      if (onlyImages && !isImage) continue

      const filename = doc.filename || `media-${doc.id}`
      const urlStr = doc.url || `/api/media/file/${encodeURIComponent(filename)}`

      let group = 'other'
      if (!isImage) group = 'documents'
      else if (staffIds.has(idStr)) group = 'staff'
      else if (managementIds.has(idStr)) group = 'management'
      else if (bannerIds.has(idStr)) group = 'banners'
      else if (iconIds.has(idStr)) group = 'icons'
      else if (newsIds.has(idStr)) group = 'news'
      else if (galleryIds.has(idStr)) group = 'gallery'
      else if (campusIds.has(idStr)) group = 'campus'
      else if (isIconFilename(filename)) group = 'icons'

      groupCounts[group] = (groupCounts[group] || 0) + 1

      if (filterGroup && filterGroup !== 'all' && group !== filterGroup) continue
      if (
        q &&
        !filename.toLowerCase().includes(q) &&
        !(doc.alt || '').toLowerCase().includes(q) &&
        !(GROUP_LABELS[group] || '').toLowerCase().includes(q)
      ) {
        continue
      }

      items.push({
        id: doc.id,
        filename,
        url: urlStr,
        alt: doc.alt || filename,
        width: doc.width,
        height: doc.height,
        filesize: doc.filesize,
        mimeType,
        group,
        groupLabel: GROUP_LABELS[group] || 'Other Images',
      })
    }

    const groups: MediaGroupMeta[] = GROUP_ORDER
      .filter((g) => (groupCounts[g.id] || 0) > 0)
      .map((g) => ({
        id: g.id,
        label: g.label,
        count: groupCounts[g.id] || 0,
      }))

    return NextResponse.json({
      ok: true,
      total: mediaRes.docs.length,
      filteredTotal: items.length,
      groups,
      items,
    })
  } catch (err) {
    console.error('Failed to group media items:', err)
    return NextResponse.json({ ok: false, error: 'Failed to load grouped media' }, { status: 500 })
  }
}

import fs from 'node:fs'
import path from 'node:path'
import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'

const ALLOWED_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg', '.ico'])

const MIME_BY_EXT: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
}

interface SystemAssetInfo {
  filename: string
  relativeUrl: string
  folder: string
  group: string
  groupLabel: string
  size: number
}

const SYSTEM_GROUP_ORDER: { id: string; label: string }[] = [
  { id: 'banners', label: 'Banners & Campus Photos' },
  { id: 'logos', label: 'Logos, Badges & Acharyas' },
  { id: 'icons', label: 'Icons & Arrows' },
  { id: 'ui', label: 'UI & Gallery Overlays' },
  { id: 'other', label: 'Other Assets' },
]

function classifySystemAsset(filename: string): { id: string; label: string } {
  const f = filename.toLowerCase()
  if (
    f.includes('fancybox') ||
    f.includes('blank.') ||
    f.includes('sprite') ||
    f.includes('overlay') ||
    f.includes('loading')
  ) {
    return { id: 'ui', label: 'UI & Gallery Overlays' }
  }
  if (
    f.includes('logo') ||
    f.includes('naac') ||
    f.includes('iso') ||
    f.includes('favicon') ||
    f.includes('swamiji') ||
    f.includes('patron') ||
    f.includes('ftr-')
  ) {
    return { id: 'logos', label: 'Logos, Badges & Acharyas' }
  }
  if (
    f.includes('banner') ||
    f.includes('campus') ||
    f.includes('inaug') ||
    f.includes('dept-car') ||
    f.includes('facility') ||
    f.includes('awarness') ||
    f.includes('live-stream') ||
    f.includes('wel-')
  ) {
    return { id: 'banners', label: 'Banners & Campus Photos' }
  }
  if (
    f.includes('-ico') ||
    f.includes('arr') ||
    f.includes('arrow') ||
    f.includes('brdcrm') ||
    f.includes('bullet') ||
    f.includes('feedback') ||
    f.includes('search') ||
    f.includes('cal-')
  ) {
    return { id: 'icons', label: 'Icons & Arrows' }
  }
  return { id: 'other', label: 'Other Assets' }
}

function collectAssets(dir: string, assetsRoot: string, out: SystemAssetInfo[]) {
  if (!fs.existsSync(dir)) return
  const entries = fs.readdirSync(dir, { withFileTypes: true })
  for (const entry of entries) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      collectAssets(full, assetsRoot, out)
    } else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase()
      if (!ALLOWED_EXTS.has(ext)) continue
      const rel = path.relative(assetsRoot, full).split(path.sep).join('/')
      const stat = fs.statSync(full)
      const cls = classifySystemAsset(entry.name)
      out.push({
        filename: entry.name,
        relativeUrl: `/assets/${rel}`,
        folder: path.dirname(rel) === '.' ? 'assets' : path.dirname(rel),
        group: cls.id,
        groupLabel: cls.label,
        size: stat.size,
      })
    }
  }
}

export async function GET(req: Request) {
  try {
    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers: req.headers })
    if (!user) {
      return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 })
    }

    const url = new URL(req.url)
    const q = (url.searchParams.get('q') || '').trim().toLowerCase()
    const assetsRoot = path.resolve(process.cwd(), 'public', 'assets')

    const all: SystemAssetInfo[] = []
    collectAssets(assetsRoot, assetsRoot, all)
    all.sort((a, b) => a.filename.localeCompare(b.filename))

    const filtered = q
      ? all.filter(
          (item) =>
            item.filename.toLowerCase().includes(q) ||
            item.relativeUrl.toLowerCase().includes(q),
        )
      : all

    const counts: Record<string, number> = {}
    for (const item of filtered) {
      counts[item.group] = (counts[item.group] || 0) + 1
    }
    const groups = SYSTEM_GROUP_ORDER
      .filter((g) => (counts[g.id] || 0) > 0)
      .map((g) => ({
        id: g.id,
        label: g.label,
        count: counts[g.id] || 0,
      }))

    return NextResponse.json({
      ok: true,
      total: filtered.length,
      groups,
      images: filtered,
    })
  } catch (err) {
    console.error('Failed to list system images:', err)
    return NextResponse.json({ ok: false, error: 'Failed to list system images' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers: req.headers })
    if (!user) {
      return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const relativeUrl = String(body?.relativeUrl || '').trim()
    if (!relativeUrl.startsWith('/assets/')) {
      return NextResponse.json({ ok: false, error: 'Invalid system asset path' }, { status: 400 })
    }

    const publicRoot = path.resolve(process.cwd(), 'public')
    const assetsRoot = path.resolve(publicRoot, 'assets')
    const relFromPublic = relativeUrl.replace(/^\/+/, '')
    const fullPath = path.resolve(publicRoot, relFromPublic)

    if (!fullPath.startsWith(assetsRoot + path.sep) || !fs.existsSync(fullPath)) {
      return NextResponse.json({ ok: false, error: 'System image not found' }, { status: 404 })
    }

    const ext = path.extname(fullPath).toLowerCase()
    if (!ALLOWED_EXTS.has(ext)) {
      return NextResponse.json({ ok: false, error: 'Unsupported image type' }, { status: 400 })
    }

    const filename = path.basename(fullPath)
    const existing = await payload.find({
      collection: 'media',
      where: { filename: { equals: filename } },
      limit: 1,
    })

    if (existing.docs[0]) {
      const doc = existing.docs[0]
      return NextResponse.json({
        ok: true,
        doc: {
          id: doc.id,
          url: doc.url,
          filename: doc.filename,
          alt: doc.alt,
          width: doc.width,
          height: doc.height,
        },
      })
    }

    const buffer = fs.readFileSync(fullPath)
    const mimetype = MIME_BY_EXT[ext] || 'image/png'
    const alt = filename.replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ').trim() || 'System Image'

    const created = await payload.create({
      collection: 'media',
      data: { alt },
      file: {
        data: buffer,
        mimetype,
        name: filename,
        size: buffer.length,
      },
    })

    return NextResponse.json({
      ok: true,
      doc: {
        id: created.id,
        url: created.url,
        filename: created.filename,
        alt: created.alt,
        width: created.width,
        height: created.height,
      },
    })
  } catch (err) {
    console.error('Failed to import system image:', err)
    return NextResponse.json({ ok: false, error: 'Failed to select system image' }, { status: 500 })
  }
}

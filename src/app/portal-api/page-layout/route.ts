import { revalidatePath } from 'next/cache'
import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import {
  HOME_SECTION_VISIBILITY_FIELD_MAP,
  normalizePageLayoutConfig,
} from '@/lib/pageLayoutConfig'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  try {
    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers: req.headers })
    if (!user) {
      return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 })
    }

    const design = await payload.findGlobal({ slug: 'website-design', depth: 0 })
    const layout = normalizePageLayoutConfig(design?.pageLayoutConfig)

    // Keep Home Page checkboxes synchronized with WebsiteDesign boolean flags.
    for (const [sectionId, fieldName] of Object.entries(HOME_SECTION_VISIBILITY_FIELD_MAP)) {
      const flagVal = (design as unknown as Record<string, unknown>)?.[fieldName]
      if (typeof flagVal === 'boolean' && layout.sectionVisibility[sectionId] === undefined) {
        layout.sectionVisibility[sectionId] = flagVal
      }
    }

    return NextResponse.json({ ok: true, layout })
  } catch (err) {
    console.error('Failed to fetch page layout config:', err)
    return NextResponse.json({ ok: false, error: 'Failed to load page layout' }, { status: 500 })
  }
}

export async function PATCH(req: Request) {
  try {
    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers: req.headers })
    if (!user) {
      return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 })
    }

    const body = await req.json()
    const target = body?.target as 'page' | 'subPage' | 'section' | undefined
    const id = typeof body?.id === 'string' ? body.id.trim() : ''
    const visible = typeof body?.visible === 'boolean' ? body.visible : undefined

    if (!target || !id || visible === undefined) {
      return NextResponse.json({ ok: false, error: 'Invalid toggle payload' }, { status: 400 })
    }

    const design = await payload.findGlobal({ slug: 'website-design', depth: 0 })
    const current = normalizePageLayoutConfig(design?.pageLayoutConfig)

    if (target === 'page') {
      current.pageVisibility = { ...current.pageVisibility, [id]: visible }
    } else if (target === 'subPage') {
      current.subPageVisibility = { ...current.subPageVisibility, [id]: visible }
    } else {
      current.sectionVisibility = { ...current.sectionVisibility, [id]: visible }
      // Keep custom section enabled flag in sync if it belongs to a custom section
      for (const [spId, list] of Object.entries(current.customSections)) {
        if (list.some((item) => item.id === id)) {
          current.customSections[spId] = list.map((item) =>
            item.id === id ? { ...item, enabled: visible } : item,
          )
        }
      }
    }

    const updateData: Record<string, unknown> = {
      pageLayoutConfig: current,
    }
    if (target === 'section' && HOME_SECTION_VISIBILITY_FIELD_MAP[id]) {
      updateData[HOME_SECTION_VISIBILITY_FIELD_MAP[id]] = visible
    }

    await payload.updateGlobal({
      slug: 'website-design',
      data: updateData,
    })

    try {
      revalidatePath('/', 'layout')
    } catch {
      // Ignore revalidation errors in non-request contexts
    }

    return NextResponse.json({ ok: true, layout: current })
  } catch (err) {
    console.error('Failed to toggle section visibility:', err)
    return NextResponse.json({ ok: false, error: 'Failed to toggle visibility' }, { status: 500 })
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
    const cleanLayout = normalizePageLayoutConfig(body?.layout)

    // Sync Home Page section visibility checkboxes to WebsiteDesign boolean fields too
    const updateData: Record<string, unknown> = {
      pageLayoutConfig: cleanLayout,
    }
    for (const [sectionId, fieldName] of Object.entries(HOME_SECTION_VISIBILITY_FIELD_MAP)) {
      if (typeof cleanLayout.sectionVisibility[sectionId] === 'boolean') {
        updateData[fieldName] = cleanLayout.sectionVisibility[sectionId]
      }
    }

    await payload.updateGlobal({
      slug: 'website-design',
      data: updateData,
    })

    try {
      revalidatePath('/', 'layout')
    } catch {
      // Ignore revalidation errors in non-request contexts
    }

    return NextResponse.json({ ok: true, layout: cleanLayout })
  } catch (err) {
    console.error('Failed to save page layout config:', err)
    return NextResponse.json({ ok: false, error: 'Failed to save page layout' }, { status: 500 })
  }
}

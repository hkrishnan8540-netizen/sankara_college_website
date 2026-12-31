import { renderFormattedBlockHtml } from '@/lib/richTextHtml'

export type CustomSectionStyle = 'standard' | 'grey-box' | 'highlight-card' | 'cta-banner'

export interface CustomSectionItem {
  id: string
  title: string
  body: string
  style: CustomSectionStyle
  enabled: boolean
  imageUrl?: string
  ctaLabel?: string
  ctaHref?: string
  targetPath?: string
}

export interface PageLayoutConfig {
  /** Ordered list of top-level page module IDs shown in dashboard & synced to top nav */
  pageOrder: string[]
  /** Map of page module ID -> boolean (false = hidden) */
  pageVisibility: Record<string, boolean>
  /** Map of page module ID -> ordered list of sub-page IDs */
  subPageOrder: Record<string, string[]>
  /** Map of sub-page ID -> boolean (false = hidden) */
  subPageVisibility: Record<string, boolean>
  /** Map of sub-page ID -> ordered list of section IDs (built-in + custom IDs) */
  sectionOrder: Record<string, string[]>
  /** Map of section ID -> boolean (false = hidden) */
  sectionVisibility: Record<string, boolean>
  /** Map of sub-page ID -> custom sections created via "+ Add Section" */
  customSections: Record<string, CustomSectionItem[]>
}

export const EMPTY_PAGE_LAYOUT_CONFIG: PageLayoutConfig = {
  pageOrder: [],
  pageVisibility: {},
  subPageOrder: {},
  subPageVisibility: {},
  sectionOrder: {},
  sectionVisibility: {},
  customSections: {},
}

/**
 * Maps Dashboard Home Page section IDs to WebsiteDesign global boolean visibility fields.
 */
export const HOME_SECTION_VISIBILITY_FIELD_MAP: Record<string, string> = {
  'home-hero': 'showHeroSlider',
  'home-portals': 'showPortalButtons',
  'home-quick': 'showQuickAccess',
  'home-welcome': 'showWelcomeSection',
  'home-highlight': 'showHighlightBox',
  'home-news': 'showLatestNews',
  'home-campus': 'showCampusShowcase',
  'home-notices': 'showCircularsSplit',
}

/**
 * Maps Dashboard Home Page section IDs to the render block keys in `src/app/(frontend)/page.tsx`.
 */
export const HOME_SECTION_RENDER_KEY_MAP: Record<string, string> = {
  'home-hero': 'hero',
  'home-quick': 'quickAccess',
  'home-welcome': 'welcome',
  'home-news': 'latestNews',
  'home-campus': 'campus',
  'home-notices': 'circulars',
}

/**
 * Maps top-level Dashboard module IDs to primary URL prefixes for SiteHeader / inner page visibility sync.
 */
export const MODULE_ROUTE_PREFIX_MAP: Record<string, string[]> = {
  home: ['/'],
  'about-us': ['/about-us'],
  departments: ['/departments'],
  courses: ['/courses'],
  admission: ['/admission', '/online-fees-payment'],
  activities: ['/activities'],
  academics: ['/academics'],
  media: ['/media'],
  nirf: ['/nirf'],
  gallery: ['/gallery'],
  contact: ['/contact-us'],
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return Boolean(val) && typeof val === 'object' && !Array.isArray(val)
}

function sanitizeStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return []
  const seen = new Set<string>()
  const out: string[] = []
  for (const item of val) {
    if (typeof item === 'string' && item.trim() && !seen.has(item.trim())) {
      const clean = item.trim().slice(0, 180)
      seen.add(clean)
      out.push(clean)
    }
  }
  return out
}

function sanitizeBoolMap(val: unknown): Record<string, boolean> {
  if (!isPlainObject(val)) return {}
  const out: Record<string, boolean> = {}
  for (const [k, v] of Object.entries(val)) {
    if (typeof v === 'boolean' && k.trim()) {
      out[k.trim().slice(0, 180)] = v
    }
  }
  return out
}

function sanitizeOrderMap(val: unknown): Record<string, string[]> {
  if (!isPlainObject(val)) return {}
  const out: Record<string, string[]> = {}
  for (const [k, v] of Object.entries(val)) {
    if (k.trim()) {
      out[k.trim().slice(0, 180)] = sanitizeStringArray(v)
    }
  }
  return out
}

function sanitizeStyle(val: unknown): CustomSectionStyle {
  if (val === 'grey-box' || val === 'highlight-card' || val === 'cta-banner') return val
  return 'standard'
}

export function sanitizeSafeHref(val: unknown): string {
  if (typeof val !== 'string') return ''
  const trimmed = val.trim()
  if (!trimmed) return ''
  if (/^(javascript|data|vbscript):/i.test(trimmed)) return ''
  if (
    trimmed.startsWith('/') ||
    trimmed.startsWith('#') ||
    /^https?:\/\//i.test(trimmed) ||
    /^mailto:/i.test(trimmed) ||
    /^tel:/i.test(trimmed)
  ) {
    return trimmed.slice(0, 500)
  }
  return ''
}

function sanitizeCustomSectionsMap(val: unknown): Record<string, CustomSectionItem[]> {
  if (!isPlainObject(val)) return {}
  const out: Record<string, CustomSectionItem[]> = {}
  for (const [subPageId, list] of Object.entries(val)) {
    if (!subPageId.trim() || !Array.isArray(list)) continue
    const cleanList: CustomSectionItem[] = []
    for (const item of list) {
      if (!isPlainObject(item)) continue
      const id =
        typeof item.id === 'string' && item.id.trim()
          ? item.id.trim().slice(0, 180)
          : `custom-${Date.now()}-${cleanList.length}`
      const title = typeof item.title === 'string' ? item.title.trim().slice(0, 240) : ''
      if (!title) continue
      const body = typeof item.body === 'string' ? item.body.slice(0, 20000) : ''
      const imageUrl = sanitizeSafeHref(item.imageUrl)
      const ctaLabel = typeof item.ctaLabel === 'string' ? item.ctaLabel.trim().slice(0, 80) : ''
      const ctaHref = sanitizeSafeHref(item.ctaHref)
      const targetPath =
        typeof item.targetPath === 'string' && item.targetPath.trim().startsWith('/')
          ? item.targetPath.trim().slice(0, 300)
          : ''
      cleanList.push({
        id,
        title,
        body,
        style: sanitizeStyle(item.style),
        enabled: item.enabled !== false,
        ...(imageUrl ? { imageUrl } : {}),
        ...(ctaLabel ? { ctaLabel } : {}),
        ...(ctaHref ? { ctaHref } : {}),
        ...(targetPath ? { targetPath } : {}),
      })
    }
    out[subPageId.trim().slice(0, 180)] = cleanList
  }
  return out
}

export function normalizePageLayoutConfig(raw: unknown): PageLayoutConfig {
  if (!raw) {
    return {
      pageOrder: [],
      pageVisibility: {},
      subPageOrder: {},
      subPageVisibility: {},
      sectionOrder: {},
      sectionVisibility: {},
      customSections: {},
    }
  }
  let parsed = raw
  if (typeof raw === 'string') {
    try {
      parsed = JSON.parse(raw)
    } catch {
      return { ...EMPTY_PAGE_LAYOUT_CONFIG }
    }
  }
  if (!isPlainObject(parsed)) {
    return { ...EMPTY_PAGE_LAYOUT_CONFIG }
  }
  return {
    pageOrder: sanitizeStringArray(parsed.pageOrder),
    pageVisibility: sanitizeBoolMap(parsed.pageVisibility),
    subPageOrder: sanitizeOrderMap(parsed.subPageOrder),
    subPageVisibility: sanitizeBoolMap(parsed.subPageVisibility),
    sectionOrder: sanitizeOrderMap(parsed.sectionOrder),
    sectionVisibility: sanitizeBoolMap(parsed.sectionVisibility),
    customSections: sanitizeCustomSectionsMap(parsed.customSections),
  }
}

export function orderByIds<T extends { id: string }>(items: T[], orderIds?: string[]): T[] {
  if (!orderIds || orderIds.length === 0) return items
  const rank = new Map<string, number>()
  orderIds.forEach((id, idx) => rank.set(id, idx))
  return [...items].sort((a, b) => {
    const ra = rank.has(a.id) ? (rank.get(a.id) as number) : Number.MAX_SAFE_INTEGER
    const rb = rank.has(b.id) ? (rank.get(b.id) as number) : Number.MAX_SAFE_INTEGER
    if (ra !== rb) return ra - rb
    return 0
  })
}

export function getModuleIdForPath(rawPath: string): string | null {
  const path = `/${rawPath.replace(/^\/+|\/+$/g, '')}`
  if (path === '/') return 'home'
  for (const [moduleId, prefixes] of Object.entries(MODULE_ROUTE_PREFIX_MAP)) {
    if (moduleId === 'home') continue
    if (prefixes.some((p) => path === p || path.startsWith(`${p}/`))) {
      return moduleId
    }
  }
  return null
}

/**
 * Matches a public route path (without leading/trailing slashes) to the Dashboard subPageId
 * so sections added or toggled in the Dashboard appear immediately on the matching live page.
 */
export function resolveSubPageIdForRoute(rawPath: string): string {
  const clean = rawPath.replace(/^\/+|\/+$/g, '')
  if (!clean) return 'home-main'

  const exactMap: Record<string, string> = {
    'about-us': 'about-history',
    'about-us/history': 'about-history',
    'about-us/vision-and-mission': 'about-vision',
    'about-us/management-commitee': 'about-committee',
    'about-us/the-campus': 'about-campus',
    'about-us/approvals-and-recognitions': 'about-approvals',
    'about-us/special-features': 'about-special',
    departments: 'dept-index',
    'admission/online-admission': 'adm-online',
    admission: 'adm-online',
    'admission/admission-procedure': 'adm-proc',
    'admission/fee-structure': 'adm-fee',
    'admission/examination-account': 'adm-accounts',
    'admission/semester-account': 'adm-accounts',
    'admission/download-applications': 'adm-downloads',
    'admission/minutes-of-the-admission-committee-meetings': 'adm-minutes',
    'online-fees-payment': 'adm-gateway',
    activities: 'act-overview',
    'academics/academic-calendar': 'ac-cal',
    'academics/publications': 'ac-pub',
    'academics/regulations': 'ac-reg',
    'academics/colloborative-programme': 'ac-col',
    'media/news': 'med-news',
    'media/events': 'med-events',
    'media/announcements': 'med-cir',
    'media/conference-seminars': 'med-conf',
    'media/radio-enabled-learning': 'med-radio-ov',
    'media/archives': 'med-archives',
    nirf: 'nirf-core',
    'nirf/college': 'nirf-core',
    'nirf/over-all': 'nirf-core',
    'nirf/aicte': 'nirf-core',
    'nirf/nisp': 'nirf-core',
    'nirf/online-grievance-redressal-mechanism': 'nirf-core',
    gallery: 'gal-page',
    'contact-us': 'contact-page',
  }

  if (exactMap[clean]) return exactMap[clean]
  if (clean.startsWith('about-us/')) return `gov-${clean.slice('about-us/'.length)}`
  if (clean.startsWith('activities/')) return `act-${clean}`
  if (clean.startsWith('media/radio-enabled-learning/')) {
    return `radio-${clean.slice('media/radio-enabled-learning/'.length)}`
  }
  if (
    clean.startsWith('nirf/mandatory-disclosure') ||
    clean === 'nirf/minutes-of-the-grievance-committee'
  ) {
    return `mand-${clean}`
  }
  if (clean.startsWith('nirf/')) return `iqac-${clean}`
  return `page-${clean.replace(/\//g, '--')}`
}

export function isSectionShown(
  visibility: Record<string, boolean> | undefined | null,
  sectionId: string,
): boolean {
  if (!visibility) return true
  return visibility[sectionId] !== false
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/**
 * Returns enabled custom sections matching a public route path (either by explicit targetPath or subPageId).
 */
export function getCustomSectionsForRoute(
  config: PageLayoutConfig,
  rawPath: string,
  extraSubPageIds: string[] = [],
): CustomSectionItem[] {
  const clean = rawPath.replace(/^\/+|\/+$/g, '')
  const normalizedPath = clean ? `/${clean}` : '/'
  const resolvedId = resolveSubPageIdForRoute(clean)
  const candidateIds = new Set<string>([resolvedId, ...extraSubPageIds])

  const found: { item: CustomSectionItem; subPageId: string }[] = []
  const seen = new Set<string>()

  for (const [subPageId, list] of Object.entries(config.customSections)) {
    for (const item of list) {
      if (seen.has(item.id)) continue
      const itemPath = item.targetPath ? item.targetPath.replace(/\/+$/, '') || '/' : ''
      const matchesPath = Boolean(itemPath && itemPath === normalizedPath)
      const matchesId = candidateIds.has(subPageId)
      if (!matchesPath && !matchesId) continue
      const isVisible =
        item.enabled !== false && config.sectionVisibility[item.id] !== false
      if (!isVisible) continue
      seen.add(item.id)
      found.push({ item, subPageId })
    }
  }

  if (found.length <= 1) return found.map((f) => f.item)

  const orderList = config.sectionOrder[found[0].subPageId] || config.sectionOrder[resolvedId] || []
  if (orderList.length === 0) return found.map((f) => f.item)
  const rank = new Map<string, number>()
  orderList.forEach((id, idx) => rank.set(id, idx))
  return [...found]
    .sort((a, b) => {
      const ra = rank.has(a.item.id) ? (rank.get(a.item.id) as number) : Number.MAX_SAFE_INTEGER
      const rb = rank.has(b.item.id) ? (rank.get(b.item.id) as number) : Number.MAX_SAFE_INTEGER
      return ra - rb
    })
    .map((f) => f.item)
}

/**
 * Renders a custom added section as safe HTML matching the existing website CSS theme.
 */
export function renderCustomSectionHtml(section: CustomSectionItem): string {
  const titleHtml = `<h2>${escapeHtml(section.title)}</h2>`
  const paragraphs = renderFormattedBlockHtml(section.body)

  const imgUrl = sanitizeSafeHref(section.imageUrl)
  const imgHtml = imgUrl
    ? `<div class="sankara-custom-sec-img"><img src="${escapeHtml(imgUrl)}" alt="${escapeHtml(section.title)}" /></div>`
    : ''

  const ctaHref = sanitizeSafeHref(section.ctaHref)
  const ctaHtml =
    ctaHref && section.ctaLabel
      ? `<p class="sankara-custom-sec-cta"><a href="${escapeHtml(ctaHref)}" class="sankara-custom-btn"${
          /^https?:\/\//i.test(ctaHref) ? ' target="_blank" rel="noopener noreferrer"' : ''
        }>${escapeHtml(section.ctaLabel)}</a></p>`
      : ''

  const styleClass =
    section.style === 'grey-box'
      ? 'grey-box sankara-custom-section is-grey-box'
      : section.style === 'highlight-card'
        ? 'sankara-custom-section is-highlight-card'
        : section.style === 'cta-banner'
          ? 'sankara-custom-section is-cta-banner'
          : 'sankara-custom-section is-standard'

  return `<section class="${styleClass}" data-custom-section-id="${escapeHtml(section.id)}">
  ${titleHtml}
  ${imgHtml}
  ${paragraphs}
  ${ctaHtml}
</section>`
}

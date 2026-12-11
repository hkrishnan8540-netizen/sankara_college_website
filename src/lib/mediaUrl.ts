import type { Media } from '@/payload-types'

const DOC_EXT_RE = /\.(pdf|docx?|pptx?|xlsx?|rtf|csv)$/i

/**
 * Normalizes any URL or CMS path so legacy sankaracollege.edu.in asset/page links resolve locally.
 */
export function normalizeLocalSiteUrl(rawUrl: string | null | undefined, fallback = ''): string {
  if (!rawUrl || typeof rawUrl !== 'string') return fallback
  let val = rawUrl.trim()
  if (!val) return fallback

  // Clean accidental glued label after file extension (e.g. NIRF-22.pdf%20NIRF%20College)
  const gluedDocMatch = val.match(
    /^((?:https?:\/\/[^/]+)?\/[^?#]+\.(?:pdf|docx?|pptx?|xlsx?|rtf|csv))(?:%20|\s)+.*$/i,
  )
  if (gluedDocMatch) {
    val = gluedDocMatch[1]
  }

  // Rewrite reference website wp-content/uploads URLs -> local /wp-uploads/...
  val = val.replace(
    /^https?:\/\/(?:www\.)?sankaracollege\.edu\.in\/wp-content\/uploads\//i,
    '/wp-uploads/',
  )
  val = val.replace(/^\/wp-content\/uploads\//i, '/wp-uploads/')

  // Rewrite reference website page URLs (excluding external hosts) -> local relative route
  val = val.replace(/^https?:\/\/(?:www\.)?sankaracollege\.edu\.in\/?/i, '/')

  if (val === 'http://' || val === 'https://') return fallback
  return val || fallback
}

/**
 * Returns true if the URL points to a document (PDF, Word, Excel, PowerPoint, RTF, CSV).
 */
export function isDocumentPath(url: string | null | undefined): boolean {
  if (!url || typeof url !== 'string') return false
  const clean = url.split('?')[0].split('#')[0].trim()
  return DOC_EXT_RE.test(clean)
}

/**
 * Returns true if the URL targets an external origin outside our own website.
 */
export function isExternalHttpUrl(url: string | null | undefined): boolean {
  if (!url || typeof url !== 'string') return false
  const clean = normalizeLocalSiteUrl(url)
  return /^https?:\/\//i.test(clean)
}

/**
 * Resolves local document links to their original website path so the browser can
 * download the file directly instead of navigating to a document viewer page.
 */
export function toLocalDocumentViewerUrl(rawUrl: string | null | undefined, _title?: string): string {
  const normalized = normalizeLocalSiteUrl(rawUrl)
  if (!normalized || normalized === '#') return normalized || '#'
  if (normalized.startsWith('/view-document')) {
    try {
      const file = new URL(normalized, 'https://local.invalid').searchParams.get('file')
      if (file) return normalizeLocalSiteUrl(file)
    } catch {
      return normalized
    }
    return normalized
  }

  const cleanNoQuery = normalized.split('?')[0].split('#')[0]
  if (normalized.startsWith('/') && DOC_EXT_RE.test(cleanNoQuery)) return normalized

  return normalized
}

/**
 * Rewrites legacy raw HTML strings so every embedded image, page link, and PDF/Word/Doc link
 * resolves through this website instead of the external reference site.
 */
export function rewriteLegacyHtmlLocalLinks(html: string): string {
  if (!html) return ''

  let out = html
    .replace(/https?:\/\/(?:www\.)?sankaracollege\.edu\.in\/wp-content\/uploads\//gi, '/wp-uploads/')
    .replace(/\/wp-content\/uploads\//gi, '/wp-uploads/')
    .replace(
      /(href\s*=\s*["'])https?:\/\/(?:www\.)?sankaracollege\.edu\.in\/([^"']*)/gi,
      '$1/$2',
    )
    .replace(
      /(href\s*=\s*["'])\/\/([^"']*sankaracollege\.edu\.in\/[^"']*)/gi,
      '$1/wp-uploads/',
    )

  // Clean glued trailing text in document links
  out = out.replace(
    /(href\s*=\s*["'])(\/(?:wp-uploads|api\/media\/file|assets)\/[^"']+\.(?:pdf|docx?|pptx?|xlsx?|rtf|csv))(?:%20|\s)[^"']*(["'])/gi,
    '$1$2$3',
  )

  // Keep local document anchors on the file path and ask the browser to download them.
  out = out.replace(/<a\b([^>]*?)href=(["'])([^"']+)\2([^>]*)>/gi, (full, before, quote, href, after) => {
    const normalized = normalizeLocalSiteUrl(href)
    const cleanNoQuery = normalized.split('?')[0].split('#')[0]
    if (!normalized.startsWith('/') || !DOC_EXT_RE.test(cleanNoQuery)) {
      if (normalized !== href) {
        return `<a${before}href=${quote}${normalized}${quote}${after}>`
      }
      return full
    }
    const downloadHref = toLocalDocumentViewerUrl(normalized)
    let attrs = `${before}href=${quote}${downloadHref}${quote}${after}`
    attrs = attrs.replace(/\s+download(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))?/gi, '')
    attrs = attrs.replace(/\s+target\s*=\s*(?:"_blank"|'_blank'|_blank)/gi, '')
    return `<a${attrs} download>`
  })

  return out
}

/**
 * Resolves a Payload upload field value (Media object, ID, or fallback) to its CMS-served URL.
 */
export function resolveMediaUrl(
  mediaVal: number | Media | string | null | undefined,
  fallback = '',
): string {
  if (!mediaVal) return normalizeLocalSiteUrl(fallback)
  if (typeof mediaVal === 'string') return normalizeLocalSiteUrl(mediaVal, fallback)
  if (typeof mediaVal === 'object') {
    if (mediaVal.url) return normalizeLocalSiteUrl(String(mediaVal.url))
    if (mediaVal.filename) return `/api/media/file/${encodeURIComponent(mediaVal.filename)}`
  }
  return normalizeLocalSiteUrl(fallback)
}

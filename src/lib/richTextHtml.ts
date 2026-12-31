import { convertLexicalToHTML } from '@payloadcms/richtext-lexical/html'
import type { SerializedEditorState } from 'lexical'
import { rewriteLegacyHtmlLocalLinks } from '@/lib/mediaUrl'

interface MaybeLexicalRoot {
  root?: {
    children?: { type?: string; children?: unknown[] }[]
  }
}

/**
 * Converts a non-empty Payload Lexical editor JSON object into inner HTML, or returns ''.
 */
export function lexicalToHtmlString(content: unknown): string {
  if (!content || typeof content !== 'object') return ''
  const root = (content as MaybeLexicalRoot).root
  if (!root || !Array.isArray(root.children) || root.children.length === 0) return ''
  if (
    root.children.length === 1 &&
    root.children[0]?.type === 'paragraph' &&
    (!Array.isArray(root.children[0]?.children) || root.children[0].children.length === 0)
  ) {
    return ''
  }

  try {
    const html = convertLexicalToHTML({
      data: content as SerializedEditorState,
      disableContainer: true,
    })
    return html ? `<div class="cms-lexical-content">${rewriteLegacyHtmlLocalLinks(html)}</div>` : ''
  } catch {
    return ''
  }
}

const ALLOWED_TAGS = new Set([
  'p', 'br', 'b', 'strong', 'i', 'em', 'u', 's', 'strike', 'sub', 'sup',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'ul', 'ol', 'li', 'blockquote', 'hr', 'div', 'span', 'font', 'a',
])

const ALLOWED_STYLE_PROPS = new Set([
  'color', 'background-color', 'text-align', 'font-size', 'font-weight',
  'font-style', 'text-decoration', 'margin-left', 'padding-left',
])

export function hasRichHtmlTags(input?: string | null): boolean {
  if (!input) return false
  return /<\s*(?:p|br|b|strong|i|em|u|s|strike|sub|sup|h[1-6]|ul|ol|li|blockquote|hr|div|span|font|a)[\s/>]/i.test(
    input,
  )
}

function escapeHtmlEntities(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function sanitizeInlineStyle(rawStyle: string): string {
  const safeRules: string[] = []
  for (const part of rawStyle.split(';')) {
    const colon = part.indexOf(':')
    if (colon === -1) continue
    const prop = part.slice(0, colon).trim().toLowerCase()
    const val = part.slice(colon + 1).trim()
    if (!ALLOWED_STYLE_PROPS.has(prop)) continue
    if (/expression|javascript:|url\s*\(|import|behavior/i.test(val)) continue
    if (!/^[a-z0-9#%.,()\s-]+$/i.test(val)) continue
    safeRules.push(`${prop}: ${val}`)
  }
  return safeRules.join('; ')
}

function sanitizeHrefAttr(raw: string): string {
  const val = raw.trim()
  if (/^(javascript|data|vbscript):/i.test(val)) return ''
  if (
    val.startsWith('/') ||
    val.startsWith('#') ||
    /^https?:\/\//i.test(val) ||
    /^mailto:/i.test(val) ||
    /^tel:/i.test(val)
  ) {
    return val
  }
  return ''
}

/**
 * Strips scripts, iframes, event handlers, and unsafe URLs/styles while preserving
 * safe WYSIWYG formatting HTML created by the admin Rich Paragraph Editor.
 */
export function sanitizeRichTextHtml(raw?: string | null): string {
  if (!raw) return ''
  let html = String(raw)
  // Remove dangerous block tags and their inner contents
  html = html.replace(/<\s*(script|style|iframe|object|embed|svg|math)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, '')
  html = html.replace(/<\s*(script|style|iframe|object|embed|svg|math)[^>]*\/?\s*>/gi, '')
  // Sanitize remaining tags
  html = html.replace(/<\/?([a-zA-Z0-9-]+)([^>]*)>/g, (full, tagName: string, attrs: string) => {
    const tag = tagName.toLowerCase()
    if (!ALLOWED_TAGS.has(tag)) return ''
    if (full.startsWith('</')) return `</${tag}>`
    const isSelfClosing = tag === 'br' || tag === 'hr'
    const safeAttrs: string[] = []

    const attrRegex = /([a-zA-Z_:][a-zA-Z0-9_.:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g
    let match: RegExpExecArray | null
    while ((match = attrRegex.exec(attrs)) !== null) {
      const name = match[1].toLowerCase()
      const value = match[2] ?? match[3] ?? match[4] ?? ''
      if (name.startsWith('on')) continue
      if (name === 'style') {
        const cleanStyle = sanitizeInlineStyle(value)
        if (cleanStyle) safeAttrs.push(`style="${escapeHtmlEntities(cleanStyle)}"`)
      } else if (tag === 'a' && name === 'href') {
        const cleanHref = sanitizeHrefAttr(value)
        if (cleanHref) safeAttrs.push(`href="${escapeHtmlEntities(cleanHref)}"`)
      } else if (tag === 'a' && name === 'target' && value === '_blank') {
        safeAttrs.push('target="_blank" rel="noopener noreferrer"')
      } else if (tag === 'font' && name === 'color' && /^[#a-z0-9(),.\s]+$/i.test(value)) {
        safeAttrs.push(`color="${escapeHtmlEntities(value)}"`)
      } else if (tag === 'font' && name === 'size' && /^[1-7]$/.test(value)) {
        safeAttrs.push(`size="${value}"`)
      } else if (name === 'class' && /^[a-z0-9_\-\s]+$/i.test(value)) {
        safeAttrs.push(`class="${escapeHtmlEntities(value)}"`)
      }
    }

    const attrStr = safeAttrs.length > 0 ? ` ${safeAttrs.join(' ')}` : ''
    return isSelfClosing ? `<${tag}${attrStr} />` : `<${tag}${attrStr}>`
  })
  return rewriteLegacyHtmlLocalLinks(html)
}

/**
 * Renders inline formatted text (either sanitized WYSIWYG HTML or escaped plain text with <br />).
 */
export function renderFormattedTextHtml(input?: string | null): string {
  if (!input) return ''
  if (hasRichHtmlTags(input)) {
    return sanitizeRichTextHtml(input)
  }
  return escapeHtmlEntities(input).replace(/\r?\n/g, '<br />')
}

/**
 * Renders block paragraph/passage content: preserves rich WYSIWYG HTML blocks,
 * or wraps plain-text double-newline paragraphs cleanly in <p> tags.
 */
export function renderFormattedBlockHtml(input?: string | null): string {
  if (!input) return ''
  const trimmed = String(input).trim()
  if (!trimmed) return ''
  if (hasRichHtmlTags(trimmed)) {
    const clean = sanitizeRichTextHtml(trimmed)
    return `<div class="cms-rich-paragraph">${clean}</div>`
  }
  return trimmed
    .split(/\r?\n\r?\n+/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${escapeHtmlEntities(p).replace(/\r?\n/g, '<br />')}</p>`)
    .join('\n')
}

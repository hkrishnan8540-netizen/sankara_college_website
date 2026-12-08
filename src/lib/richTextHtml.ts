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

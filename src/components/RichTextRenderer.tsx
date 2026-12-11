import React from 'react'
import Link from 'next/link'
import { isDocumentPath, toLocalDocumentViewerUrl } from '@/lib/mediaUrl'

interface LexicalNode {
  type?: string
  tag?: string
  text?: string
  format?: number
  listType?: string
  url?: string
  fields?: { url?: string; newTab?: boolean }
  children?: LexicalNode[]
}

function renderInlineText(node: LexicalNode, key: number) {
  let el: React.ReactNode = node.text || ''
  const fmt = node.format || 0
  if (fmt & 1) el = <strong key={`b-${key}`}>{el}</strong>
  if (fmt & 2) el = <em key={`i-${key}`}>{el}</em>
  if (fmt & 8) el = <u key={`u-${key}`}>{el}</u>
  if (fmt & 16) el = <code key={`c-${key}`}>{el}</code>
  return <React.Fragment key={key}>{el}</React.Fragment>
}

function renderNode(node: LexicalNode, key: number): React.ReactNode {
  if (!node) return null
  if (node.type === 'text') return renderInlineText(node, key)
  if (node.type === 'linebreak') return <br key={key} />

  const children = (node.children || []).map((c, idx) => renderNode(c, idx))

  switch (node.type) {
    case 'root':
      return <>{children}</>
    case 'paragraph':
      return <p key={key}>{children}</p>
    case 'heading': {
      const Tag = (node.tag || 'h2') as 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'
      return <Tag key={key}>{children}</Tag>
    }
    case 'list':
      return node.listType === 'number' ? (
        <ol key={key} style={{ paddingLeft: '22px', marginBottom: '16px' }}>
          {children}
        </ol>
      ) : (
        <ul key={key} className="bullets" style={{ paddingLeft: '22px', marginBottom: '16px' }}>
          {children}
        </ul>
      )
    case 'listitem':
      return <li key={key}>{children}</li>
    case 'quote':
      return (
        <blockquote
          key={key}
          style={{
            borderLeft: '4px solid #5f0030',
            paddingLeft: '16px',
            margin: '16px 0',
            fontStyle: 'italic',
          }}
        >
          {children}
        </blockquote>
      )
    case 'link': {
      const url = toLocalDocumentViewerUrl(node.fields?.url || node.url || '#')
      if (url.startsWith('/') && isDocumentPath(url)) {
        return <a key={key} href={url} download>{children}</a>
      }
      if (url.startsWith('/')) {
        return (
          <Link key={key} href={url}>
            {children}
          </Link>
        )
      }
      return (
        <a key={key} href={url} target="_blank" rel="noopener noreferrer">
          {children}
        </a>
      )
    }
    default:
      return <div key={key}>{children}</div>
  }
}

export function RichTextRenderer({ content }: { content: unknown }) {
  if (!content || typeof content !== 'object') return null
  const root = (content as { root?: LexicalNode }).root
  if (!root || !Array.isArray(root.children) || root.children.length === 0) return null
  // Skip if only a single empty paragraph
  if (
    root.children.length === 1 &&
    root.children[0].type === 'paragraph' &&
    (!root.children[0].children || root.children[0].children.length === 0)
  ) {
    return null
  }
  return <div className="cms-lexical-content">{renderNode(root, 0)}</div>
}

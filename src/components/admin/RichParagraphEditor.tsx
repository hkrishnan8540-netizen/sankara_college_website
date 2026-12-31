'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useField } from '@payloadcms/ui'
import type { TextareaFieldClientComponent } from 'payload'
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Code2,
  Eye,
  Indent,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Outdent,
  Quote,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Underline,
  Undo2,
  Unlink,
} from 'lucide-react'
import { InlineLoader, LoadingOverlay } from './loading'

export interface RichParagraphEditorProps {
  value: string
  onChange: (nextHtml: string) => void
  placeholder?: string
  minHeight?: number
  label?: string
  description?: string
  required?: boolean
  readOnly?: boolean
  isLoading?: boolean
  loadingLabel?: string
  id?: string
}

function normalizeInitialHtml(raw: string): string {
  if (!raw) return ''
  if (/<\s*(?:p|br|b|strong|i|em|u|s|strike|sub|sup|h[1-6]|ul|ol|li|blockquote|hr|div|span|font|a)[\s/>]/i.test(raw)) {
    return raw
  }
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\r?\n/g, '<br>')
}

/**
 * Full WYSIWYG text editor compatible with plain-text or HTML textarea storage.
 * Provides rich formatting controls (Headings, Bold, Italic, Underline, Strike,
 * Font Size, Text & Highlight Colors, Alignment, Lists, Indent, Quotes, Links,
 * Divider, Undo/Redo, Clear Formatting, and Visual / HTML Source toggle).
 */
export function RichParagraphEditor({
  value,
  onChange,
  placeholder = 'Write your paragraph or passage here...',
  minHeight = 140,
  label,
  description,
  required,
  readOnly = false,
  isLoading = false,
  loadingLabel = 'Saving...',
  id,
}: RichParagraphEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null)
  const lastEmittedRef = useRef<string>(value || '')
  const [sourceMode, setSourceMode] = useState(false)
  const [isFocused, setIsFocused] = useState(false)
  const [textColor, setTextColor] = useState('#142c4d')
  const [bgColor, setBgColor] = useState('#fef08a')

  // Sync external value changes (e.g. initial load / reset) into contentEditable without resetting caret while typing
  useEffect(() => {
    if (sourceMode) return
    const el = editorRef.current
    if (!el) return
    const incoming = value || ''
    if (incoming === lastEmittedRef.current) return
    el.innerHTML = normalizeInitialHtml(incoming)
    lastEmittedRef.current = incoming
  }, [value, sourceMode])

  // Populate editor when switching back from HTML source mode
  useEffect(() => {
    if (!sourceMode && editorRef.current) {
      editorRef.current.innerHTML = normalizeInitialHtml(value || '')
      lastEmittedRef.current = value || ''
    }
  }, [sourceMode]) // eslint-disable-line react-hooks/exhaustive-deps

  const emitChange = useCallback(() => {
    const el = editorRef.current
    if (!el) return
    let html = el.innerHTML
    // Treat empty placeholder-only markup as ''
    const plain = el.textContent?.trim() || ''
    if (!plain && !/<(?:img|hr)\b/i.test(html)) {
      html = ''
    }
    lastEmittedRef.current = html
    onChange(html)
  }, [onChange])

  const exec = useCallback(
    (command: string, cmdValue?: string) => {
      if (readOnly || sourceMode) return
      const el = editorRef.current
      if (!el) return
      el.focus()
      try {
        document.execCommand('styleWithCSS', false, 'true')
      } catch {
        // Older engines ignore styleWithCSS
      }
      document.execCommand(command, false, cmdValue)
      emitChange()
    },
    [emitChange, readOnly, sourceMode],
  )

  const handleInsertLink = useCallback(() => {
    if (readOnly || sourceMode) return
    const url = window.prompt('Enter link URL (e.g. /about-us or https://...):', 'https://')
    if (!url || !url.trim()) return
    const clean = url.trim()
    if (/^(javascript|data|vbscript):/i.test(clean)) return
    exec('createLink', clean)
  }, [exec, readOnly, sourceMode])

  const handleFormatBlock = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const tag = e.target.value
    if (!tag) return
    exec('formatBlock', tag)
  }

  const handleFontSize = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const sz = e.target.value
    if (!sz) return
    exec('fontSize', sz)
    e.target.value = ''
  }

  const plainCharCount = (value || '')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .trim().length

  return (
    <div className={`sankara-rte-field${isFocused ? ' is-focused' : ''}${readOnly ? ' is-readonly' : ''}`}>
      {label && (
        <div className="sankara-rte-label-row">
          <label htmlFor={id} className="sankara-rte-label">
            {label}
            {required && <span className="sankara-rte-required"> *</span>}
          </label>
          <span className="sankara-rte-count">
            {isLoading ? <InlineLoader size="xs" label={loadingLabel} /> : `${plainCharCount} chars`}
          </span>
        </div>
      )}

      <LoadingOverlay active={isLoading} label={loadingLabel}>
      <div className="sankara-rte-shell">
        <div className="sankara-rte-toolbar" role="toolbar" aria-label="Text formatting toolbar">
          <select
            className="sankara-rte-select"
            defaultValue="P"
            disabled={sourceMode || readOnly}
            aria-label="Text style"
            onChange={handleFormatBlock}
          >
            <option value="P">Normal</option>
            <option value="H2">Heading 2</option>
            <option value="H3">Heading 3</option>
            <option value="H4">Heading 4</option>
            <option value="H5">Heading 5</option>
            <option value="BLOCKQUOTE">Quote</option>
          </select>

          <select
            className="sankara-rte-select sankara-rte-select-sm"
            defaultValue=""
            disabled={sourceMode || readOnly}
            aria-label="Font size"
            onChange={handleFontSize}
          >
            <option value="" disabled>
              Size
            </option>
            <option value="2">Small</option>
            <option value="3">Normal</option>
            <option value="4">Large</option>
            <option value="5">XL</option>
            <option value="6">XXL</option>
          </select>

          <span className="sankara-rte-sep" />

          <button type="button" className="sankara-rte-btn" title="Bold (Ctrl+B)" disabled={sourceMode || readOnly} onMouseDown={(e) => { e.preventDefault(); exec('bold') }}>
            <Bold size={14} />
          </button>
          <button type="button" className="sankara-rte-btn" title="Italic (Ctrl+I)" disabled={sourceMode || readOnly} onMouseDown={(e) => { e.preventDefault(); exec('italic') }}>
            <Italic size={14} />
          </button>
          <button type="button" className="sankara-rte-btn" title="Underline (Ctrl+U)" disabled={sourceMode || readOnly} onMouseDown={(e) => { e.preventDefault(); exec('underline') }}>
            <Underline size={14} />
          </button>
          <button type="button" className="sankara-rte-btn" title="Strikethrough" disabled={sourceMode || readOnly} onMouseDown={(e) => { e.preventDefault(); exec('strikeThrough') }}>
            <Strikethrough size={14} />
          </button>

          <span className="sankara-rte-sep" />

          <label className="sankara-rte-color" title="Text Color">
            <span className="sankara-rte-color-a" style={{ borderBottomColor: textColor }}>
              A
            </span>
            <input
              type="color"
              value={textColor}
              disabled={sourceMode || readOnly}
              onChange={(e) => {
                setTextColor(e.target.value)
                exec('foreColor', e.target.value)
              }}
            />
          </label>
          <label className="sankara-rte-color" title="Highlight Color">
            <span className="sankara-rte-color-hl" style={{ backgroundColor: bgColor }}>
              H
            </span>
            <input
              type="color"
              value={bgColor}
              disabled={sourceMode || readOnly}
              onChange={(e) => {
                setBgColor(e.target.value)
                exec('hiliteColor', e.target.value)
              }}
            />
          </label>

          <span className="sankara-rte-sep" />

          <button type="button" className="sankara-rte-btn" title="Align Left" disabled={sourceMode || readOnly} onMouseDown={(e) => { e.preventDefault(); exec('justifyLeft') }}>
            <AlignLeft size={14} />
          </button>
          <button type="button" className="sankara-rte-btn" title="Align Center" disabled={sourceMode || readOnly} onMouseDown={(e) => { e.preventDefault(); exec('justifyCenter') }}>
            <AlignCenter size={14} />
          </button>
          <button type="button" className="sankara-rte-btn" title="Align Right" disabled={sourceMode || readOnly} onMouseDown={(e) => { e.preventDefault(); exec('justifyRight') }}>
            <AlignRight size={14} />
          </button>
          <button type="button" className="sankara-rte-btn" title="Justify" disabled={sourceMode || readOnly} onMouseDown={(e) => { e.preventDefault(); exec('justifyFull') }}>
            <AlignJustify size={14} />
          </button>

          <span className="sankara-rte-sep" />

          <button type="button" className="sankara-rte-btn" title="Bullet List" disabled={sourceMode || readOnly} onMouseDown={(e) => { e.preventDefault(); exec('insertUnorderedList') }}>
            <List size={14} />
          </button>
          <button type="button" className="sankara-rte-btn" title="Numbered List" disabled={sourceMode || readOnly} onMouseDown={(e) => { e.preventDefault(); exec('insertOrderedList') }}>
            <ListOrdered size={14} />
          </button>
          <button type="button" className="sankara-rte-btn" title="Outdent" disabled={sourceMode || readOnly} onMouseDown={(e) => { e.preventDefault(); exec('outdent') }}>
            <Outdent size={14} />
          </button>
          <button type="button" className="sankara-rte-btn" title="Indent" disabled={sourceMode || readOnly} onMouseDown={(e) => { e.preventDefault(); exec('indent') }}>
            <Indent size={14} />
          </button>
          <button type="button" className="sankara-rte-btn" title="Quote" disabled={sourceMode || readOnly} onMouseDown={(e) => { e.preventDefault(); exec('formatBlock', 'BLOCKQUOTE') }}>
            <Quote size={14} />
          </button>

          <span className="sankara-rte-sep" />

          <button type="button" className="sankara-rte-btn" title="Insert Link" disabled={sourceMode || readOnly} onMouseDown={(e) => { e.preventDefault(); handleInsertLink() }}>
            <Link2 size={14} />
          </button>
          <button type="button" className="sankara-rte-btn" title="Remove Link" disabled={sourceMode || readOnly} onMouseDown={(e) => { e.preventDefault(); exec('unlink') }}>
            <Unlink size={14} />
          </button>
          <button type="button" className="sankara-rte-btn" title="Divider Line" disabled={sourceMode || readOnly} onMouseDown={(e) => { e.preventDefault(); exec('insertHorizontalRule') }}>
            <Minus size={14} />
          </button>

          <span className="sankara-rte-sep" />

          <button type="button" className="sankara-rte-btn" title="Undo" disabled={sourceMode || readOnly} onMouseDown={(e) => { e.preventDefault(); exec('undo') }}>
            <Undo2 size={14} />
          </button>
          <button type="button" className="sankara-rte-btn" title="Redo" disabled={sourceMode || readOnly} onMouseDown={(e) => { e.preventDefault(); exec('redo') }}>
            <Redo2 size={14} />
          </button>
          <button type="button" className="sankara-rte-btn" title="Clear Formatting" disabled={sourceMode || readOnly} onMouseDown={(e) => { e.preventDefault(); exec('removeFormat') }}>
            <RemoveFormatting size={14} />
          </button>

          <button
            type="button"
            className={`sankara-rte-btn sankara-rte-source-btn${sourceMode ? ' is-active' : ''}`}
            title={sourceMode ? 'Switch to Visual Editor' : 'Switch to HTML Source'}
            onClick={() => setSourceMode((prev) => !prev)}
          >
            {sourceMode ? <Eye size={13} /> : <Code2 size={13} />}
            <span>{sourceMode ? 'Visual' : 'HTML'}</span>
          </button>
        </div>

        {sourceMode ? (
          <textarea
            id={id}
            className="sankara-rte-source"
            style={{ minHeight }}
            value={value || ''}
            readOnly={readOnly}
            onChange={(e) => {
              lastEmittedRef.current = e.target.value
              onChange(e.target.value)
            }}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            placeholder="<p>HTML source...</p>"
          />
        ) : (
          <div
            id={id}
            ref={editorRef}
            className="sankara-rte-surface"
            style={{ minHeight }}
            contentEditable={!readOnly}
            suppressContentEditableWarning
            data-placeholder={placeholder}
            onInput={emitChange}
            onBlur={() => {
              setIsFocused(false)
              emitChange()
            }}
            onFocus={() => setIsFocused(true)}
            onPaste={(e) => {
              // Keep pasted text clean without external junk styles
              e.preventDefault()
              const text = e.clipboardData.getData('text/plain')
              document.execCommand('insertText', false, text)
              emitChange()
            }}
          />
        )}
      </div>
      </LoadingOverlay>

      {description && <p className="sankara-rte-desc">{description}</p>}
    </div>
  )
}

/**
 * Payload CMS custom Field wrapper for `type: 'textarea'` fields.
 * Stores formatted HTML or plain text directly inside the existing textarea DB column.
 */
export const RichParagraphEditorField: TextareaFieldClientComponent = ({ field, path, readOnly }) => {
  const { value, setValue, showError, errorMessage } = useField<string>({ path })
  const label = typeof field.label === 'string' ? field.label : field.name
  const description =
    typeof field.admin?.description === 'string' ? field.admin.description : undefined
  const placeholder =
    typeof field.admin?.placeholder === 'string'
      ? field.admin.placeholder
      : 'Write formatted paragraphs, headings, lists, links, or highlights...'

  return (
    <div className="field-type textarea sankara-rte-payload-wrap">
      <RichParagraphEditor
        id={`field-${path.replace(/\./g, '__')}`}
        value={typeof value === 'string' ? value : ''}
        onChange={(next) => setValue(next)}
        label={label}
        description={description}
        placeholder={placeholder}
        required={field.required}
        readOnly={readOnly}
        minHeight={field.admin?.rows ? Math.max(100, field.admin.rows * 26) : 130}
      />
      {showError && errorMessage && <div className="sankara-rte-error">{errorMessage}</div>}
    </div>
  )
}

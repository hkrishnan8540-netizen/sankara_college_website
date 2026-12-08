import fs from 'fs'
import path from 'path'
import mammoth from 'mammoth'
import WordExtractor from 'word-extractor'

export type RenderedDocumentType = 'pdf' | 'docx' | 'doc' | 'ppt' | 'text' | 'unsupported' | 'missing'

export interface RenderedDocumentResult {
  exists: boolean
  fileType: RenderedDocumentType
  filename: string
  extension: string
  rawUrl: string
  sizeBytes: number
  htmlContent?: string
  textBlocks?: string[]
  errorMessage?: string
}

const MIME_ROOTS: { prefix: string; rootDir: string }[] = [
  { prefix: '/wp-uploads/', rootDir: path.resolve(process.cwd(), 'public', 'wp-uploads') },
  { prefix: '/assets/', rootDir: path.resolve(process.cwd(), 'public', 'assets') },
  { prefix: '/api/media/file/', rootDir: path.resolve(process.cwd(), 'media') },
]

function resolveLocalFile(rawUrl: string): { absPath: string; normalizedUrl: string } | null {
  const cleanUrl = rawUrl.split('?')[0].split('#')[0].trim()
  if (!cleanUrl.startsWith('/') || cleanUrl.includes('..')) return null

  for (const entry of MIME_ROOTS) {
    if (!cleanUrl.startsWith(entry.prefix)) continue
    const relRaw = cleanUrl.slice(entry.prefix.length)
    const candidates = [relRaw]
    try {
      const decoded = decodeURIComponent(relRaw)
      if (decoded !== relRaw) candidates.unshift(decoded)
    } catch {
      // Keep original relative path if decoding fails
    }

    for (const candidateRel of candidates) {
      if (!candidateRel || candidateRel.includes('\0')) continue
      const target = path.resolve(entry.rootDir, candidateRel)
      const relCheck = path.relative(entry.rootDir, target)
      if (!relCheck || relCheck.startsWith('..') || path.isAbsolute(relCheck)) continue
      if (fs.existsSync(target) && fs.statSync(target).isFile()) {
        return { absPath: target, normalizedUrl: cleanUrl }
      }
    }

    // Even if missing on disk, return canonical candidate path safely inside root for reporting
    let safeRel = relRaw
    try {
      safeRel = decodeURIComponent(relRaw)
    } catch {
      // Ignore
    }
    const target = path.resolve(entry.rootDir, safeRel)
    const relCheck = path.relative(entry.rootDir, target)
    if (relCheck && !relCheck.startsWith('..') && !path.isAbsolute(relCheck)) {
      return { absPath: target, normalizedUrl: cleanUrl }
    }
  }
  return null
}

/**
 * Extracts readable ASCII & UTF-16LE text runs from legacy binary .ppt files when no OOXML slides exist.
 */
function extractLegacyPptTextBlocks(buf: Buffer): string[] {
  const blocks: string[] = []
  const seen = new Set<string>()
  const pushClean = (raw: string) => {
    const normalized = raw
      .replace(/[\r\n\t]+/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim()
    if (normalized.length < 4) return
    // Filter common binary OLE metadata noise
    if (/^(Root Entry|PowerPoint Document|SummaryInformation|Current User|Pictures|Click to edit|Slide \d+)$/i.test(normalized)) {
      return
    }
    if (!/[A-Za-z]{2,}/.test(normalized)) return
    if (!seen.has(normalized)) {
      seen.add(normalized)
      blocks.push(normalized)
    }
  }

  // Extract UTF-16LE readable strings
  let u16 = ''
  for (let i = 0; i + 1 < buf.length; i += 2) {
    const code = buf.readUInt16LE(i)
    if ((code >= 0x20 && code <= 0x7e) || code === 0x0a || code === 0x0d || code === 0x09) {
      u16 += String.fromCharCode(code)
    } else {
      if (u16.length >= 4) pushClean(u16)
      u16 = ''
    }
  }
  if (u16.length >= 4) pushClean(u16)

  // Also extract printable ASCII runs
  let asc = ''
  for (let i = 0; i < buf.length; i++) {
    const b = buf[i]
    if ((b >= 0x20 && b <= 0x7e) || b === 0x0a || b === 0x0d) {
      asc += String.fromCharCode(b)
    } else {
      if (asc.length >= 8) pushClean(asc)
      asc = ''
    }
  }
  if (asc.length >= 8) pushClean(asc)

  return blocks
}

/**
 * Renders any locally stored website document (.pdf, .docx, .doc, .ppt, .txt/.csv)
 * strictly from local storage under public/wp-uploads, public/assets, or media/.
 */
export async function renderLocalDocumentForView(rawFileUrl: string): Promise<RenderedDocumentResult> {
  const resolved = resolveLocalFile(rawFileUrl)
  if (!resolved) {
    return {
      exists: false,
      fileType: 'missing',
      filename: 'Unknown document',
      extension: '',
      rawUrl: '#',
      sizeBytes: 0,
      errorMessage: 'Only local documents hosted on this website can be opened here.',
    }
  }

  const filename = path.basename(resolved.absPath)
  const extension = path.extname(filename).toLowerCase()

  if (!fs.existsSync(resolved.absPath)) {
    return {
      exists: false,
      fileType: 'missing',
      filename,
      extension,
      rawUrl: resolved.normalizedUrl,
      sizeBytes: 0,
      errorMessage: 'This document file was not found in local website storage.',
    }
  }

  const stat = fs.statSync(resolved.absPath)
  const base: RenderedDocumentResult = {
    exists: true,
    fileType: 'unsupported',
    filename,
    extension,
    rawUrl: resolved.normalizedUrl,
    sizeBytes: stat.size,
  }

  if (extension === '.pdf') {
    return { ...base, fileType: 'pdf' }
  }

  if (extension === '.docx') {
    try {
      const result = await mammoth.convertToHtml({ path: resolved.absPath })
      return {
        ...base,
        fileType: 'docx',
        htmlContent: result.value || '<p>(This Word document has no readable text paragraphs.)</p>',
      }
    } catch {
      return {
        ...base,
        fileType: 'unsupported',
        errorMessage: 'Unable to parse this .docx file for inline preview. You can still download the local file.',
      }
    }
  }

  if (extension === '.doc') {
    try {
      const extractor = new WordExtractor()
      const doc = await extractor.extract(resolved.absPath)
      const body = doc.getBody() || ''
      const headers = doc.getHeaders({ includeFooters: true }) || ''
      const combined = [headers.trim(), body.trim()].filter(Boolean).join('\n\n')
      const lines = combined
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
      return {
        ...base,
        fileType: 'doc',
        textBlocks: lines.length > 0 ? lines : ['(Empty Word document)'],
      }
    } catch {
      return {
        ...base,
        fileType: 'unsupported',
        errorMessage: 'Unable to extract preview text from this legacy .doc file. Use Download File to open it locally.',
      }
    }
  }

  if (extension === '.ppt' || extension === '.pptx') {
    try {
      const buf = fs.readFileSync(resolved.absPath)
      const blocks = extractLegacyPptTextBlocks(buf)
      return {
        ...base,
        fileType: 'ppt',
        textBlocks:
          blocks.length > 0
            ? blocks
            : ['Presentation slide content cannot be text-rendered inline. Download the local presentation file above.'],
      }
    } catch {
      return {
        ...base,
        fileType: 'unsupported',
        errorMessage: 'Unable to preview this presentation inline. Use Download File to open it locally.',
      }
    }
  }

  if (extension === '.txt' || extension === '.csv') {
    const rawText = fs.readFileSync(resolved.absPath, 'utf8')
    return {
      ...base,
      fileType: 'text',
      textBlocks: rawText.split(/\r?\n/),
    }
  }

  return {
    ...base,
    fileType: 'unsupported',
    errorMessage: 'Inline preview is available for PDF, Word (.doc/.docx), and presentation files. Download directly from our site above.',
  }
}

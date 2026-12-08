declare module 'word-extractor' {
  export interface DocumentContent {
    getBody(): string
    getHeaders(options?: { includeFooters?: boolean }): string
    getFootnotes(): string
    getEndnotes(): string
  }

  export default class WordExtractor {
    extract(filePath: string | Buffer): Promise<DocumentContent>
  }
}

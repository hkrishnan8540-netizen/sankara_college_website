import type { CollectionConfig } from 'payload'
import { validateOptionalText, validateRequiredText } from '@/lib/adminValidators'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: {
    singular: 'Media Photo / File',
    plural: 'Media & PDFs',
  },
  admin: {
    group: '2. Media & Updates',
    useAsTitle: 'alt',
    defaultColumns: ['filename', 'alt', 'caption', 'updatedAt'],
    components: {
      beforeListTable: ['@/components/admin/MediaLibraryGrid#MediaLibraryGrid'],
    },
  },
  access: {
    read: () => true,
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (!data || typeof data !== 'object') return data
        const next = { ...data } as Record<string, unknown>
        const currentAlt = typeof next.alt === 'string' ? next.alt.trim() : ''
        if (!currentAlt) {
          const fname = typeof next.filename === 'string' ? next.filename : ''
          const cleaned = fname
            .replace(/\.[a-z0-9]+$/i, '')
            .replace(/[-_]+/g, ' ')
            .trim()
          next.alt = cleaned || 'College Media Asset'
        }
        return next
      },
    ],
  },
  upload: {
    staticDir: 'media',
    displayPreview: true,
    mimeTypes: [
      'image/*',
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/rtf',
      'text/csv',
      'text/plain',
    ],
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
      validate: validateRequiredText('Title / Alt Text', 2, 240),
    },
    {
      name: 'caption',
      type: 'text',
      validate: validateOptionalText('Caption', 500),
    },
  ],
}

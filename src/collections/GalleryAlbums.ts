import type { CollectionConfig } from 'payload'
import {
  autoSlugBeforeValidate,
  imageUploadField,
  livePageBarField,
  richParagraphAdminComponents,
  smartRowAdmin,
} from '@/lib/adminFieldHelpers'
import {
  validateIntegerRange,
  validateOptionalText,
  validateRequiredText,
  validateSlug,
  validateTextareaField,
} from '@/lib/adminValidators'

export const GalleryAlbums: CollectionConfig = {
  slug: 'gallery-albums',
  labels: {
    singular: 'Gallery Album',
    plural: 'Photo Gallery',
  },
  admin: {
    useAsTitle: 'title',
    group: '2. Media & Updates',
    description: 'Manage campus photographs shown in the /gallery grid.',
  },
  access: {
    read: () => true,
  },
  hooks: {
    beforeValidate: [autoSlugBeforeValidate('title', 'slug')],
  },
  fields: [
    livePageBarField(),
    {
      type: 'row',
      fields: [
        {
          name: 'title',
          type: 'text',
          required: true,
          validate: validateRequiredText('Album Title', 2, 200),
          admin: { width: '40%' },
        },
        {
          name: 'slug',
          type: 'text',
          required: true,
          unique: true,
          validate: validateSlug('Album Slug'),
          admin: { width: '30%' },
        },
        {
          name: 'category',
          type: 'select',
          defaultValue: 'campus',
          admin: { width: '20%' },
          options: [
            { label: 'Campus & Infrastructure', value: 'campus' },
            { label: 'Events & Activities', value: 'events' },
            { label: 'Departments & Labs', value: 'departments' },
          ],
        },
        {
          name: 'sortOrder',
          type: 'number',
          defaultValue: 0,
          validate: validateIntegerRange('Sort Order', 0, 10000),
          admin: { width: '10%' },
        },
      ],
    },
    {
      name: 'description',
      type: 'textarea',
      validate: validateTextareaField('Album Description', { maxLen: 2000 }),
      admin: { components: richParagraphAdminComponents },
    },
    {
      name: 'photos',
      type: 'array',
      admin: smartRowAdmin,
      fields: [
        {
          type: 'row',
          fields: [
            imageUploadField({ name: 'image', label: 'Photo', required: true, width: '40%' }),
            { name: 'caption', type: 'text', validate: validateOptionalText('Caption', 240), admin: { width: '35%' } },
            { name: 'altText', type: 'text', validate: validateOptionalText('Alt Text', 240), admin: { width: '25%' } },
          ],
        },
      ],
    },
  ],
}

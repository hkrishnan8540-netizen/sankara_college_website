import type { CollectionConfig } from 'payload'
import {
  autoSlugBeforeValidate,
  imageUploadField,
  legacyHtmlCollapsible,
  livePageBarField,
  pdfUploadField,
  richParagraphAdminComponents,
} from '@/lib/adminFieldHelpers'
import {
  validateDocumentUrl,
  validateIntegerRange,
  validateLinkHref,
  validateOptionalText,
  validateRequiredText,
  validateSlug,
  validateTextareaField,
} from '@/lib/adminValidators'

export const Circulars: CollectionConfig = {
  slug: 'circulars',
  labels: {
    singular: 'Circular / Announcement',
    plural: 'Circulars & Announcements',
  },
  admin: {
    useAsTitle: 'title',
    group: '2. Media & Updates',
    defaultColumns: ['title', 'kind', 'showOnHome', 'sortOrder'],
    description: 'Create and edit Circulars and Announcements. Announcements also appear on /media/announcements.',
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
      name: 'createFromExisting',
      type: 'ui',
      admin: {
        components: {
          Field: '@/components/admin/HomepagePickers#CreateCircularFromExistingField',
        },
      },
    },
    {
      name: 'kind',
      type: 'select',
      label: 'Create As',
      required: true,
      defaultValue: 'circular',
      admin: {
        description: 'Choose whether this new item is a Circular or an Announcement.',
      },
      options: [
        { label: 'Circular', value: 'circular' },
        { label: 'Announcement', value: 'announcement' },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'title',
          type: 'text',
          required: true,
          validate: validateRequiredText('Circular Title', 2, 300),
          admin: { width: '45%' },
        },
        {
          name: 'slug',
          type: 'text',
          required: true,
          unique: true,
          index: true,
          validate: validateSlug('Circular Slug'),
          admin: { width: '35%' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'dateLabel', type: 'text', validate: validateOptionalText('Date Label', 60), admin: { width: '40%' } },
        { name: 'showOnHome', type: 'checkbox', defaultValue: true, admin: { width: '30%' } },
        { name: 'sortOrder', type: 'number', defaultValue: 0, validate: validateIntegerRange('Sort Order', 0, 10000), admin: { width: '30%' } },
      ],
    },
    {
      type: 'row',
      fields: [
        imageUploadField({ name: 'image', label: 'Notice Photo (Optional)', width: '45%' }),
        { name: 'excerpt', type: 'textarea', validate: validateTextareaField('Excerpt', { maxLen: 2000 }), admin: { width: '55%', rows: 3, components: richParagraphAdminComponents } },
      ],
    },
    {
      name: 'richContent',
      type: 'richText',
      label: 'Notice Body (Visual Editor)',
    },
    {
      type: 'row',
      fields: [
        pdfUploadField('attachmentFile', 'Upload Attachment PDF (Recommended)', '34%'),
        {
          name: 'attachmentUrl',
          type: 'text',
          label: 'Or Attachment PDF URL',
          validate: validateDocumentUrl('Attachment URL'),
          admin: { width: '33%' },
        },
        {
          name: 'externalUrl',
          type: 'text',
          label: 'Notice Link (Optional)',
          validate: validateLinkHref('Notice Link', { allowHash: false }),
          admin: { width: '33%' },
        },
      ],
    },
    legacyHtmlCollapsible([
      { name: 'contentHtml', type: 'textarea', admin: { rows: 8 } },
    ]),
  ],
}

import type { CollectionConfig } from 'payload'
import {
  autoSlugBeforeValidate,
  imageUploadField,
  legacyHtmlCollapsible,
  livePageBarField,
  richParagraphAdminComponents,
} from '@/lib/adminFieldHelpers'
import {
  validateIntegerRange,
  validateNewsDay,
  validateNewsMonth,
  validateOptionalText,
  validateRequiredText,
  validateSlug,
  validateTextareaField,
} from '@/lib/adminValidators'

export const News: CollectionConfig = {
  slug: 'news',
  labels: {
    singular: 'News / Event',
    plural: 'News & Events',
  },
  admin: {
    useAsTitle: 'title',
    group: '2. Media & Updates',
    defaultColumns: ['title', 'category', 'dateLabel', 'featuredOnHome', 'homeOrder'],
    description: 'Publish college news, campus events, and conferences/seminars.',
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
          validate: validateRequiredText('Headline', 2, 600),
          admin: { width: '45%' },
        },
        {
          name: 'slug',
          type: 'text',
          required: true,
          unique: true,
          index: true,
          validate: validateSlug('Slug', { allowUnicode: true }),
          admin: { width: '35%' },
        },
        {
          name: 'category',
          type: 'select',
          required: true,
          defaultValue: 'news',
          admin: { width: '20%' },
          options: [
            { label: 'News', value: 'news' },
            { label: 'Event', value: 'event' },
            { label: 'Conference / Seminar', value: 'conference' },
          ],
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'day', type: 'text', validate: validateNewsDay('Day'), admin: { width: '20%', description: 'e.g. 24' } },
        { name: 'month', type: 'text', validate: validateNewsMonth('Month'), admin: { width: '20%', description: 'e.g. Jun' } },
        { name: 'dateLabel', type: 'text', validate: validateOptionalText('Date Label', 60), admin: { width: '30%', description: 'Display date e.g. 24 Jun 2026' } },
        { name: 'featuredOnHome', type: 'checkbox', defaultValue: false, index: true, admin: { width: '15%' } },
        { name: 'homeOrder', type: 'number', defaultValue: 99, validate: validateIntegerRange('Home Display Order', 0, 999), admin: { width: '15%' } },
      ],
    },
    {
      type: 'row',
      fields: [
        imageUploadField({ name: 'featuredImage', label: 'Featured Photo', width: '45%' }),
        { name: 'sortOrder', type: 'number', defaultValue: 0, validate: validateIntegerRange('Sort Order', 0, 10000), admin: { width: '15%' } },
        { name: 'summary', type: 'textarea', validate: validateTextareaField('Summary', { maxLen: 2000 }), admin: { width: '40%', rows: 3, components: richParagraphAdminComponents } },
      ],
    },
    {
      name: 'richContent',
      type: 'richText',
      label: 'Article Content (Visual Editor)',
    },
    legacyHtmlCollapsible([
      { name: 'contentHtml', type: 'textarea', admin: { rows: 10 } },
    ]),
  ],
}

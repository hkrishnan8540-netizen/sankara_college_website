import type { CollectionConfig } from 'payload'
import {
  imageUploadField,
  legacyHtmlCollapsible,
  livePageBarField,
  pdfUploadField,
  richParagraphAdminComponents,
  slugifyText,
  smartRowAdmin,
} from '@/lib/adminFieldHelpers'
import {
  validateDocumentUrl,
  validateIntegerRange,
  validateLinkHref,
  validateOptionalText,
  validateRequiredText,
  validateSitePath,
  validateSlug,
  validateTextareaField,
} from '@/lib/adminValidators'

export const Pages: CollectionConfig = {
  slug: 'pages',
  labels: {
    singular: 'Website Page',
    plural: 'All Pages',
  },
  admin: {
    useAsTitle: 'title',
    group: '1. Content & Pages',
    defaultColumns: ['title', 'section', 'path', 'status'],
    description:
      'All inner website pages organized by section. Edit visually with Structured Fields or Rich Text, or toggle Draft to unpublish.',
  },
  access: {
    read: () => true,
  },
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (!data || typeof data !== 'object') return data
        const next = { ...data } as Record<string, unknown>
        const title = typeof next.title === 'string' ? next.title.trim() : ''
        let rawPath = typeof next.path === 'string' ? next.path.trim().replace(/^\/+|\/+$/g, '') : ''
        if (!rawPath && title) {
          rawPath = slugifyText(title) || `page-${Date.now()}`
        }
        next.path = rawPath
        const slugVal = typeof next.slug === 'string' ? next.slug.trim() : ''
        if (!slugVal) {
          const tail = rawPath ? rawPath.split('/').pop() || rawPath : slugifyText(title)
          next.slug = tail || `page-${Date.now()}`
        }
        const bannerTitle = typeof next.bannerTitle === 'string' ? next.bannerTitle.trim() : ''
        if (!bannerTitle && title) {
          next.bannerTitle = title
        }
        return next
      },
    ],
  },
  fields: [
    livePageBarField(),
    {
      type: 'tabs',
      tabs: [
        {
          label: '1. Visual Content & Sections',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'title',
                  type: 'text',
                  required: true,
                  validate: validateRequiredText('Page Title', 1, 240),
                  admin: { width: '45%' },
                },
                {
                  name: 'bannerTitle',
                  type: 'text',
                  validate: validateOptionalText('Banner Title', 240),
                  admin: { width: '35%', description: 'Banner heading at top of page (auto-fills from Title).' },
                },
                {
                  name: 'status',
                  type: 'select',
                  defaultValue: 'published',
                  admin: { width: '20%' },
                  options: [
                    { label: 'Published (Live)', value: 'published' },
                    { label: 'Draft (Hidden)', value: 'draft' },
                  ],
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'path',
                  type: 'text',
                  required: true,
                  unique: true,
                  index: true,
                  validate: validateSitePath('Page URL Path'),
                  admin: {
                    width: '60%',
                    description: 'Public URL path without leading slash (auto-fills from Title if blank).',
                  },
                },
                {
                  name: 'section',
                  type: 'select',
                  required: true,
                  defaultValue: 'general',
                  admin: { width: '40%' },
                  options: [
                    { label: 'About Us', value: 'about-us' },
                    { label: 'Departments', value: 'departments' },
                    { label: 'Courses', value: 'courses' },
                    { label: 'Admission', value: 'admission' },
                    { label: 'Activities', value: 'activities' },
                    { label: 'Academics', value: 'academics' },
                    { label: 'Media', value: 'media' },
                    { label: 'NIRF / IQAC', value: 'nirf' },
                    { label: 'Gallery', value: 'gallery' },
                    { label: 'Contact Us', value: 'contact-us' },
                    { label: 'General', value: 'general' },
                  ],
                },
              ],
            },
            {
              name: 'useStructuredContent',
              type: 'checkbox',
              defaultValue: false,
              label: 'Render Page From Visual Rich Text & Structured Fields Below (Replace Legacy HTML)',
              admin: {
                description:
                  'Check to build this page cleanly from the Visual Rich Text editor, intro paragraphs, bullet boxes, and PDF download accordions below.',
              },
            },
            {
              type: 'collapsible',
              label: 'Section Show / Hide Tick Boxes',
              admin: {
                initCollapsed: false,
                description: 'Tick or untick to show or hide each built-in section on this page.',
              },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'showPageHeading', type: 'checkbox', label: 'Show Heading', defaultValue: true, admin: { width: '20%' } },
                    { name: 'showRichContent', type: 'checkbox', label: 'Show Rich Text', defaultValue: true, admin: { width: '20%' } },
                    { name: 'showIntroParagraphs', type: 'checkbox', label: 'Show Paragraphs', defaultValue: true, admin: { width: '20%' } },
                    { name: 'showBulletGroups', type: 'checkbox', label: 'Show Bullet Boxes', defaultValue: true, admin: { width: '20%' } },
                    { name: 'showDownloadAccordions', type: 'checkbox', label: 'Show Downloads', defaultValue: true, admin: { width: '20%' } },
                  ],
                },
              ],
            },
            {
              name: 'richContent',
              type: 'richText',
              label: 'Visual Rich Text Editor',
              admin: {
                description:
                  'Add formatted paragraphs, headings, lists, links & photos cleanly inside the main page column.',
              },
            },
            {
              name: 'pageHeading',
              type: 'text',
              label: 'Main Section Heading (H1 inside content area)',
            },
            {
              name: 'introParagraphs',
              type: 'array',
              label: 'Opening Paragraphs',
              admin: smartRowAdmin,
              fields: [{ name: 'text', type: 'textarea', required: true, admin: { components: richParagraphAdminComponents } }],
            },
            {
              name: 'bulletGroups',
              type: 'array',
              label: 'Content Lists & Grey Boxes',
              admin: smartRowAdmin,
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'groupHeading', type: 'text', admin: { width: '60%' } },
                    {
                      name: 'boxStyle',
                      type: 'select',
                      defaultValue: 'grey-box',
                      admin: { width: '40%' },
                      options: [
                        { label: 'Grey Bullet Box', value: 'grey-box' },
                        { label: 'Standard List', value: 'plain' },
                      ],
                    },
                  ],
                },
                {
                  name: 'groupItems',
                  type: 'array',
                  label: 'List Items / Document Links',
                  admin: smartRowAdmin,
                  fields: [
                    {
                      name: 'text',
                      type: 'textarea',
                      required: true,
                      validate: validateTextareaField('List Item Text', { required: true, maxLen: 2000 }),
                      admin: { components: richParagraphAdminComponents },
                    },
                    {
                      type: 'row',
                      fields: [
                        pdfUploadField('linkFile', 'Upload PDF / File (Optional)', '50%'),
                        {
                          name: 'linkUrl',
                          type: 'text',
                          label: 'Or Optional Link / PDF URL',
                          validate: validateLinkHref('Link / Document URL'),
                          admin: { width: '50%' },
                        },
                      ],
                    },
                  ],
                },
              ],
            },
            {
              name: 'downloadAccordions',
              type: 'array',
              label: 'Downloadable Document Accordions',
              admin: smartRowAdmin,
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'accordionTitle',
                      type: 'text',
                      required: true,
                      validate: validateRequiredText('Accordion Title', 2, 200),
                      admin: { width: '55%' },
                    },
                    {
                      name: 'groupHeading',
                      type: 'text',
                      validate: validateOptionalText('Group Heading', 200),
                      admin: { width: '45%' },
                    },
                  ],
                },
                {
                  name: 'downloadFiles',
                  type: 'array',
                  label: 'PDF Files',
                  admin: smartRowAdmin,
                  fields: [
                    {
                      name: 'label',
                      type: 'text',
                      required: true,
                      validate: validateRequiredText('File Label', 2, 240),
                    },
                    {
                      type: 'row',
                      fields: [
                        pdfUploadField('pdfFile', 'Upload PDF File', '50%'),
                        {
                          name: 'pdfUrl',
                          type: 'text',
                          label: 'Or PDF URL',
                          validate: validateDocumentUrl('PDF URL'),
                          admin: { width: '50%' },
                        },
                      ],
                    },
                  ],
                },
              ],
            },
            {
              name: 'customSections',
              type: 'array',
              label: 'Additional Custom Sections (Tick to Show / Drag to Reorder)',
              labels: {
                singular: 'Section',
                plural: 'Sections',
              },
              admin: {
                ...smartRowAdmin,
                description:
                  'Click "+ Add Section" to create extra sections on this page. Use the drag handle to reorder and the checkbox to show/hide each section.',
              },
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'title',
                      type: 'text',
                      required: true,
                      label: 'Section Heading',
                      validate: validateRequiredText('Section Heading', 1, 240),
                      admin: { width: '50%' },
                    },
                    {
                      name: 'style',
                      type: 'select',
                      label: 'Section Style',
                      defaultValue: 'standard',
                      admin: { width: '30%' },
                      options: [
                        { label: 'Standard Block', value: 'standard' },
                        { label: 'Grey Highlight Box', value: 'grey-box' },
                        { label: 'Maroon Accent Card', value: 'highlight-card' },
                        { label: 'Navy CTA Banner', value: 'cta-banner' },
                      ],
                    },
                    {
                      name: 'enabled',
                      type: 'checkbox',
                      label: 'Show Section',
                      defaultValue: true,
                      admin: { width: '20%' },
                    },
                  ],
                },
                {
                  name: 'body',
                  type: 'textarea',
                  label: 'Section Content / Description',
                  validate: validateTextareaField('Section Content', { maxLen: 20000 }),
                  admin: { rows: 5, components: richParagraphAdminComponents },
                },
                imageUploadField({
                  name: 'image',
                  label: 'Section Image (Optional)',
                }),
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'ctaLabel',
                      type: 'text',
                      label: 'Button Label (Optional)',
                      validate: validateOptionalText('Button Label', 80),
                      admin: { width: '40%' },
                    },
                    {
                      name: 'ctaHref',
                      type: 'text',
                      label: 'Button Link URL (Optional)',
                      validate: validateLinkHref('Button Link URL'),
                      admin: { width: '60%' },
                    },
                  ],
                },
              ],
            },
            legacyHtmlCollapsible([
              {
                name: 'contentHtml',
                type: 'textarea',
                maxLength: 2000000,
                admin: {
                  rows: 16,
                  description:
                    'Exact website HTML snapshot (active while "Render From Structured Fields" toggle above is unchecked).',
                },
              },
            ]),
          ],
        },
        {
          label: '2. Layout, Slug & Menu Order',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'slug',
                  type: 'text',
                  required: true,
                  index: true,
                  validate: validateSlug('Page Slug'),
                  admin: { width: '40%', description: 'Auto-filled from URL Path if blank.' },
                },
                {
                  name: 'layoutMode',
                  type: 'select',
                  defaultValue: 'full-width',
                  admin: { width: '35%' },
                  options: [
                    { label: 'Full Width (Exact Template)', value: 'full-width' },
                    { label: 'Two Column (Content + Sidebar)', value: 'two-column' },
                  ],
                },
                {
                  name: 'menuOrder',
                  type: 'number',
                  defaultValue: 0,
                  validate: validateIntegerRange('Menu Order', 0, 10000),
                  admin: { width: '25%' },
                },
              ],
            },
            legacyHtmlCollapsible(
              [
                {
                  type: 'row',
                  fields: [
                    { name: 'template', type: 'text', defaultValue: 'default', admin: { width: '34%' } },
                    { name: 'wpId', type: 'number', admin: { width: '33%' } },
                    { name: 'wpParentId', type: 'number', admin: { width: '33%' } },
                  ],
                },
              ],
              'Advanced: Migration Metadata',
            ),
          ],
        },
        {
          label: '3. Sidebar & Breadcrumbs',
          fields: [
            { name: 'sidebarTitle', type: 'text' },
            {
              name: 'sidebarLinks',
              type: 'array',
              admin: smartRowAdmin,
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'label',
                      type: 'text',
                      required: true,
                      validate: validateRequiredText('Sidebar Link Label', 1, 160),
                      admin: { width: '45%' },
                    },
                    {
                      name: 'href',
                      type: 'text',
                      required: true,
                      validate: validateLinkHref('Sidebar Link URL', { required: true }),
                      admin: { width: '40%' },
                    },
                    { name: 'active', type: 'checkbox', defaultValue: false, admin: { width: '15%' } },
                  ],
                },
              ],
            },
            {
              name: 'breadcrumbs',
              type: 'array',
              admin: smartRowAdmin,
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'label',
                      type: 'text',
                      required: true,
                      validate: validateRequiredText('Breadcrumb Label', 1, 120),
                      admin: { width: '50%' },
                    },
                    {
                      name: 'href',
                      type: 'text',
                      validate: validateLinkHref('Breadcrumb URL', { allowHash: false }),
                      admin: { width: '50%' },
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
}

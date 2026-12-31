import type { CollectionConfig } from 'payload'
import {
  autoSlugBeforeValidate,
  imageUploadField,
  legacyHtmlCollapsible,
  livePageBarField,
  pdfUploadField,
  richAndLegacyCollapsible,
  richParagraphAdminComponents,
  smartRowAdmin,
} from '@/lib/adminFieldHelpers'
import {
  validateDocumentUrl,
  validateEmail,
  validateIntegerRange,
  validateLinkHref,
  validateOptionalText,
  validatePhone,
  validateRequiredText,
  validateSitePath,
  validateSlug,
  validateTextareaField,
} from '@/lib/adminValidators'

export const Departments: CollectionConfig = {
  slug: 'departments',
  admin: {
    useAsTitle: 'name',
    group: '1. Content & Pages',
    defaultColumns: ['name', 'slug', 'hodName', 'facultyCount', 'sortOrder'],
    description:
      'Edit Department Overview card, About Department text/photo, Staff Details, Syllabus PDFs, and all sub-pages.',
  },
  access: {
    read: () => true,
  },
  hooks: {
    beforeValidate: [autoSlugBeforeValidate('name', 'slug', 'departments')],
  },
  fields: [
    livePageBarField(),
    {
      type: 'tabs',
      tabs: [
        {
          label: '1. Card & Overview',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'name',
                  type: 'text',
                  required: true,
                  validate: validateRequiredText('Department Name', 2, 160),
                  admin: { width: '55%' },
                },
                {
                  name: 'slug',
                  type: 'text',
                  required: true,
                  unique: true,
                  index: true,
                  validate: validateSlug('Department Slug'),
                  admin: { width: '45%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'pagePath',
                  type: 'text',
                  required: true,
                  validate: validateSitePath('Department Page Path'),
                  admin: {
                    width: '55%',
                    description: 'Public URL path, e.g. departments/computer-science',
                  },
                },
                {
                  name: 'iconBgColor',
                  type: 'select',
                  defaultValue: 'navy',
                  admin: { width: '45%' },
                  options: [
                    { label: 'Navy (#1e4e78)', value: 'navy' },
                    { label: 'Maroon (#962e62)', value: 'maroon' },
                  ],
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'hodName',
                  type: 'text',
                  label: 'Head of Department',
                  validate: validateOptionalText('Head of Department', 120),
                  admin: { width: '50%' },
                },
                {
                  name: 'facultyCount',
                  type: 'number',
                  defaultValue: 0,
                  validate: validateIntegerRange('Faculty Count', 0, 500),
                  admin: { width: '25%' },
                },
                {
                  name: 'sortOrder',
                  type: 'number',
                  defaultValue: 0,
                  validate: validateIntegerRange('Sort Order', 0, 10000),
                  admin: { width: '25%' },
                },
              ],
            },
            imageUploadField({
              name: 'icon',
              label: 'Department Card Icon Photo',
            }),
            {
              name: 'shortDescription',
              type: 'textarea',
              label: 'Short Card Summary (Shown on /departments grid)',
              validate: validateTextareaField('Short Card Summary', { maxLen: 1200 }),
              admin: { components: richParagraphAdminComponents },
            },
          ],
        },
        {
          label: '2. About the Department',
          fields: [
            {
              name: 'aboutHeading',
              type: 'text',
              label: 'Department Page Heading',
            },
            {
              name: 'aboutIntroParagraph',
              type: 'textarea',
              label: 'Opening Paragraph',
              admin: { components: richParagraphAdminComponents },
            },
            {
              type: 'row',
              fields: [
                imageUploadField({
                  name: 'aboutImage',
                  label: 'Department Feature Photo',
                  width: '40%',
                }),
                {
                  name: 'aboutHighlightsTitle',
                  type: 'text',
                  label: 'Highlights Box Heading',
                  admin: { width: '60%' },
                },
              ],
            },
            {
              name: 'aboutSideParagraphs',
              type: 'array',
              label: 'Paragraphs Alongside Feature Photo',
              admin: smartRowAdmin,
              fields: [{ name: 'text', type: 'textarea', required: true, admin: { components: richParagraphAdminComponents } }],
            },
            {
              name: 'aboutHighlights',
              type: 'array',
              label: 'Highlights Bullet Points',
              admin: smartRowAdmin,
              fields: [{ name: 'text', type: 'textarea', required: true, admin: { components: richParagraphAdminComponents } }],
            },
            {
              name: 'aboutExtraHtml',
              type: 'textarea',
              maxLength: 2000000,
              label: 'Department Details (Mission, Vision, Chronology, Programmes, Achievements & Plans)',
              admin: {
                rows: 12,
                components: richParagraphAdminComponents,
                description:
                  'Edit Mission, Vision, Chronology of events, Programmes, Achievements, and Future Plans using the visual text editor.',
              },
            },
            {
              type: 'collapsible',
              label: 'Additional Content (Optional Rich Text & Legacy Full HTML Snapshot)',
              admin: {
                initCollapsed: true,
                description:
                  'Expand only if you want extra Lexical content blocks or to inspect the original legacy HTML snapshot.',
              },
              fields: [
                {
                  name: 'aboutRichContent',
                  type: 'richText',
                  label: 'Additional Visual Rich Text Content (Optional)',
                },
                legacyHtmlCollapsible([
                  {
                    name: 'aboutHtml',
                    type: 'textarea',
                    maxLength: 2000000,
                    admin: {
                      rows: 10,
                      description: 'Legacy full HTML snapshot (used only if structured fields above are empty).',
                    },
                  },
                ]),
              ],
            },
          ],
        },
        {
          label: '3. Staff Details (Faculty)',
          fields: [
            {
              name: 'staffMembers',
              type: 'array',
              label: 'Faculty Members',
              admin: smartRowAdmin,
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'uniqueId', type: 'text', label: 'Unique ID', validate: validateOptionalText('Unique ID', 60), admin: { width: '30%' } },
                    { name: 'name', type: 'text', required: true, validate: validateRequiredText('Faculty Name', 2, 160), admin: { width: '70%' } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'designation', type: 'text', validate: validateOptionalText('Designation', 120), admin: { width: '50%' } },
                    { name: 'qualification', type: 'text', validate: validateOptionalText('Qualification', 160), admin: { width: '50%' } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'dateOfJoining', type: 'text', label: 'Date of Joining', validate: validateOptionalText('Date of Joining', 60), admin: { width: '30%' } },
                    { name: 'email', type: 'text', validate: validateEmail('Faculty Email'), admin: { width: '38%' } },
                    { name: 'mobile', type: 'text', validate: validatePhone('Faculty Mobile'), admin: { width: '32%' } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    imageUploadField({
                      name: 'photo',
                      label: 'Faculty Photo',
                      width: '50%',
                    }),
                    pdfUploadField('profilePdfFile', 'Upload Profile PDF', '50%'),
                  ],
                },
                {
                  name: 'profilePdfUrl',
                  type: 'text',
                  label: 'Or Profile PDF URL',
                  admin: { hidden: true },
                },
              ],
            },
          ],
        },
        {
          label: '4. Syllabus & Regulations',
          fields: [
            {
              name: 'syllabusGroups',
              type: 'array',
              label: 'Academic Year Syllabus Accordions',
              admin: smartRowAdmin,
              fields: [
                { name: 'academicYearTitle', type: 'text', required: true },
                {
                  name: 'syllabusFiles',
                  type: 'array',
                  label: 'Syllabus PDFs',
                  admin: smartRowAdmin,
                  fields: [
                    {
                      type: 'row',
                      fields: [
                        { name: 'levelHeading', type: 'text', label: 'Level (e.g. PG / UG)', validate: validateOptionalText('Level Heading', 80), admin: { width: '25%' } },
                        { name: 'categoryHeading', type: 'text', label: 'Category (e.g. Science)', validate: validateOptionalText('Category Heading', 80), admin: { width: '25%' } },
                        { name: 'label', type: 'text', required: true, validate: validateRequiredText('Syllabus Label', 2, 240), admin: { width: '50%' } },
                      ],
                    },
                    {
                      type: 'row',
                      fields: [
                        pdfUploadField('pdfFile', 'Upload Syllabus PDF', '50%'),
                        { name: 'pdfUrl', type: 'text', label: 'Or PDF URL', validate: validateDocumentUrl('Syllabus PDF URL'), admin: { width: '50%' } },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: '5. Sub-Pages & Sidebar Links',
          fields: [
            {
              name: 'deptSubSections',
              type: 'array',
              label: 'Department Sub-Pages (Facilities, Events, BoS, Research, Publications)',
              admin: smartRowAdmin,
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'title', type: 'text', required: true, validate: validateRequiredText('Sub-Page Title', 2, 200), admin: { width: '55%' } },
                    { name: 'subSlug', type: 'text', required: true, validate: validateSlug('Sub-Page Slug'), admin: { width: '45%' } },
                  ],
                },
                {
                  name: 'subSectionLinks',
                  type: 'array',
                  label: 'Attached PDFs / Document Links',
                  admin: smartRowAdmin,
                  fields: [
                    { name: 'label', type: 'text', required: true, validate: validateRequiredText('Document Label', 2, 300) },
                    {
                      type: 'row',
                      fields: [
                        pdfUploadField('pdfFile', 'Upload Document / PDF', '50%'),
                        { name: 'url', type: 'text', label: 'Or Document / Archive URL', validate: validateDocumentUrl('Document URL'), admin: { width: '50%' } },
                      ],
                    },
                  ],
                },
                richAndLegacyCollapsible(),
              ],
            },
            {
              name: 'subPages',
              type: 'array',
              label: 'Department Sidebar Navigation Links',
              admin: smartRowAdmin,
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'label', type: 'text', required: true, validate: validateRequiredText('Sidebar Label', 1, 160), admin: { width: '50%' } },
                    { name: 'href', type: 'text', required: true, validate: validateLinkHref('Sidebar Link URL', { required: true }), admin: { width: '50%' } },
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

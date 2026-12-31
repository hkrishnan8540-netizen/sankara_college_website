import type { GlobalConfig } from 'payload'
import {
  imageUploadField,
  livePageBarField,
  pdfUploadField,
  richAndLegacyCollapsible,
  richParagraphAdminComponents,
  smartRowAdmin,
} from '@/lib/adminFieldHelpers'
import {
  validateDocumentUrl,
  validateOptionalText,
  validateRequiredText,
  validateSlug,
  validateTextareaField,
} from '@/lib/adminValidators'

export const AboutUs: GlobalConfig = {
  slug: 'about-us',
  label: 'About Us',
  admin: {
    group: '1. Content & Pages',
    description:
      'Edit History (Genesis & Patrons), Vision & Mission, Management Committee, Campus & Facilities, Approvals, Special Features, and Statutory Bodies.',
  },
  access: {
    read: () => true,
  },
  fields: [
    livePageBarField(),
    {
      type: 'tabs',
      tabs: [
        {
          label: '1. History (Genesis & Patrons)',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'genesisHeading', type: 'text', defaultValue: 'Genesis', validate: validateRequiredText('Genesis Heading', 2, 160), admin: { width: '50%' } },
                imageUploadField({ name: 'genesisImage', label: 'Genesis Photo', width: '50%' }),
              ],
            },
            {
              name: 'genesisParagraphs',
              type: 'array',
              label: 'Genesis Paragraphs',
              admin: smartRowAdmin,
              fields: [{ name: 'text', type: 'textarea', required: true, validate: validateTextareaField('Genesis Paragraph', { required: true, maxLen: 4000 }), admin: { components: richParagraphAdminComponents } }],
            },
            { name: 'patronHeading', type: 'text', defaultValue: 'Our Patron', validate: validateRequiredText('Patron Heading', 2, 160) },
            { name: 'patronIntro', type: 'textarea', validate: validateTextareaField('Patron Intro', { maxLen: 2000 }), admin: { components: richParagraphAdminComponents } },
            {
              name: 'patronCards',
              type: 'array',
              label: 'Patron Biography Cards',
              admin: smartRowAdmin,
              fields: [
                {
                  type: 'row',
                  fields: [
                    imageUploadField({ name: 'image', label: 'Patron Photo', required: true, width: '40%' }),
                    {
                      name: 'cardStyle',
                      type: 'select',
                      defaultValue: 'white',
                      admin: { width: '35%' },
                      options: [
                        { label: 'White Box', value: 'white' },
                        { label: 'Grey Box', value: 'grey' },
                      ],
                    },
                    { name: 'imageOnRight', type: 'checkbox', defaultValue: false, admin: { width: '25%' } },
                  ],
                },
                {
                  name: 'patronParagraphs',
                  type: 'array',
                  label: 'Bio Paragraphs',
                  admin: smartRowAdmin,
                  fields: [{ name: 'text', type: 'textarea', required: true, admin: { components: richParagraphAdminComponents } }],
                },
              ],
            },
          ],
        },
        {
          label: '2. Vision, Mission & Gallery',
          fields: [
            {
              name: 'visionQuote',
              type: 'text',
              defaultValue: 'Developing the total personality of Every Student in a holistic way',
            },
            {
              name: 'visionPillars',
              type: 'array',
              label: 'Mission, Goals & Objectives Columns',
              admin: smartRowAdmin,
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'title', type: 'text', required: true, admin: { width: '50%' } },
                    imageUploadField({ name: 'image', label: 'Pillar Photo', required: true, width: '50%' }),
                  ],
                },
                {
                  name: 'visionBullets',
                  type: 'array',
                  label: 'Bullet Points',
                  admin: smartRowAdmin,
                  fields: [{ name: 'text', type: 'textarea', required: true, admin: { components: richParagraphAdminComponents } }],
                },
              ],
            },
            {
              name: 'inaugurationTitle',
              type: 'text',
              defaultValue: 'Inauguration of Humanities Block',
            },
            {
              name: 'inaugurationImages',
              type: 'array',
              admin: smartRowAdmin,
              fields: [
                {
                  type: 'row',
                  fields: [
                    imageUploadField({ name: 'thumbImage', label: 'Photo', required: true, width: '50%' }),
                    { name: 'caption', type: 'text', admin: { width: '50%' } },
                  ],
                },
                {
                  name: 'fullImage',
                  type: 'upload',
                  relationTo: 'media',
                  admin: { hidden: true },
                },
              ],
            },
            {
              name: 'collectorTitle',
              type: 'text',
              defaultValue: 'District Collector Inaugurates Placement Drive and Exhibition',
            },
            imageUploadField({ name: 'collectorThumb', label: 'Photo' }),
            {
              name: 'collectorFull',
              type: 'upload',
              relationTo: 'media',
              admin: { hidden: true },
            },
          ],
        },
        {
          label: '3. Management Committee',
          fields: [
            {
              name: 'committeeMembers',
              type: 'array',
              label: 'Management Committee Members',
              admin: smartRowAdmin,
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'name', type: 'text', required: true, admin: { width: '35%' } },
                    { name: 'qualification', type: 'text', admin: { width: '30%' } },
                    { name: 'role', type: 'text', required: true, admin: { width: '35%' } },
                  ],
                },
                imageUploadField({ name: 'photo', label: 'Member Photo' }),
              ],
            },
          ],
        },
        {
          label: '4. The Campus & Facilities',
          fields: [
            {
              name: 'campusBlocks',
              type: 'array',
              label: 'Campus Blocks Grid',
              admin: smartRowAdmin,
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'label', type: 'text', defaultValue: 'The Campus', admin: { width: '35%' } },
                    {
                      name: 'labelColor',
                      type: 'select',
                      defaultValue: 'maroon',
                      admin: { width: '25%' },
                      options: [
                        { label: 'Maroon Badge', value: 'maroon' },
                        { label: 'Blue Badge', value: 'blue' },
                      ],
                    },
                    imageUploadField({ name: 'image', label: 'Block Photo', required: true, width: '40%' }),
                  ],
                },
                { name: 'description', type: 'textarea', required: true, admin: { components: richParagraphAdminComponents } },
              ],
            },
            { name: 'facilitiesHeading', type: 'text', defaultValue: 'Our Facility' },
            {
              name: 'facilitiesLeft',
              type: 'array',
              label: 'Facilities Left Column',
              admin: smartRowAdmin,
              fields: [{ name: 'text', type: 'textarea', required: true, admin: { components: richParagraphAdminComponents } }],
            },
            {
              name: 'facilitiesRight',
              type: 'array',
              label: 'Facilities Right Column',
              admin: smartRowAdmin,
              fields: [{ name: 'text', type: 'textarea', required: true, admin: { components: richParagraphAdminComponents } }],
            },
          ],
        },
        {
          label: '5. Approvals & Recognitions',
          fields: [
            {
              name: 'approvalsHeading',
              type: 'text',
              defaultValue: 'Approvals and Recognitions',
            },
            {
              name: 'approvalSections',
              type: 'array',
              label: 'Recognition & Addition Lists',
              admin: smartRowAdmin,
              fields: [
                { name: 'sectionHeading', type: 'text', required: true },
                {
                  name: 'approvalBullets',
                  type: 'array',
                  label: 'Items',
                  admin: smartRowAdmin,
                  fields: [
                    {
                      type: 'row',
                      fields: [
                        {
                          name: 'labelPrefix',
                          type: 'text',
                          admin: { width: '35%', description: 'Optional bold prefix (e.g. Affiliation – )' },
                        },
                        { name: 'text', type: 'textarea', required: true, admin: { width: '65%', components: richParagraphAdminComponents } },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: '6. Special Features & Governance Bodies',
          fields: [
            {
              name: 'specialFeaturesHeading',
              type: 'text',
              defaultValue: 'Special Features',
              validate: validateRequiredText('Special Features Heading', 2, 160),
            },
            {
              name: 'specialFeaturesSections',
              type: 'array',
              label: 'Department Special Features (/about-us/special-features)',
              admin: smartRowAdmin,
              fields: [
                { name: 'sectionHeading', type: 'text', required: true, validate: validateRequiredText('Section Heading', 2, 2000) },
                {
                  name: 'featureItems',
                  type: 'array',
                  label: 'Feature Highlights',
                  admin: smartRowAdmin,
                  fields: [{ name: 'text', type: 'textarea', required: true, validate: validateTextareaField('Feature Item', { required: true, maxLen: 2000 }), admin: { components: richParagraphAdminComponents } }],
                },
              ],
            },
            {
              name: 'governanceBodies',
              type: 'array',
              label: 'Autonomous Statutory & Committee Pages',
              admin: smartRowAdmin,
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'title', type: 'text', required: true, validate: validateRequiredText('Committee Title', 2, 200), admin: { width: '55%' } },
                    { name: 'slug', type: 'text', required: true, validate: validateSlug('Committee Slug'), admin: { width: '45%' } },
                  ],
                },
                {
                  name: 'governanceFiles',
                  type: 'array',
                  label: 'Attached Minutes / Member PDFs',
                  admin: smartRowAdmin,
                  fields: [
                    { name: 'label', type: 'text', required: true, validate: validateRequiredText('Document Label', 2, 240) },
                    {
                      type: 'row',
                      fields: [
                        pdfUploadField('pdfFile', 'Upload PDF File', '50%'),
                        { name: 'pdfUrl', type: 'text', label: 'Or PDF URL', validate: validateDocumentUrl('PDF URL'), admin: { width: '50%' } },
                      ],
                    },
                  ],
                },
                richAndLegacyCollapsible({ richLabel: 'Visual Committee Content' }),
              ],
            },
          ],
        },
      ],
    },
  ],
}

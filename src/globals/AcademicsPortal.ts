import type { GlobalConfig } from 'payload'
import {
  livePageBarField,
  pdfUploadField,
  richParagraphAdminComponents,
  smartRowAdmin,
} from '@/lib/adminFieldHelpers'
import {
  validateDocumentUrl,
  validateLinkHref,
  validateRequiredText,
  validateTextareaField,
} from '@/lib/adminValidators'

export const AcademicsPortal: GlobalConfig = {
  slug: 'academics-portal',
  label: 'Academics',
  admin: {
    group: '1. Content & Pages',
    description:
      'Edit Academic Calendar, Research Publications, Regulations, and Collaborative Programme pages.',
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
          label: '1. Academic Calendar',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'calendarHeading', type: 'text', defaultValue: 'Academic Calendar', validate: validateRequiredText('Calendar Heading', 2, 160), admin: { width: '50%' } },
                { name: 'calendarAccordionTitle', type: 'text', defaultValue: 'Academic Calendar', validate: validateRequiredText('Accordion Title', 2, 160), admin: { width: '50%' } },
              ],
            },
            {
              name: 'calendarFiles',
              type: 'array',
              label: 'Calendar PDF Downloads',
              admin: smartRowAdmin,
              fields: [
                { name: 'label', type: 'text', required: true, validate: validateRequiredText('Calendar Label', 2, 240) },
                {
                  type: 'row',
                  fields: [
                    pdfUploadField('pdfFile', 'Upload Calendar PDF', '50%'),
                    { name: 'pdfUrl', type: 'text', label: 'Or Calendar PDF URL', validate: validateDocumentUrl('Calendar PDF URL'), admin: { width: '50%' } },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: '2. Research Publications',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'publicationsHeading', type: 'text', defaultValue: 'Publications', validate: validateRequiredText('Publications Heading', 2, 160), admin: { width: '40%' } },
                {
                  name: 'publicationsBoxTitle',
                  type: 'text',
                  defaultValue: 'List of Research Publications from 2015 to till date',
                  validate: validateRequiredText('Box Title', 2, 240),
                  admin: { width: '60%' },
                },
              ],
            },
            {
              name: 'publicationsList',
              type: 'array',
              label: 'Publication Citations',
              admin: smartRowAdmin,
              fields: [
                { name: 'citation', type: 'textarea', required: true, validate: validateTextareaField('Citation', { required: true, maxLen: 2000 }), admin: { components: richParagraphAdminComponents } },
                { name: 'doiUrl', type: 'text', label: 'DOI / Reference URL (Optional)', validate: validateLinkHref('DOI URL', { allowHash: false }) },
              ],
            },
          ],
        },
        {
          label: '3. Regulations',
          fields: [
            { name: 'regulationsHeading', type: 'text', defaultValue: 'Regulations', validate: validateRequiredText('Regulations Heading', 2, 160) },
            { name: 'regulationsContent', type: 'textarea', defaultValue: 'Page Under Construction', validate: validateTextareaField('Regulations Content', { maxLen: 10000 }), admin: { components: richParagraphAdminComponents } },
            { name: 'regulationsRichContent', type: 'richText', label: 'Visual Rich Text (Optional)' },
            {
              name: 'regulationsFiles',
              type: 'array',
              label: 'Regulation PDFs (Optional)',
              admin: smartRowAdmin,
              fields: [
                { name: 'label', type: 'text', required: true, validate: validateRequiredText('Document Label', 2, 240) },
                {
                  type: 'row',
                  fields: [
                    pdfUploadField('pdfFile', 'Upload Regulation PDF', '50%'),
                    { name: 'pdfUrl', type: 'text', label: 'Or PDF URL', validate: validateDocumentUrl('PDF URL'), admin: { width: '50%' } },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: '4. Collaborative Programme',
          fields: [
            { name: 'collaborativeHeading', type: 'text', defaultValue: 'Colloborative Programme', validate: validateRequiredText('Collaborative Heading', 2, 160) },
            { name: 'collaborativeContent', type: 'textarea', defaultValue: 'Page Under Construction', validate: validateTextareaField('Collaborative Content', { maxLen: 10000 }), admin: { components: richParagraphAdminComponents } },
            { name: 'collaborativeRichContent', type: 'richText', label: 'Visual Rich Text (Optional)' },
            {
              name: 'collaborativeFiles',
              type: 'array',
              label: 'MoU / Programme Files (Optional)',
              admin: smartRowAdmin,
              fields: [
                { name: 'label', type: 'text', required: true, validate: validateRequiredText('Document Label', 2, 240) },
                {
                  type: 'row',
                  fields: [
                    pdfUploadField('pdfFile', 'Upload MoU PDF', '50%'),
                    { name: 'pdfUrl', type: 'text', label: 'Or PDF URL', validate: validateDocumentUrl('PDF URL'), admin: { width: '50%' } },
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

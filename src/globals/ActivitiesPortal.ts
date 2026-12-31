import type { GlobalConfig } from 'payload'
import {
  livePageBarField,
  pdfUploadField,
  richAndLegacyCollapsible,
  richParagraphAdminComponents,
  smartRowAdmin,
} from '@/lib/adminFieldHelpers'
import {
  validateDocumentUrl,
  validateRequiredText,
  validateSitePath,
  validateTextareaField,
} from '@/lib/adminValidators'

export const ActivitiesPortal: GlobalConfig = {
  slug: 'activities-portal',
  label: 'Activities & Cells',
  admin: {
    group: '1. Content & Pages',
    description:
      'Edit NSS, Co-Curricular, Extra-Curricular, Alumni, Placement Cell, Anti-Ragging, Srushti Enactus, Sankara Society, Community College, Student Activity, and Grievance Redressal.',
  },
  access: {
    read: () => true,
  },
  fields: [
    livePageBarField(),
    { name: 'overviewHeading', type: 'text', defaultValue: 'Activities', validate: validateRequiredText('Overview Heading', 2, 160) },
    {
      name: 'overviewIntro',
      type: 'textarea',
      validate: validateTextareaField('Overview Intro', { maxLen: 2000 }),
      admin: { components: richParagraphAdminComponents },
      defaultValue:
        'Sri Sankara Arts and Science College (Autonomous) offers a vibrant range of co-curricular, extra-curricular, social outreach, and career readiness cells to support holistic student development.',
    },
    {
      name: 'activitySections',
      type: 'array',
      label: 'All Activities Menu Pages',
      admin: smartRowAdmin,
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'title', type: 'text', required: true, validate: validateRequiredText('Section Title', 2, 200), admin: { width: '55%' } },
            { name: 'slug', type: 'text', required: true, validate: validateSitePath('Section Slug'), admin: { width: '45%' } },
          ],
        },
        { name: 'summary', type: 'textarea', label: 'Opening Summary Paragraph', validate: validateTextareaField('Summary', { maxLen: 2500 }), admin: { components: richParagraphAdminComponents } },
        {
          name: 'activityBullets',
          type: 'array',
          label: 'Key Highlights / Bullet Points',
          admin: smartRowAdmin,
          fields: [{ name: 'text', type: 'textarea', required: true, validate: validateTextareaField('Bullet Text', { required: true, maxLen: 1000 }), admin: { components: richParagraphAdminComponents } }],
        },
        {
          name: 'activityFiles',
          type: 'array',
          label: 'Reports / Circular PDFs',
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
        richAndLegacyCollapsible({ richLabel: 'Visual Content (Rich Text)' }),
      ],
    },
  ],
}

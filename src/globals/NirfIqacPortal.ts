import type { GlobalConfig } from 'payload'
import {
  livePageBarField,
  pdfUploadField,
  richAndLegacyCollapsible,
  smartRowAdmin,
} from '@/lib/adminFieldHelpers'
import { validateDocumentUrl, validateRequiredText, validateSitePath } from '@/lib/adminValidators'

export const NirfIqacPortal: GlobalConfig = {
  slug: 'nirf-iqac-portal',
  label: 'NIRF & IQAC',
  admin: {
    group: '1. Content & Pages',
    description:
      'Manage all NIRF reports (College & Overall), AICTE Mandatory Disclosure, NISP, Online Grievance, IQAC reports/minutes, and Mandatory Disclosure committees.',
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
          label: '1. NIRF, AICTE & NISP',
          fields: [
            {
              name: 'nirfCollegeFiles',
              type: 'array',
              label: 'NIRF College Reports (PDF)',
              admin: smartRowAdmin,
              fields: [
                { name: 'label', type: 'text', required: true, validate: validateRequiredText('Report Label', 2, 240) },
                {
                  type: 'row',
                  fields: [
                    pdfUploadField('pdfFile', 'Upload PDF File', '50%'),
                    { name: 'pdfUrl', type: 'text', label: 'Or PDF URL', validate: validateDocumentUrl('NIRF College PDF URL'), admin: { width: '50%' } },
                  ],
                },
              ],
            },
            {
              name: 'nirfOverallFiles',
              type: 'array',
              label: 'NIRF Overall Reports (PDF)',
              admin: smartRowAdmin,
              fields: [
                { name: 'label', type: 'text', required: true, validate: validateRequiredText('Report Label', 2, 240) },
                {
                  type: 'row',
                  fields: [
                    pdfUploadField('pdfFile', 'Upload PDF File', '50%'),
                    { name: 'pdfUrl', type: 'text', label: 'Or PDF URL', validate: validateDocumentUrl('NIRF Overall PDF URL'), admin: { width: '50%' } },
                  ],
                },
              ],
            },
            {
              name: 'aicteFiles',
              type: 'array',
              label: 'AICTE Mandatory Disclosure PDFs',
              admin: smartRowAdmin,
              fields: [
                { name: 'label', type: 'text', required: true, validate: validateRequiredText('AICTE Document Label', 2, 240) },
                {
                  type: 'row',
                  fields: [
                    pdfUploadField('pdfFile', 'Upload PDF File', '50%'),
                    { name: 'pdfUrl', type: 'text', label: 'Or PDF URL', validate: validateDocumentUrl('AICTE PDF URL'), admin: { width: '50%' } },
                  ],
                },
              ],
            },
            {
              name: 'nispFiles',
              type: 'array',
              label: 'NISP Documents',
              admin: smartRowAdmin,
              fields: [
                { name: 'label', type: 'text', required: true, validate: validateRequiredText('NISP Document Label', 2, 240) },
                {
                  type: 'row',
                  fields: [
                    pdfUploadField('pdfFile', 'Upload PDF File', '50%'),
                    { name: 'pdfUrl', type: 'text', label: 'Or PDF URL', validate: validateDocumentUrl('NISP PDF URL'), admin: { width: '50%' } },
                  ],
                },
              ],
            },
            richAndLegacyCollapsible({
              richName: 'nirfLandingRichContent',
              richLabel: 'NIRF Landing Page Content (Visual Editor)',
              overrideName: null,
              htmlName: 'nirfLandingHtml',
              label: 'NIRF Overview Text (Visual Editor / Legacy HTML)',
            }),
            richAndLegacyCollapsible({
              richName: 'grievanceRichContent',
              richLabel: 'Online Grievance Page Content (Visual Editor)',
              overrideName: null,
              htmlName: 'grievanceMechanismHtml',
              label: 'Online Grievance Mechanism Text (Visual Editor / Legacy HTML)',
            }),
          ],
        },
        {
          label: '2. IQAC (AQAR, Minutes, SSR)',
          fields: [
            {
              name: 'iqacSections',
              type: 'array',
              label: 'All IQAC Menu Pages',
              admin: smartRowAdmin,
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'title', type: 'text', required: true, validate: validateRequiredText('IQAC Page Title', 2, 200), admin: { width: '55%' } },
                    { name: 'slug', type: 'text', required: true, validate: validateSitePath('IQAC Route Slug'), admin: { width: '45%' } },
                  ],
                },
                {
                  name: 'iqacFiles',
                  type: 'array',
                  label: 'Attached PDF Reports',
                  admin: smartRowAdmin,
                  fields: [
                    { name: 'label', type: 'text', required: true, validate: validateRequiredText('Report Label', 2, 240) },
                    {
                      type: 'row',
                      fields: [
                        pdfUploadField('pdfFile', 'Upload PDF Report', '50%'),
                        { name: 'pdfUrl', type: 'text', label: 'Or PDF URL', validate: validateDocumentUrl('IQAC PDF URL'), admin: { width: '50%' } },
                      ],
                    },
                  ],
                },
                richAndLegacyCollapsible({ richLabel: 'Visual IQAC Page Content' }),
              ],
            },
          ],
        },
        {
          label: '3. Mandatory Disclosure Committees',
          fields: [
            {
              name: 'mandatorySections',
              type: 'array',
              label: 'Mandatory Disclosure Committee Pages',
              admin: smartRowAdmin,
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'title', type: 'text', required: true, validate: validateRequiredText('Committee Title', 2, 200), admin: { width: '55%' } },
                    { name: 'slug', type: 'text', required: true, validate: validateSitePath('Committee Route Slug'), admin: { width: '45%' } },
                  ],
                },
                {
                  name: 'mandatoryFiles',
                  type: 'array',
                  label: 'Committee Minutes PDFs',
                  admin: smartRowAdmin,
                  fields: [
                    { name: 'label', type: 'text', required: true, validate: validateRequiredText('Minutes Label', 2, 240) },
                    {
                      type: 'row',
                      fields: [
                        pdfUploadField('pdfFile', 'Upload PDF Report', '50%'),
                        { name: 'pdfUrl', type: 'text', label: 'Or PDF URL', validate: validateDocumentUrl('Committee PDF URL'), admin: { width: '50%' } },
                      ],
                    },
                  ],
                },
                richAndLegacyCollapsible({ richLabel: 'Visual Committee Page Content' }),
              ],
            },
          ],
        },
      ],
    },
  ],
}

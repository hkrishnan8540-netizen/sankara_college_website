import type { GlobalConfig } from 'payload'
import {
  livePageBarField,
  pdfUploadField,
  richAndLegacyCollapsible,
  smartRowAdmin,
} from '@/lib/adminFieldHelpers'
import { validateDocumentUrl, validateRequiredText, validateSlug } from '@/lib/adminValidators'

export const MediaPortal: GlobalConfig = {
  slug: 'media-portal',
  label: 'Radio & Archives',
  admin: {
    group: '2. Media & Updates',
    description:
      'Edit Radio Enabled Learning (Chapters 1–8) and Media Archives alongside News, Events, Circulars & Gallery.',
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
          label: '1. Radio Enabled Learning',
          fields: [
            { name: 'radioHeading', type: 'text', defaultValue: 'Radio Enabled Learning', validate: validateRequiredText('Radio Heading', 2, 160) },
            richAndLegacyCollapsible({
              richName: 'radioOverviewRichContent',
              richLabel: 'Visual Overview Content (Rich Text)',
              overrideName: null,
              htmlName: 'radioOverviewHtml',
              label: 'Radio Overview Content (Visual Editor / Legacy HTML)',
            }),
            {
              name: 'radioChapters',
              type: 'array',
              label: 'Radio Chapters (1–8)',
              admin: smartRowAdmin,
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'title', type: 'text', required: true, validate: validateRequiredText('Chapter Title', 2, 160), admin: { width: '55%' } },
                    { name: 'slug', type: 'text', required: true, validate: validateSlug('Chapter Slug'), admin: { width: '45%' } },
                  ],
                },
                {
                  name: 'radioFiles',
                  type: 'array',
                  label: 'Chapter Lectures / PDFs',
                  admin: smartRowAdmin,
                  fields: [
                    { name: 'label', type: 'text', required: true, validate: validateRequiredText('Lecture Label', 2, 240) },
                    {
                      type: 'row',
                      fields: [
                        pdfUploadField('pdfFile', 'Upload Lecture PDF / File', '50%'),
                        { name: 'fileUrl', type: 'text', label: 'Or Lecture File URL', validate: validateDocumentUrl('Lecture File URL'), admin: { width: '50%' } },
                      ],
                    },
                  ],
                },
                richAndLegacyCollapsible({ richLabel: 'Chapter Notes (Visual Editor)' }),
              ],
            },
          ],
        },
        {
          label: '2. Media Archives',
          fields: [
            { name: 'archivesHeading', type: 'text', defaultValue: 'Archives', validate: validateRequiredText('Archives Heading', 2, 160) },
            {
              name: 'archiveFiles',
              type: 'array',
              label: 'Archived Documents',
              admin: smartRowAdmin,
              fields: [
                { name: 'label', type: 'text', required: true, validate: validateRequiredText('Archive Label', 2, 240) },
                {
                  type: 'row',
                  fields: [
                    pdfUploadField('pdfFile', 'Upload Archived PDF', '50%'),
                    { name: 'pdfUrl', type: 'text', label: 'Or PDF URL', validate: validateDocumentUrl('Archive PDF URL'), admin: { width: '50%' } },
                  ],
                },
              ],
            },
            richAndLegacyCollapsible({
              richName: 'archivesRichContent',
              richLabel: 'Visual Archives Intro (Rich Text)',
              overrideName: null,
              htmlName: 'archivesHtml',
              label: 'Archives Intro Text (Visual Editor / Legacy HTML)',
            }),
          ],
        },
      ],
    },
  ],
}

import type { CollectionConfig } from 'payload'
import {
  autoSlugBeforeValidate,
  livePageBarField,
  richAndLegacyCollapsible,
  richParagraphAdminComponents,
  smartRowAdmin,
} from '@/lib/adminFieldHelpers'
import {
  validateIntegerRange,
  validateOptionalText,
  validateRequiredText,
  validateSitePath,
  validateSlug,
  validateTextareaField,
} from '@/lib/adminValidators'

export const Courses: CollectionConfig = {
  slug: 'courses',
  labels: {
    singular: 'Course',
    plural: 'Courses',
  },
  admin: {
    useAsTitle: 'title',
    group: '1. Content & Pages',
    defaultColumns: ['title', 'level', 'duration', 'pagePath', 'sortOrder'],
    description: 'Edit Under Graduate (UG), Post Graduate (PG), eligibility, duration, and semester curriculum.',
  },
  access: {
    read: () => true,
  },
  hooks: {
    beforeValidate: [autoSlugBeforeValidate('title', 'slug', 'courses')],
  },
  fields: [
    livePageBarField(),
    {
      type: 'tabs',
      tabs: [
        {
          label: '1. Course Overview',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'title',
                  type: 'text',
                  required: true,
                  validate: validateRequiredText('Course Title', 2, 200),
                  admin: { width: '55%' },
                },
                {
                  name: 'slug',
                  type: 'text',
                  required: true,
                  unique: true,
                  index: true,
                  validate: validateSlug('Course Slug'),
                  admin: { width: '45%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'level',
                  type: 'select',
                  required: true,
                  admin: { width: '34%' },
                  options: [
                    { label: 'Under Graduate (UG)', value: 'UG' },
                    { label: 'Post Graduate (PG)', value: 'PG' },
                    { label: 'Research (Ph.D / M.Phil)', value: 'Research' },
                  ],
                },
                {
                  name: 'departmentName',
                  type: 'text',
                  validate: validateOptionalText('Department Name', 160),
                  admin: { width: '33%' },
                },
                {
                  name: 'pagePath',
                  type: 'text',
                  required: true,
                  validate: validateSitePath('Course Page Path'),
                  admin: {
                    width: '33%',
                    description: 'e.g. courses/under-graduate/b-sc-computer-science',
                  },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'duration',
                  type: 'text',
                  defaultValue: '3 Years (6 Semesters)',
                  validate: validateOptionalText('Duration', 120),
                  admin: { width: '60%' },
                },
                {
                  name: 'sortOrder',
                  type: 'number',
                  defaultValue: 0,
                  validate: validateIntegerRange('Sort Order', 0, 10000),
                  admin: { width: '40%' },
                },
              ],
            },
            {
              name: 'eligibility',
              type: 'textarea',
              validate: validateTextareaField('Eligibility', { maxLen: 2000 }),
              admin: { components: richParagraphAdminComponents },
            },
          ],
        },
        {
          label: '2. Semester-Wise Curriculum',
          fields: [
            {
              name: 'semesters',
              type: 'array',
              label: 'Semesters Accordion',
              admin: smartRowAdmin,
              fields: [
                {
                  name: 'semesterTitle',
                  type: 'text',
                  required: true,
                  validate: validateRequiredText('Semester Title', 2, 120),
                },
                {
                  name: 'subjects',
                  type: 'array',
                  label: 'Subjects in Semester',
                  admin: smartRowAdmin,
                  fields: [
                    {
                      name: 'subjectName',
                      type: 'text',
                      required: true,
                      validate: validateRequiredText('Subject Name', 1, 240),
                    },
                  ],
                },
              ],
            },
            richAndLegacyCollapsible({
              richName: 'overviewRichContent',
              richLabel: 'Optional Course Overview Note (Shown above Semesters)',
              overrideName: null,
              htmlName: 'overviewHtml',
              label: 'Additional Course Notes (Visual Editor / Legacy HTML)',
            }),
          ],
        },
      ],
    },
  ],
}

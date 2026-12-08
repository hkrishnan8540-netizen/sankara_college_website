import type { CollectionConfig } from 'payload'
import {
  validateEmailField,
  validateOptionalText,
  validatePhone,
  validateRequiredText,
  validateTextareaField,
} from '@/lib/adminValidators'

export const AdmissionApplications: CollectionConfig = {
  slug: 'admission-applications',
  labels: {
    singular: 'Admission Application',
    plural: 'Admissions Inbox',
  },
  admin: {
    useAsTitle: 'applicantName',
    group: '3. Form Submissions',
    defaultColumns: ['applicationNumber', 'applicantName', 'programLevel', 'courseApplied', 'status', 'createdAt'],
  },
  access: {
    create: () => true,
    read: ({ req: { user } }) => Boolean(user),
    update: ({ req: { user } }) => Boolean(user),
    delete: ({ req: { user } }) => Boolean(user),
  },
  fields: [
    {
      name: 'applicationNumber',
      type: 'text',
      unique: true,
      admin: { readOnly: true },
    },
    {
      name: 'applicantName',
      type: 'text',
      required: true,
      validate: validateRequiredText('Applicant Name', 2, 160),
    },
    {
      name: 'email',
      type: 'email',
      required: true,
      validate: validateEmailField('Applicant Email', true),
    },
    {
      name: 'phone',
      type: 'text',
      required: true,
      validate: validatePhone('Phone Number', true),
    },
    {
      name: 'dateOfBirth',
      type: 'text',
      validate: validateOptionalText('Date of Birth', 40),
    },
    {
      name: 'gender',
      type: 'select',
      options: [
        { label: 'Male', value: 'male' },
        { label: 'Female', value: 'female' },
        { label: 'Other', value: 'other' },
      ],
    },
    {
      name: 'programLevel',
      type: 'select',
      required: true,
      options: [
        { label: 'Under Graduate (UG)', value: 'UG' },
        { label: 'Post Graduate (PG)', value: 'PG' },
      ],
    },
    {
      name: 'courseApplied',
      type: 'text',
      required: true,
      validate: validateRequiredText('Course Applied', 2, 160),
    },
    {
      name: 'lastQualifyingExam',
      type: 'text',
      validate: validateOptionalText('Last Qualifying Exam', 160),
    },
    {
      name: 'marksPercentage',
      type: 'text',
      validate: validateOptionalText('Marks Percentage', 30),
    },
    {
      name: 'guardianName',
      type: 'text',
      validate: validateOptionalText('Guardian Name', 160),
    },
    {
      name: 'guardianPhone',
      type: 'text',
      validate: validatePhone('Guardian Phone'),
    },
    {
      name: 'address',
      type: 'textarea',
      validate: validateTextareaField('Address', { maxLen: 1000 }),
    },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'pending',
      options: [
        { label: 'Pending Review', value: 'pending' },
        { label: 'Under Review', value: 'under-review' },
        { label: 'Shortlisted', value: 'shortlisted' },
        { label: 'Admitted', value: 'admitted' },
        { label: 'Rejected', value: 'rejected' },
      ],
    },
    {
      name: 'adminNotes',
      type: 'textarea',
    },
  ],
}

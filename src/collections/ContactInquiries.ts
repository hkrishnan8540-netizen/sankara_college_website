import type { CollectionConfig } from 'payload'
import {
  validateEmailField,
  validateOptionalText,
  validatePhone,
  validateRequiredText,
  validateTextareaField,
} from '@/lib/adminValidators'

export const ContactInquiries: CollectionConfig = {
  slug: 'contact-inquiries',
  labels: {
    singular: 'Contact Enquiry',
    plural: 'Contact Enquiries',
  },
  admin: {
    useAsTitle: 'name',
    group: '3. Form Submissions',
    defaultColumns: ['inquiryType', 'name', 'email', 'phone', 'status', 'createdAt'],
  },
  access: {
    create: () => true,
    read: ({ req: { user } }) => Boolean(user),
    update: ({ req: { user } }) => Boolean(user),
    delete: ({ req: { user } }) => Boolean(user),
  },
  fields: [
    {
      name: 'inquiryType',
      type: 'select',
      required: true,
      defaultValue: 'contact',
      options: [
        { label: 'Contact Enquiry', value: 'contact' },
        { label: 'Online Grievance', value: 'grievance' },
        { label: 'Fee Payment Record', value: 'fee-payment' },
      ],
    },
    {
      name: 'name',
      type: 'text',
      required: true,
      validate: validateRequiredText('Name', 2, 160),
    },
    {
      name: 'email',
      type: 'email',
      validate: validateEmailField('Email Address'),
    },
    {
      name: 'phone',
      type: 'text',
      validate: validatePhone('Phone Number'),
    },
    {
      name: 'address',
      type: 'text',
      validate: validateOptionalText('Address', 300),
    },
    {
      name: 'subjectOrRegNo',
      type: 'text',
      label: 'Subject / Student Reg. No.',
      validate: validateOptionalText('Subject / Reg. No.', 160),
    },
    {
      name: 'feeSummary',
      type: 'text',
      label: 'Fee Details (if applicable)',
      validate: validateOptionalText('Fee Summary', 300),
    },
    {
      name: 'message',
      type: 'textarea',
      validate: validateTextareaField('Message', { maxLen: 4000 }),
    },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'new',
      options: [
        { label: 'New', value: 'new' },
        { label: 'In Progress', value: 'in-progress' },
        { label: 'Resolved', value: 'resolved' },
      ],
    },
    {
      name: 'adminReplyNotes',
      type: 'textarea',
      validate: validateTextareaField('Admin Reply Notes', { maxLen: 4000 }),
    },
  ],
}

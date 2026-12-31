import type { GlobalConfig } from 'payload'
import {
  imageUploadField,
  livePageBarField,
  pdfUploadField,
  richParagraphAdminComponents,
  smartRowAdmin,
} from '@/lib/adminFieldHelpers'
import {
  validateBankAccount,
  validateDocumentUrl,
  validateEmail,
  validateIfsc,
  validateLinkHref,
  validateOptionalText,
  validatePhone,
  validateRequiredText,
  validateTextareaField,
} from '@/lib/adminValidators'

export const AdmissionsPortal: GlobalConfig = {
  slug: 'admissions-portal',
  label: 'Admissions & Fees',
  admin: {
    group: '1. Content & Pages',
    description:
      'Edit Online Admission Registration, Admission Procedure, Fee Structure, Bank Accounts, Downloadable Forms, and Fees Payment Gateway.',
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
          label: '1. Online Admission',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'onlineTitle', type: 'text', defaultValue: 'Online Admission Registration', validate: validateRequiredText('Online Title', 2, 200), admin: { width: '50%' } },
                {
                  name: 'onlineSubtitle',
                  type: 'text',
                  defaultValue: 'Sri Sankara Arts & Science College Online Admission Registration',
                  validate: validateOptionalText('Online Subtitle', 240),
                  admin: { width: '50%' },
                },
              ],
            },
            {
              name: 'onlineAddress',
              type: 'textarea',
              validate: validateTextareaField('Online Address', { maxLen: 1000 }),
              defaultValue: 'Sri Sankara Arts & Science College (Autonomous)\nEnathur, Kancheepuram – 631561',
            },
            {
              type: 'row',
              fields: [
                { name: 'applyNowLabel', type: 'text', defaultValue: 'Apply Now', validate: validateRequiredText('Apply Now Label', 1, 80), admin: { width: '25%' } },
                { name: 'applyNowUrl', type: 'text', defaultValue: 'https://sankaracollege.in', validate: validateLinkHref('Apply Now URL', { required: true, allowHash: false }), admin: { width: '40%' } },
                { name: 'admissionEnquiryPhone', type: 'text', defaultValue: '044 27264066', validate: validatePhone('Admission Enquiry Phone'), admin: { width: '35%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'feeDetailsPrompt',
                  type: 'text',
                  defaultValue: 'For fee details UG/PG programmes click the link',
                  validate: validateOptionalText('Fee Details Prompt', 200),
                  admin: { width: '34%' },
                },
                { name: 'feeDetailsPdfLabel', type: 'text', defaultValue: 'Fee Details', validate: validateOptionalText('Fee PDF Label', 120), admin: { width: '16%' } },
                pdfUploadField('feeDetailsPdfFile', 'Upload Fee Details PDF', '25%'),
                {
                  name: 'feeDetailsPdfUrl',
                  type: 'text',
                  defaultValue: '/wp-uploads/2024/05/courses-offered-30-04-2024-1.pdf',
                  validate: validateDocumentUrl('Fee Details PDF URL'),
                  admin: { width: '25%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'bankBoxHeading', type: 'text', defaultValue: 'Account Details:', validate: validateOptionalText('Account Box Heading', 120), admin: { width: '35%' } },
                { name: 'admissionContactHeading', type: 'text', defaultValue: 'Admission contact details:', validate: validateOptionalText('Admission Contact Heading', 160), admin: { width: '65%' } },
              ],
            },
            {
              name: 'bankBoxIntro',
              type: 'text',
              validate: validateOptionalText('Account Intro Text', 400),
              defaultValue:
                'Account Details for Admission/Online Fees Payment to be made to the following College Account Mentioned below:',
            },
            {
              type: 'row',
              fields: [
                { name: 'bankAccountName', type: 'text', defaultValue: 'Sri Sankara Arts & Science College', validate: validateOptionalText('Bank Account Name', 200), admin: { width: '40%' } },
                { name: 'bankAccountNumber', type: 'text', defaultValue: '510320373', validate: validateBankAccount('Bank Account Number'), admin: { width: '30%' } },
                { name: 'bankIfscCode', type: 'text', defaultValue: 'IDIB000S145', validate: validateIfsc('Bank IFSC Code'), admin: { width: '30%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'bankName', type: 'text', defaultValue: 'Indian Bank', admin: { width: '40%' } },
                { name: 'bankBranch', type: 'text', defaultValue: 'Sri Sankara College Branch, Enathur, Kanchipuram.', admin: { width: '60%' } },
              ],
            },
          ],
        },
        {
          label: '2. Admission Procedure',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'procedureHeading', type: 'text', defaultValue: 'Admission Procedure', admin: { width: '45%' } },
                { name: 'applicationCostText', type: 'text', defaultValue: 'UG Rs.250/- PG Rs.300/- M.B.A- Rs.500/-', admin: { width: '55%' } },
              ],
            },
            {
              name: 'downloadingNoteText',
              type: 'textarea',
              admin: { components: richParagraphAdminComponents },
              defaultValue:
                'can be downloaded from our website www.sankaracollege.edu.in and can be sent to the college along a DD towards the cost of the form.',
            },
            {
              name: 'requiredCertificates',
              type: 'array',
              label: 'Original Certificates to be Produced',
              admin: smartRowAdmin,
              fields: [{ name: 'text', type: 'text', required: true }],
            },
            { name: 'verificationNote', type: 'textarea', admin: { components: richParagraphAdminComponents } },
            { name: 'feesPolicyText', type: 'textarea', admin: { components: richParagraphAdminComponents } },
            { name: 'freeEducationHeading', type: 'text', defaultValue: 'Madras University Students Free Education Programme' },
            { name: 'freeEducationText', type: 'textarea', admin: { components: richParagraphAdminComponents } },
            { name: 'scholarshipsHeading', type: 'text', defaultValue: 'Scholarships' },
            { name: 'scholarshipsText', type: 'textarea', admin: { components: richParagraphAdminComponents } },
            { name: 'hostelHeading', type: 'text', defaultValue: 'Hostel Facilities' },
            { name: 'hostelText', type: 'textarea', admin: { components: richParagraphAdminComponents } },
            { name: 'canteenHeading', type: 'text', defaultValue: 'Canteen' },
            { name: 'canteenText', type: 'textarea', admin: { components: richParagraphAdminComponents } },
            { name: 'busPolicyIntro', type: 'textarea', admin: { components: richParagraphAdminComponents } },
            {
              name: 'busRoutes',
              type: 'array',
              label: 'College Bus Routes',
              admin: smartRowAdmin,
              fields: [{ name: 'route', type: 'text', required: true }],
            },
            { name: 'disciplineText', type: 'textarea', admin: { components: richParagraphAdminComponents } },
            { name: 'lastDateText', type: 'textarea', admin: { components: richParagraphAdminComponents } },
            {
              type: 'row',
              fields: [
                { name: 'contactOfficePhone', type: 'text', defaultValue: '044-27264066', validate: validatePhone('Office Phone'), admin: { width: '50%' } },
                { name: 'contactOfficeEmail', type: 'text', defaultValue: 'admin@sankaracollege.edu.in', validate: validateEmail('Office Email'), admin: { width: '50%' } },
              ],
            },
          ],
        },
        {
          label: '3. Fee Structure',
          fields: [
            { name: 'feeStructureHeading', type: 'text', defaultValue: 'Fee Structure', validate: validateRequiredText('Fee Structure Heading', 2, 160) },
            {
              type: 'row',
              fields: [
                imageUploadField({ name: 'feeStructureImage', label: 'Fee Structure Schedule Image', width: '50%' }),
                { name: 'feeStructureLinkUrl', type: 'text', defaultValue: '/wp-uploads/2026/05/college-fees-2026-2027.jpeg', validate: validateLinkHref('Fee Structure Link'), admin: { width: '50%' } },
              ],
            },
            { name: 'feeStructureNotes', type: 'textarea', validate: validateTextareaField('Fee Structure Notes', { maxLen: 4000 }), admin: { components: richParagraphAdminComponents } },
            {
              name: 'feeStructureAttachments',
              type: 'array',
              label: 'Additional Fee Structure PDFs',
              admin: smartRowAdmin,
              fields: [
                { name: 'label', type: 'text', required: true, validate: validateRequiredText('Attachment Label', 2, 240) },
                {
                  type: 'row',
                  fields: [
                    pdfUploadField('pdfFile', 'Upload Fee PDF', '50%'),
                    { name: 'fileUrl', type: 'text', label: 'Or Fee PDF URL', validate: validateDocumentUrl('Fee PDF URL'), admin: { width: '50%' } },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: '4. Exam & Semester Accounts',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'examHeading', type: 'text', defaultValue: 'Examination Account', admin: { width: '50%' } },
                { name: 'examCollegeTitle', type: 'text', defaultValue: 'Sri Sankara Arts & Science College', admin: { width: '50%' } },
              ],
            },
            {
              name: 'examAddress',
              type: 'textarea',
              defaultValue: 'Sri Sankara Arts & Science College (Autonomous)\nEnathur, Kancheepuram – 631561',
            },
            {
              name: 'examIntro',
              type: 'text',
              defaultValue: 'Account Details for Examination Fees Payment to be made to the following College Account Mentioned below:',
            },
            {
              type: 'row',
              fields: [
                { name: 'examAccountName', type: 'text', defaultValue: 'Sri Sankara Arts & Science College', validate: validateOptionalText('Exam Account Name', 200), admin: { width: '40%' } },
                { name: 'examAccountNo', type: 'text', validate: validateBankAccount('Exam Account Number'), admin: { width: '30%' } },
                { name: 'examIfsc', type: 'text', defaultValue: 'IDIB000S145', validate: validateIfsc('Exam IFSC'), admin: { width: '30%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'examBankName', type: 'text', defaultValue: 'Indian Bank', admin: { width: '30%' } },
                { name: 'examBranch', type: 'text', defaultValue: 'SCSVM University Campus – Enathur, Kanchipuram.', admin: { width: '35%' } },
                { name: 'examPayLabel', type: 'text', defaultValue: 'Click here to pay', admin: { width: '15%' } },
                { name: 'examPayUrl', type: 'text', validate: validateLinkHref('Exam Pay URL', { allowHash: false }), admin: { width: '20%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'semHeading', type: 'text', defaultValue: 'Semester Account', admin: { width: '50%' } },
                { name: 'semCollegeTitle', type: 'text', defaultValue: 'Sri Sankara Arts & Science College', admin: { width: '50%' } },
              ],
            },
            {
              name: 'semAddress',
              type: 'textarea',
              defaultValue: 'Sri Sankara Arts & Science College (Autonomous)\nEnathur, Kancheepuram – 631561',
            },
            {
              name: 'semIntro',
              type: 'text',
              defaultValue: 'Account Details for Semester Fees Payment to be made to the following College Account Mentioned below:',
            },
            {
              type: 'row',
              fields: [
                { name: 'semAccountName', type: 'text', defaultValue: 'Sri Sankara Arts & Science College', validate: validateOptionalText('Semester Account Name', 200), admin: { width: '40%' } },
                { name: 'semAccountNo', type: 'text', defaultValue: '510320373', validate: validateBankAccount('Semester Account Number'), admin: { width: '30%' } },
                { name: 'semIfsc', type: 'text', defaultValue: 'IDIB000S145', validate: validateIfsc('Semester IFSC'), admin: { width: '30%' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'semBankName', type: 'text', defaultValue: 'Indian Bank', admin: { width: '30%' } },
                { name: 'semBranch', type: 'text', defaultValue: 'SCSVM University Campus – Enathur, Kanchipuram.', admin: { width: '35%' } },
                { name: 'semPayLabel', type: 'text', defaultValue: 'Click here to pay', admin: { width: '15%' } },
                { name: 'semPayUrl', type: 'text', defaultValue: 'https://eps.eshiksa.net/DirectFeesv3/SriSankaraSemester', validate: validateLinkHref('Semester Pay URL', { allowHash: false }), admin: { width: '20%' } },
              ],
            },
          ],
        },
        {
          label: '5. Downloads & Committee Minutes',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'downloadsPageHeading', type: 'text', defaultValue: 'Download Applications', validate: validateRequiredText('Downloads Page Heading', 2, 160), admin: { width: '50%' } },
                { name: 'downloadsAccordionHeading', type: 'text', defaultValue: 'Download Applications', validate: validateRequiredText('Accordion Heading', 2, 160), admin: { width: '50%' } },
              ],
            },
            {
              name: 'applicationFiles',
              type: 'array',
              label: 'Application Form PDFs',
              admin: smartRowAdmin,
              fields: [
                { name: 'label', type: 'text', required: true, validate: validateRequiredText('Form Label', 2, 240) },
                {
                  type: 'row',
                  fields: [
                    pdfUploadField('pdfFile', 'Upload Form PDF', '50%'),
                    { name: 'pdfUrl', type: 'text', label: 'Or Form PDF URL', validate: validateDocumentUrl('Form PDF URL'), admin: { width: '50%' } },
                  ],
                },
              ],
            },
            { name: 'minutesHeading', type: 'text', defaultValue: 'Minutes of the Admission Committee Meetings', validate: validateRequiredText('Minutes Heading', 2, 200) },
            {
              name: 'minutesFiles',
              type: 'array',
              label: 'Admission Committee Minutes PDFs',
              admin: smartRowAdmin,
              fields: [
                { name: 'label', type: 'text', required: true, validate: validateRequiredText('Minutes Label', 2, 240) },
                {
                  type: 'row',
                  fields: [
                    pdfUploadField('pdfFile', 'Upload Minutes PDF', '50%'),
                    { name: 'pdfUrl', type: 'text', label: 'Or Minutes PDF URL', validate: validateDocumentUrl('Minutes PDF URL'), admin: { width: '50%' } },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: '6. Online Fees Payment Gateway',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'gatewayHeading', type: 'text', defaultValue: 'Fees Payment Gateway', admin: { width: '50%' } },
                {
                  name: 'gatewaySubtitle',
                  type: 'text',
                  defaultValue: 'Sri Sankara Arts & Science College Fees Payment Gateway',
                  admin: { width: '50%' },
                },
              ],
            },
            {
              name: 'gatewayAddress',
              type: 'textarea',
              defaultValue: 'Sri Sankara Arts & Science College (Autonomous)\nEnathur, Kancheepuram – 631561',
            },
            { name: 'gatewayFormTitle', type: 'text', defaultValue: 'Fees Payment Gateway for UG/PG programmes' },
          ],
        },
      ],
    },
  ],
}

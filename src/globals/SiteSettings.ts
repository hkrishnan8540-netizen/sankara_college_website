import type { GlobalConfig, TextFieldSingleValidation } from 'payload'
import { imageUploadField, livePageBarField, smartRowAdmin } from '@/lib/adminFieldHelpers'
import {
  validateDocumentUrl,
  validateEmail,
  validateEmailField,
  validateLinkHref,
  validateOptionalText,
  validatePhone,
  validateRequiredText,
} from '@/lib/adminValidators'

/** Validates `extraContacts[].value` according to the sibling `kind` selector. */
const validateExtraContactValue: TextFieldSingleValidation = (val, opts) => {
  const base = validateRequiredText('Contact Value', 2, 200)(val, opts)
  if (base !== true) return base
  const sibling = (opts?.siblingData || {}) as { kind?: string }
  if (sibling.kind === 'email') {
    return validateEmail('Email')(val, opts)
  }
  if (sibling.kind === 'phone' || sibling.kind === 'fax') {
    return validatePhone(sibling.kind === 'fax' ? 'Fax' : 'Phone')(val, opts)
  }
  return true
}

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Site & Header Setup',
  admin: {
    group: '4. Design & Settings',
    description:
      'Control header branding, ticker alerts, Contact Us page details, and Footer links.',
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
          label: '1. Branding & Header',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'collegeName',
                  type: 'text',
                  required: true,
                  defaultValue: 'SRI SANKARA ARTS AND SCIENCE COLLEGE',
                  validate: validateRequiredText('College Name', 2, 200),
                  admin: { width: '50%' },
                },
                {
                  name: 'autonomousSubtitle',
                  type: 'text',
                  defaultValue: '(Autonomous) Enathur, Kanchipuram - 631 561',
                  validate: validateOptionalText('Autonomous Subtitle', 200),
                  admin: { width: '50%' },
                },
              ],
            },
            {
              name: 'affiliationText',
              type: 'text',
              defaultValue: 'Affiliated to University of Madras',
              validate: validateOptionalText('Affiliation Text', 200),
            },
            {
              type: 'row',
              fields: [
                imageUploadField({ name: 'logo', label: 'College Logo Banner', width: '34%' }),
                imageUploadField({ name: 'naacBadge', label: 'NAAC Accreditation Badge', width: '33%' }),
                imageUploadField({ name: 'isoBadge', label: 'ISO Certification Badge', width: '33%' }),
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'naacBadgeUrl',
                  type: 'text',
                  label: 'NAAC Badge Link (Optional)',
                  validate: validateLinkHref('NAAC Badge Link', { allowHash: false }),
                  admin: { width: '50%', description: 'Leave empty for non-clickable badge.' },
                },
                {
                  name: 'isoBadgeUrl',
                  type: 'text',
                  label: 'ISO Badge Link (Optional)',
                  validate: validateLinkHref('ISO Badge Link', { allowHash: false }),
                  admin: { width: '50%', description: 'Leave empty for non-clickable badge.' },
                },
              ],
            },
            {
              name: 'acharyaPortraits',
              type: 'array',
              label: 'Header Acharya Portraits',
              admin: smartRowAdmin,
              fields: [
                {
                  type: 'row',
                  fields: [
                    imageUploadField({ name: 'image', label: 'Portrait Photo', required: true, width: '50%' }),
                    {
                      name: 'altText',
                      type: 'text',
                      label: 'Caption / Alt Text',
                      admin: { width: '50%' },
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: '2. Ticker & Alerts',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'raggingBadgeLabel',
                  type: 'text',
                  defaultValue: 'National Ragging Prevention Programme',
                  validate: validateOptionalText('Ragging Badge Label', 200),
                  admin: { width: '50%' },
                },
                {
                  name: 'raggingBadgeUrl',
                  type: 'text',
                  defaultValue: '/wp-uploads/2024/06/antiragging-information.pdf',
                  validate: validateDocumentUrl('Ragging Programme URL'),
                  admin: { width: '50%' },
                },
              ],
            },
            {
              name: 'marqueeItems',
              type: 'array',
              label: 'Scrolling Notice Bar Items',
              admin: smartRowAdmin,
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'text',
                      type: 'text',
                      required: true,
                      validate: validateRequiredText('Notice Text', 2, 300),
                      admin: { width: '55%' },
                    },
                    {
                      name: 'href',
                      type: 'text',
                      required: true,
                      validate: validateLinkHref('Notice Link', { required: true }),
                      admin: { width: '45%' },
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'openInNewTab', type: 'checkbox', defaultValue: true },
                    { name: 'active', type: 'checkbox', defaultValue: true },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: '3. Contact Us & Map',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'addressTitle',
                  type: 'text',
                  defaultValue: 'Sri Sankara Arts & Science College',
                  admin: { width: '40%' },
                },
                {
                  name: 'addressLine2',
                  type: 'text',
                  defaultValue: '(Autonomous)',
                  admin: { width: '25%' },
                },
                {
                  name: 'addressLine3',
                  type: 'text',
                  defaultValue: 'Enathur, Kancheepuram - 631561',
                  admin: { width: '35%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'phone', type: 'text', defaultValue: '044 - 27264066', validate: validatePhone('Phone'), admin: { width: '25%' } },
                { name: 'fax', type: 'text', defaultValue: '044 - 27264066', validate: validatePhone('Fax'), admin: { width: '25%' } },
                {
                  name: 'websiteDisplay',
                  type: 'text',
                  defaultValue: 'sankaracollege.edu.in',
                  validate: validateOptionalText('Website Display', 120),
                  admin: { width: '25%' },
                },
                {
                  name: 'websiteUrl',
                  type: 'text',
                  defaultValue: '/',
                  validate: validateLinkHref('Website Link', { allowHash: false }),
                  admin: { width: '25%' },
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'generalEmail',
                  type: 'email',
                  defaultValue: 'admin@sankaracollege.edu.in',
                  validate: validateEmailField('General Email'),
                  admin: { width: '33%' },
                },
                {
                  name: 'principalEmail',
                  type: 'email',
                  defaultValue: 'Principal@sankaracollege.edu.in',
                  validate: validateEmailField('Principal Email'),
                  admin: { width: '34%' },
                },
                {
                  name: 'antiraggingEmail',
                  type: 'email',
                  defaultValue: 'antiragging@sankaracollege.edu.in',
                  validate: validateEmailField('Antiragging Email'),
                  admin: { width: '33%' },
                },
              ],
            },
            {
              type: 'collapsible',
              label: 'Footer Display Options (Tick Which Contact Us Items Show in Footer)',
              admin: {
                initCollapsed: false,
                description:
                  'Any Contact Us value edited above automatically updates both Contact Us and Website Footer when ticked below.',
              },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'showFooterAddress', type: 'checkbox', label: 'Show Address in Footer', defaultValue: true, admin: { width: '25%' } },
                    { name: 'showFooterPhone', type: 'checkbox', label: 'Show Phone in Footer', defaultValue: true, admin: { width: '25%' } },
                    { name: 'showFooterFax', type: 'checkbox', label: 'Show Fax in Footer', defaultValue: true, admin: { width: '25%' } },
                    { name: 'showFooterWebsite', type: 'checkbox', label: 'Show Website in Footer', defaultValue: true, admin: { width: '25%' } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'showFooterGeneralEmail', type: 'checkbox', label: 'Show General Email in Footer', defaultValue: true, admin: { width: '33%' } },
                    { name: 'showFooterPrincipalEmail', type: 'checkbox', label: 'Show Principal Email in Footer', defaultValue: false, admin: { width: '34%' } },
                    { name: 'showFooterAntiraggingEmail', type: 'checkbox', label: 'Show Antiragging Email in Footer', defaultValue: false, admin: { width: '33%' } },
                  ],
                },
              ],
            },
            {
              name: 'extraContacts',
              type: 'array',
              label: 'Additional Contact Us Entries (Phone, Email, Office)',
              admin: {
                ...smartRowAdmin,
                description:
                  'Add extra phone numbers, emails, or details to show on Contact Us and/or directly in the Website Footer.',
              },
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'kind',
                      type: 'select',
                      label: 'Type',
                      defaultValue: 'phone',
                      admin: { width: '20%' },
                      options: [
                        { label: 'Phone', value: 'phone' },
                        { label: 'Email', value: 'email' },
                        { label: 'Fax', value: 'fax' },
                        { label: 'Other', value: 'other' },
                      ],
                    },
                    {
                      name: 'label',
                      type: 'text',
                      label: 'Label (e.g. Admission Phone)',
                      required: true,
                      validate: validateRequiredText('Label', 1, 100),
                      admin: { width: '35%' },
                    },
                    {
                      name: 'value',
                      type: 'text',
                      label: 'Phone / Email / Detail',
                      required: true,
                      validate: validateExtraContactValue,
                      admin: { width: '45%' },
                    },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'showOnContactPage', type: 'checkbox', label: 'Show on Contact Us Page', defaultValue: true, admin: { width: '50%' } },
                    { name: 'showInFooter', type: 'checkbox', label: 'Show in Website Footer', defaultValue: true, admin: { width: '50%' } },
                  ],
                },
              ],
            },
            {
              name: 'googleMapEmbedUrl',
              type: 'text',
              label: 'Google Map Embed URL',
              validate: validateLinkHref('Google Map Embed URL', { allowHash: false }),
              defaultValue:
                'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3889.7564738062533!2d79.72963501533143!3d12.858999490929762!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a52c20c8ad79c01%3A0x83186bcefc0a18c4!2sSri%20Sankara%20Arts%20%26%20Science%20College!5e0!3m2!1sen!2sin!4v1588333767179!5m2!1sen!2sin',
            },
            {
              type: 'collapsible',
              label: 'Contact Page Headings & Labels',
              admin: { initCollapsed: true },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'addressCardHeading', type: 'text', defaultValue: 'Our Address', admin: { width: '33%' } },
                    { name: 'contactCardHeading', type: 'text', defaultValue: 'Contact Info', admin: { width: '34%' } },
                    { name: 'mailCardHeading', type: 'text', defaultValue: 'Mail Info', admin: { width: '33%' } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'enquiryFormHeading', type: 'text', defaultValue: 'Enquiry Form', admin: { width: '50%' } },
                    { name: 'submitButtonLabel', type: 'text', defaultValue: 'Submit', admin: { width: '50%' } },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: '4. Footer & Sidebar Widgets',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'quickLinksHeading',
                  type: 'text',
                  defaultValue: 'Quick Links',
                  admin: { width: '34%' },
                },
                {
                  name: 'contactHeading',
                  type: 'text',
                  defaultValue: 'Contact Us',
                  admin: { width: '33%' },
                },
                {
                  name: 'facilitiesHeading',
                  type: 'text',
                  defaultValue: 'Facilities',
                  label: 'Inner Sidebar Facilities Heading',
                  admin: { width: '33%' },
                },
              ],
            },
            {
              name: 'quickLinks',
              type: 'array',
              label: 'Footer Quick Links',
              admin: smartRowAdmin,
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'label', type: 'text', required: true, validate: validateRequiredText('Quick Link Label', 1, 120), admin: { width: '50%' } },
                    { name: 'href', type: 'text', required: true, validate: validateLinkHref('Quick Link URL', { required: true }), admin: { width: '50%' } },
                  ],
                },
              ],
            },
            {
              name: 'copyrightText',
              type: 'text',
              validate: validateOptionalText('Copyright Text', 240),
              defaultValue: 'Copyright © Sri Sankara Arts and Science College. All Rights Reserved',
            },
            {
              name: 'socialLinks',
              type: 'array',
              label: 'Footer Social Icons',
              admin: smartRowAdmin,
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'platform', type: 'text', required: true, validate: validateRequiredText('Platform', 2, 60), admin: { width: '30%' } },
                    imageUploadField({ name: 'icon', label: 'Social Icon', required: true, width: '35%' }),
                    { name: 'href', type: 'text', validate: validateLinkHref('Social Profile URL', { allowHash: false }), admin: { width: '35%', description: 'Enter the full social profile URL to display this icon.' } },
                  ],
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'radioWidgetTitle',
                  type: 'text',
                  defaultValue: 'Radio Enabled Learning',
                  validate: validateOptionalText('Radio Widget Title', 120),
                  admin: { width: '34%' },
                },
                imageUploadField({ name: 'radioWidgetImage', label: 'Radio Widget Photo', width: '33%' }),
                {
                  name: 'radioWidgetHref',
                  type: 'text',
                  defaultValue: '/media/radio-enabled-learning',
                  validate: validateLinkHref('Radio Widget URL', { allowHash: false }),
                  admin: { width: '33%' },
                },
              ],
            },
            {
              name: 'sidebarFacilities',
              type: 'array',
              label: 'Inner Page Sidebar Facilities Slider',
              admin: smartRowAdmin,
              fields: [
                {
                  type: 'row',
                  fields: [
                    imageUploadField({ name: 'image', label: 'Facility Photo', required: true, width: '35%' }),
                    { name: 'caption', type: 'text', required: true, validate: validateRequiredText('Caption', 2, 240), admin: { width: '40%' } },
                    {
                      name: 'href',
                      type: 'text',
                      defaultValue: '/about-us/the-campus',
                      validate: validateLinkHref('Facility Link', { allowHash: false }),
                      admin: { width: '25%' },
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    {
      name: 'siteBaseUrl',
      type: 'text',
      defaultValue: 'https://www.sankaracollege.edu.in',
      admin: { hidden: true },
    },
    {
      name: 'seoTitle',
      type: 'text',
      defaultValue: 'Sri Sankara Arts and Science College (Autonomous) | Enathur, Kanchipuram',
      admin: { hidden: true },
    },
    {
      name: 'seoTitleTemplate',
      type: 'text',
      defaultValue: '%s | Sri Sankara Arts and Science College',
      admin: { hidden: true },
    },
    {
      name: 'seoDescription',
      type: 'textarea',
      defaultValue:
        'Sri Sankara Arts and Science College (Autonomous), Enathur, Kanchipuram - 631 561, Affiliated to University of Madras, ISO 9001:2015 Certified.',
      admin: { hidden: true },
    },
    {
      name: 'favicon',
      type: 'upload',
      relationTo: 'media',
      admin: { hidden: true },
    },
    {
      name: 'innerBannerImage',
      type: 'upload',
      relationTo: 'media',
      admin: { hidden: true },
    },
  ],
}

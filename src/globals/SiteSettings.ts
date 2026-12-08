import type { GlobalConfig } from 'payload'
import { imageUploadField, livePageBarField, smartRowAdmin } from '@/lib/adminFieldHelpers'
import {
  validateDocumentUrl,
  validateEmailField,
  validateLinkHref,
  validateOptionalText,
  validatePhone,
  validateRequiredText,
  validateTextareaField,
} from '@/lib/adminValidators'

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Site, Header & SEO',
  admin: {
    group: '4. Design & Settings',
    description:
      'Control hosted website URL, SEO metadata, favicon, inner page banner, header badges/ticker, Contact Us page details, and Footer links.',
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
                    { name: 'href', type: 'text', defaultValue: '#', validate: validateLinkHref('Social Profile URL'), admin: { width: '35%' } },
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
        {
          label: '5. Hosting, Domain & SEO',
          fields: [
            {
              name: 'siteBaseUrl',
              type: 'text',
              label: 'Hosted Website Public URL (Domain)',
              defaultValue: 'https://www.sankaracollege.edu.in',
              validate: validateLinkHref('Hosted Website URL', { allowHash: false }),
              admin: {
                description:
                  'Your live hosted domain URL used for Canonical SEO tags, /sitemap.xml, and /robots.txt.',
              },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'seoTitle',
                  type: 'text',
                  label: 'Default Browser Title (Home)',
                  defaultValue: 'Sri Sankara Arts and Science College (Autonomous) | Enathur, Kanchipuram',
                  validate: validateOptionalText('SEO Title', 180),
                  admin: { width: '55%' },
                },
                {
                  name: 'seoTitleTemplate',
                  type: 'text',
                  label: 'Inner Page Title Suffix Template',
                  defaultValue: '%s | Sri Sankara Arts and Science College',
                  validate: validateOptionalText('SEO Title Template', 140),
                  admin: { width: '45%' },
                },
              ],
            },
            {
              name: 'seoDescription',
              type: 'textarea',
              label: 'Meta Description (Google Search Summary)',
              validate: validateTextareaField('SEO Description', { maxLen: 400 }),
              defaultValue:
                'Sri Sankara Arts and Science College (Autonomous), Enathur, Kanchipuram - 631 561, Affiliated to University of Madras, ISO 9001:2015 Certified.',
              admin: { rows: 3 },
            },
            {
              type: 'row',
              fields: [
                imageUploadField({ name: 'favicon', label: 'Site Favicon Icon (Optional)', width: '50%' }),
                imageUploadField({
                  name: 'innerBannerImage',
                  label: 'Inner Pages Top Banner Photo',
                  width: '50%',
                  description: 'Default campus banner photo shown behind page titles on all inner pages.',
                }),
              ],
            },
          ],
        },
      ],
    },
  ],
}

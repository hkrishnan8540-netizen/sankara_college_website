import type { GlobalConfig } from 'payload'
import {
  imageUploadField,
  livePageBarField,
  pdfUploadField,
  richParagraphAdminComponents,
  smartRowAdmin,
} from '@/lib/adminFieldHelpers'
import {
  validateBadgeCode,
  validateLinkHref,
  validateOptionalText,
  validateRequiredText,
  validateTextareaField,
} from '@/lib/adminValidators'

export const Homepage: GlobalConfig = {
  slug: 'homepage',
  label: 'Home Page',
  admin: {
    group: '1. Content & Pages',
    description:
      'Edit Hero Slider, Quick Access cards, Welcome Split, Latest News cards, Campus Showcase, Circulars, and Announcements.',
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
          label: '1. Hero Slider & Portals',
          fields: [
            {
              name: 'heroSlides',
              type: 'array',
              label: 'Homepage Banner Slides',
              admin: smartRowAdmin,
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'title', type: 'text', validate: validateOptionalText('Slide Title', 200), admin: { width: '40%' } },
                    { name: 'altText', type: 'text', validate: validateOptionalText('Alt Text', 200), admin: { width: '30%' } },
                    { name: 'linkUrl', type: 'text', validate: validateLinkHref('Slide Link'), admin: { width: '30%' } },
                  ],
                },
                imageUploadField({ name: 'image', label: 'Slide Photo', required: true }),
              ],
            },
            {
              name: 'portalButtons',
              type: 'array',
              label: 'Floating Right Portal Buttons',
              admin: smartRowAdmin,
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'label', type: 'text', required: true, validate: validateRequiredText('Button Label', 1, 100), admin: { width: '34%' } },
                    { name: 'href', type: 'text', required: true, validate: validateLinkHref('Button Link', { required: true }), admin: { width: '33%' } },
                    imageUploadField({ name: 'icon', label: 'Button Icon', required: true, width: '33%' }),
                  ],
                },
              ],
            },
          ],
        },
        {
          label: '2. Quick Access Strip',
          fields: [
            {
              name: 'quickAccessCards',
              type: 'array',
              label: '4-Column Quick Access Cards',
              admin: smartRowAdmin,
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'title', type: 'text', required: true, validate: validateRequiredText('Card Title', 2, 120), admin: { width: '40%' } },
                    { name: 'linkLabel', type: 'text', defaultValue: 'Read More', validate: validateOptionalText('Link Label', 60), admin: { width: '25%' } },
                    { name: 'href', type: 'text', required: true, validate: validateLinkHref('Card Link', { required: true }), admin: { width: '35%' } },
                  ],
                },
                imageUploadField({ name: 'icon', label: 'Card Icon', required: true }),
              ],
            },
          ],
        },
        {
          label: '3. Welcome & Highlight Split',
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'welcomePrefix', type: 'text', defaultValue: 'Welcome to', validate: validateOptionalText('Welcome Prefix', 80), admin: { width: '30%' } },
                { name: 'welcomeHeading', type: 'text', defaultValue: 'Sankara College', validate: validateRequiredText('Welcome Heading', 2, 160), admin: { width: '40%' } },
                { name: 'welcomeCtaLabel', type: 'text', defaultValue: 'View More', validate: validateOptionalText('Welcome Button Label', 60), admin: { width: '15%' } },
                { name: 'welcomeCtaHref', type: 'text', defaultValue: '/about-us/history', validate: validateLinkHref('Welcome Button Link'), admin: { width: '15%' } },
              ],
            },
            {
              name: 'welcomeDescription',
              type: 'textarea',
              validate: validateTextareaField('Welcome Description', { maxLen: 2000 }),
              admin: {
                components: richParagraphAdminComponents,
              },
              defaultValue:
                'Kancheepuram, one of the Seven Mokshapuris has been blessed by the great Ascetic Preceptor Lord Sankara, in the guise of Sri Sankara Baghavdapada who had established the Sarvgna Peeta to foster Sanadhana Dharma.',
            },
            {
              name: 'highlightLinkedNews',
              type: 'relationship',
              relationTo: 'news',
              label: 'Pick Existing Event / News Highlight (Optional)',
              admin: {
                components: {
                  Field: '@/components/admin/HomepagePickers#HighlightNewsPickerField',
                },
              },
            },
            {
              type: 'row',
              fields: [
                imageUploadField({
                  name: 'welcomeBgImage',
                  label: 'Welcome Background Photo',
                  width: '50%',
                }),
                imageUploadField({
                  name: 'highlightImage',
                  label: 'Highlight Feature Photo',
                  width: '50%',
                }),
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'highlightText',
                  type: 'text',
                  defaultValue: 'District collector gives Prize in World Consumer awareness day',
                  validate: validateOptionalText('Highlight Text', 300),
                  admin: { width: '55%' },
                },
                { name: 'highlightCtaLabel', type: 'text', defaultValue: 'Read More', validate: validateOptionalText('Highlight CTA Label', 60), admin: { width: '20%' } },
                { name: 'highlightCtaHref', type: 'text', defaultValue: '/media/events', validate: validateLinkHref('Highlight CTA Link'), admin: { width: '25%' } },
              ],
            },
          ],
        },
        {
          label: '4. Latest News',
          description: 'Edit the Homepage Latest News & Events carousel heading and featured news items.',
          fields: [
            {
              name: 'latestNewsHeading',
              type: 'text',
              label: 'Latest News Section Heading',
              defaultValue: 'Latest News & Events',
              validate: validateRequiredText('Latest News Heading', 2, 160),
            },
            {
              name: 'quickAddNews',
              type: 'ui',
              admin: {
                components: {
                  Field: '@/components/admin/HomepagePickers#QuickAddHomeNewsBar',
                },
              },
            },
            {
              name: 'homeNewsItems',
              type: 'array',
              label: 'Homepage Latest News Cards',
              admin: smartRowAdmin,
              fields: [
                {
                  name: 'linkedNews',
                  type: 'relationship',
                  relationTo: 'news',
                  label: 'Linked Existing News / Event',
                  admin: {
                    components: {
                      Field: '@/components/admin/HomepagePickers#RowNewsPickerField',
                    },
                  },
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'title', type: 'text', required: true, label: 'Headline', validate: validateRequiredText('Headline', 2, 600), admin: { width: '45%' } },
                    { name: 'badgeNumber', type: 'text', label: 'Badge No. (e.g. 01)', validate: validateBadgeCode('Badge Number'), admin: { width: '15%' } },
                    { name: 'dateLabel', type: 'text', label: 'Date Label', validate: validateOptionalText('Date Label', 60), admin: { width: '20%' } },
                    { name: 'showOnHome', type: 'checkbox', label: 'Show on Home', defaultValue: true, admin: { width: '20%' } },
                  ],
                },
                {
                  name: 'linkHref',
                  type: 'text',
                  label: 'Target Link URL',
                  validate: validateLinkHref('News Target Link'),
                },
                pdfUploadField('pdfFile', 'Or Attach PDF Document'),
                { name: 'summary', type: 'textarea', label: 'Short Summary (Optional)', validate: validateTextareaField('Summary', { maxLen: 1500 }), admin: { components: richParagraphAdminComponents } },
              ],
            },
          ],
        },
        {
          label: '5. Campus Showcase',
          description: 'Edit the 2-column split campus spotlight cards.',
          fields: [
            {
              name: 'campusCards',
              type: 'array',
              label: 'Dual Campus Split Showcase Cards',
              admin: smartRowAdmin,
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'titleLine1', type: 'text', required: true, validate: validateRequiredText('Title Line 1', 1, 80), admin: { width: '30%' } },
                    { name: 'titleLine2', type: 'text', required: true, validate: validateRequiredText('Title Line 2', 1, 80), admin: { width: '30%' } },
                    {
                      name: 'theme',
                      type: 'select',
                      defaultValue: 'navy',
                      admin: { width: '20%' },
                      options: [
                        { label: 'Deep Navy (#142c4d)', value: 'navy' },
                        { label: 'Brand Maroon (#5f0030)', value: 'maroon' },
                      ],
                    },
                    { name: 'href', type: 'text', required: true, validate: validateLinkHref('Card Link', { required: true }), admin: { width: '20%' } },
                  ],
                },
                imageUploadField({ name: 'image', label: 'Card Photo', required: true }),
              ],
            },
          ],
        },
        {
          label: '6. Circular & Announcement',
          description: 'Edit Circular cards (left box) and scrolling Announcements (right box) shown on the Home Page.',
          fields: [
            {
              name: 'circularHeading',
              type: 'text',
              label: 'Circular Section Heading',
              defaultValue: 'Circular',
              validate: validateRequiredText('Circular Heading', 2, 160),
            },
            {
              name: 'quickAddCircular',
              type: 'ui',
              admin: {
                components: {
                  Field: '@/components/admin/HomepagePickers#QuickAddCircularBar',
                },
              },
            },
            {
              name: 'homeCirculars',
              type: 'array',
              label: 'Homepage Circular Cards (Left Box)',
              admin: smartRowAdmin,
              fields: [
                {
                  name: 'linkedCircular',
                  type: 'relationship',
                  relationTo: 'circulars',
                  label: 'Linked Existing Circular',
                  admin: {
                    components: {
                      Field: '@/components/admin/HomepagePickers#RowCircularPickerField',
                    },
                  },
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'title', type: 'text', required: true, label: 'Circular Title', validate: validateRequiredText('Circular Title', 2, 600), admin: { width: '45%' } },
                    { name: 'linkHref', type: 'text', label: 'Read More Link / Slug URL', validate: validateLinkHref('Circular Link'), admin: { width: '35%' } },
                    { name: 'showOnHome', type: 'checkbox', label: 'Show on Home', defaultValue: true, admin: { width: '20%' } },
                  ],
                },
                { name: 'excerpt', type: 'textarea', label: 'Short Excerpt', validate: validateTextareaField('Circular Excerpt', { maxLen: 1500 }), admin: { components: richParagraphAdminComponents } },
                imageUploadField({
                  name: 'image',
                  label: 'Circular Thumbnail Photo (Optional)',
                }),
                pdfUploadField('pdfFile', 'Or Upload Circular PDF'),
              ],
            },
            {
              name: 'announcementHeading',
              type: 'text',
              label: 'Announcement Section Heading',
              defaultValue: 'Announcement',
              validate: validateRequiredText('Announcement Heading', 2, 160),
            },
            {
              name: 'quickAddAnnouncement',
              type: 'ui',
              admin: {
                components: {
                  Field: '@/components/admin/HomepagePickers#QuickAddAnnouncementBar',
                },
              },
            },
            {
              name: 'homeAnnouncements',
              type: 'array',
              label: 'Homepage Announcements Ticker (Right Box)',
              admin: smartRowAdmin,
              fields: [
                {
                  name: 'linkedCircular',
                  type: 'relationship',
                  relationTo: 'circulars',
                  label: 'Linked Existing Announcement / Notice',
                  admin: {
                    components: {
                      Field: '@/components/admin/HomepagePickers#RowAnnouncementPickerField',
                    },
                  },
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'title', type: 'text', required: true, label: 'Announcement Text / Title', validate: validateRequiredText('Announcement Title', 2, 600), admin: { width: '45%' } },
                    { name: 'linkHref', type: 'text', label: 'Target Link URL', validate: validateLinkHref('Announcement Link'), admin: { width: '35%' } },
                    { name: 'showOnHome', type: 'checkbox', label: 'Show on Home', defaultValue: true, admin: { width: '20%' } },
                  ],
                },
                pdfUploadField('pdfFile', 'Or Upload Announcement PDF'),
              ],
            },
          ],
        },
      ],
    },
  ],
}

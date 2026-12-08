import type { GlobalConfig } from 'payload'
import { livePageBarField, smartRowAdmin } from '@/lib/adminFieldHelpers'
import { validateLinkHref, validateRequiredText } from '@/lib/adminValidators'

export const Navigation: GlobalConfig = {
  slug: 'navigation',
  label: 'Navigation Menu',
  admin: {
    group: '4. Design & Settings',
    description: 'Edit top menu links, mega-menu columns, and nested submenu dropdowns.',
  },
  access: {
    read: () => true,
  },
  fields: [
    livePageBarField(),
    {
      name: 'items',
      type: 'array',
      label: 'Top-Level Menu Items',
      admin: smartRowAdmin,
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'label',
              type: 'text',
              required: true,
              validate: validateRequiredText('Menu Label', 1, 120),
              admin: { width: '40%' },
            },
            {
              name: 'href',
              type: 'text',
              required: true,
              validate: validateLinkHref('Menu URL', { required: true }),
              admin: { width: '35%' },
            },
            { name: 'openInNewTab', type: 'checkbox', defaultValue: false, admin: { width: '12%' } },
            {
              name: 'isMegaMenu',
              type: 'checkbox',
              defaultValue: false,
              label: '2-Column Mega Menu',
              admin: { width: '13%' },
            },
          ],
        },
        {
          name: 'subItems',
          type: 'array',
          label: 'Dropdown Submenu Items',
          admin: smartRowAdmin,
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'label',
                  type: 'text',
                  required: true,
                  validate: validateRequiredText('Submenu Label', 1, 120),
                  admin: { width: '45%' },
                },
                {
                  name: 'href',
                  type: 'text',
                  required: true,
                  validate: validateLinkHref('Submenu URL', { required: true }),
                  admin: { width: '40%' },
                },
                { name: 'openInNewTab', type: 'checkbox', defaultValue: false, admin: { width: '15%' } },
              ],
            },
            {
              name: 'nestedItems',
              type: 'array',
              label: 'Nested Submenu Items',
              admin: smartRowAdmin,
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'label',
                      type: 'text',
                      required: true,
                      validate: validateRequiredText('Nested Link Label', 1, 120),
                      admin: { width: '45%' },
                    },
                    {
                      name: 'href',
                      type: 'text',
                      required: true,
                      validate: validateLinkHref('Nested Link URL', { required: true }),
                      admin: { width: '40%' },
                    },
                    { name: 'openInNewTab', type: 'checkbox', defaultValue: false, admin: { width: '15%' } },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
}

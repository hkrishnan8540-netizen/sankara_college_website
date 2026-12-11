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
              admin: { width: '35%' },
            },
            {
              name: 'href',
              type: 'text',
              required: true,
              validate: validateLinkHref('Menu URL', { required: true }),
              admin: { width: '32%' },
            },
            {
              name: 'show',
              type: 'checkbox',
              label: 'Show',
              defaultValue: true,
              admin: {
                width: '11%',
                description: 'Hide this item from the main menu to keep it in the footer only.',
              },
            },
            { name: 'openInNewTab', type: 'checkbox', defaultValue: false, admin: { width: '11%' } },
            {
              name: 'isMegaMenu',
              type: 'checkbox',
              defaultValue: false,
              label: '2-Column Mega Menu',
              admin: { width: '11%' },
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

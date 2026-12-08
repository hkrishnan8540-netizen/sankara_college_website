import type { CollectionConfig } from 'payload'
import { validateRequiredText } from '@/lib/adminValidators'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: {
    singular: 'Admin User',
    plural: 'Admin Users',
  },
  admin: {
    useAsTitle: 'email',
    group: '4. Design & Settings',
  },
  auth: true,
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      defaultValue: 'College Administrator',
      validate: validateRequiredText('Name', 2, 120),
    },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'admin',
      options: [
        { label: 'Administrator', value: 'admin' },
        { label: 'Content Editor', value: 'editor' },
      ],
    },
  ],
}

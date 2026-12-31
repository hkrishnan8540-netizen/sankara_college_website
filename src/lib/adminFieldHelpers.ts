import type { CollectionBeforeValidateHook, Field } from 'payload'

export function slugifyText(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function autoSlugBeforeValidate(
  sourceField = 'title',
  slugField = 'slug',
  pathPrefix?: string,
): CollectionBeforeValidateHook {
  return ({ data }) => {
    if (!data || typeof data !== 'object') return data
    const next = { ...data } as Record<string, unknown>
    const sourceVal = typeof next[sourceField] === 'string' ? next[sourceField].trim() : ''
    let slugVal = typeof next[slugField] === 'string' ? next[slugField].trim() : ''
    if (!slugVal && sourceVal) {
      slugVal = slugifyText(sourceVal) || `item-${Date.now()}`
      next[slugField] = slugVal
    }
    if (pathPrefix !== undefined) {
      const pagePath = typeof next.pagePath === 'string' ? next.pagePath.trim() : ''
      if (!pagePath && slugVal) {
        next.pagePath = pathPrefix ? `${pathPrefix}/${slugVal}` : slugVal
      }
    }
    return next
  }
}

export const smartRowAdmin = {
  initCollapsed: true,
  components: {
    RowLabel: '@/components/admin/ArrayRowLabels#SmartRowLabel',
  },
}

export function livePageBarField(name = 'livePageBar'): Field {
  return {
    name,
    type: 'ui',
    admin: {
      components: {
        Field: '@/components/admin/DocumentLiveBar#DocumentLiveBar',
      },
    },
  }
}

export const richParagraphAdminComponents = {
  Field: '@/components/admin/RichParagraphEditor#RichParagraphEditorField',
}

export function pdfUploadField(
  name = 'pdfFile',
  label = 'Upload PDF / File',
  width = '50%',
): Field {
  return {
    name,
    type: 'upload',
    relationTo: 'media',
    label,
    admin: {
      width,
      description: 'Upload or pick a file from Media Library (takes priority over external URL).',
    },
  }
}

export function imageUploadField({
  name,
  label,
  required = false,
  width,
  description,
}: {
  name: string
  label: string
  required?: boolean
  width?: string
  description?: string
}): Field {
  return {
    name,
    type: 'upload',
    relationTo: 'media',
    label,
    required,
    admin: {
      ...(width ? { width } : {}),
      ...(description ? { description } : {}),
      components: {
        Field: '@/components/admin/ImageUploadField#ImageUploadField',
      },
    },
  }
}

export function legacyHtmlCollapsible(
  fields: Field[],
  label = 'Advanced: Legacy HTML Source (Optional)',
): Field {
  return {
    type: 'collapsible',
    label,
    admin: {
      initCollapsed: true,
      description:
        'For normal editing, use the Visual Rich Text editor and structured fields above. Expand only if editing legacy HTML.',
    },
    fields,
  }
}

export function richAndLegacyCollapsible({
  richName = 'richContent',
  richLabel = 'Visual Rich Text Content',
  overrideName = 'overrideLegacyHtml',
  htmlName = 'bodyHtml',
  label = 'Page Body Content (Visual Editor & Legacy HTML)',
}: {
  richName?: string
  richLabel?: string
  overrideName?: string | null
  htmlName?: string
  label?: string
} = {}): Field {
  const fields: Field[] = [
    {
      name: richName,
      type: 'richText',
      label: richLabel,
    },
  ]
  if (overrideName) {
    fields.push({
      name: overrideName,
      type: 'checkbox',
      defaultValue: false,
      label: 'Use only Visual Content & Structured Links above (replace Legacy HTML)',
    })
  }
  fields.push(
    legacyHtmlCollapsible([
      { name: htmlName, type: 'textarea', maxLength: 2000000, admin: { rows: 8 } },
    ]),
  )
  return {
    type: 'collapsible',
    label,
    admin: {
      initCollapsed: true,
      description: 'Expand to add formatted Rich Text paragraphs/lists or inspect legacy HTML.',
    },
    fields,
  }
}

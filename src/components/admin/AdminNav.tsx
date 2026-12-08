import React from 'react'
import type { ServerProps } from 'payload'
import { getTranslation } from '@payloadcms/translations'
import { EntityType, type EntityToGroup, groupNavItems } from '@payloadcms/ui/shared'
import { AdminNavClient, type AdminNavGroupData, type NavEntityItem } from './AdminNavClient'

type AdminNavServerProps = Partial<ServerProps> & {
  visibleEntities?: {
    collections?: string[]
    globals?: string[]
  }
}

const ENTITY_ORDER: string[] = [
  // 1. Content & Pages (top-of-site -> academics -> inner pages)
  'homepage',
  'about-us',
  'departments',
  'courses',
  'admissions-portal',
  'activities-portal',
  'academics-portal',
  'nirf-iqac-portal',
  'pages',
  // 2. Media & Updates
  'news',
  'circulars',
  'gallery-albums',
  'media-portal',
  'media',
  // 3. Form Submissions
  'admission-applications',
  'contact-inquiries',
  // 4. Design & Settings
  'website-design',
  'navigation',
  'site-settings',
  'users',
]

function orderRank(slug: string): number {
  const idx = ENTITY_ORDER.indexOf(slug)
  return idx === -1 ? 999 : idx
}

export async function AdminNav(props: AdminNavServerProps) {
  const { i18n, payload, permissions, visibleEntities } = props
  if (!payload?.config || !i18n || !permissions) {
    return null
  }

  const visibleCollections = visibleEntities?.collections ?? payload.config.collections.map((c) => c.slug)
  const visibleGlobals = visibleEntities?.globals ?? payload.config.globals.map((g) => g.slug)

  const entitiesToGroup: EntityToGroup[] = [
    ...payload.config.collections
      .filter(({ slug }) => visibleCollections.includes(slug))
      .map((collection) => ({
        type: EntityType.collection as const,
        entity: collection,
      })),
    ...payload.config.globals
      .filter(({ slug }) => visibleGlobals.includes(slug))
      .map((global) => ({
        type: EntityType.global as const,
        entity: global,
      })),
  ]

  const rawGroups = groupNavItems(entitiesToGroup, permissions, i18n)

  const countTargets = [
    'departments',
    'courses',
    'pages',
    'news',
    'circulars',
    'gallery-albums',
    'media',
    'admission-applications',
    'contact-inquiries',
  ] as const
  const countMap: Record<string, number> = {}

  await Promise.all(
    countTargets.map(async (slug) => {
      try {
        const res = await payload.count({ collection: slug })
        countMap[slug] = res.totalDocs
      } catch {
        // Skip counts if unavailable during bootstrap
      }
    }),
  )

  const sortedGroups = [...rawGroups].sort((a, b) => {
    const la = typeof a.label === 'string' ? a.label : String(a.label || '')
    const lb = typeof b.label === 'string' ? b.label : String(b.label || '')
    return la.localeCompare(lb, undefined, { numeric: true })
  })

  const navGroups: AdminNavGroupData[] = sortedGroups.map((group) => {
    const labelStr = typeof group.label === 'string' ? group.label : String(group.label || '')
    const cleanLabel = labelStr.replace(/^\d+\.\s*/, '')
    const entities: NavEntityItem[] = [...group.entities]
      .sort((a, b) => orderRank(a.slug) - orderRank(b.slug))
      .map((entity) => {
        const entityType: 'collections' | 'globals' =
          entity.type === EntityType.collection ? 'collections' : 'globals'
        return {
          slug: entity.slug,
          type: entityType,
          label: getTranslation(entity.label, i18n),
          count: entityType === 'collections' ? countMap[entity.slug] : undefined,
        }
      })
    return {
      label: labelStr,
      cleanLabel,
      entities,
    }
  })

  return <AdminNavClient navGroups={navGroups} />
}

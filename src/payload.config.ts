import path from 'path'
import { fileURLToPath } from 'url'
import { buildConfig } from 'payload'
import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import sharp from 'sharp'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Pages } from './collections/Pages'
import { Departments } from './collections/Departments'
import { Courses } from './collections/Courses'
import { News } from './collections/News'
import { Circulars } from './collections/Circulars'
import { GalleryAlbums } from './collections/GalleryAlbums'
import { AdmissionApplications } from './collections/AdmissionApplications'
import { ContactInquiries } from './collections/ContactInquiries'

import { SiteSettings } from './globals/SiteSettings'
import { Navigation } from './globals/Navigation'
import { Homepage } from './globals/Homepage'
import { AboutUs } from './globals/AboutUs'
import { AdmissionsPortal } from './globals/AdmissionsPortal'
import { ActivitiesPortal } from './globals/ActivitiesPortal'
import { AcademicsPortal } from './globals/AcademicsPortal'
import { MediaPortal } from './globals/MediaPortal'
import { NirfIqacPortal } from './globals/NirfIqacPortal'
import { WebsiteDesign } from './globals/WebsiteDesign'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    suppressHydrationWarning: true,
    meta: {
      titleSuffix: ' — Sri Sankara Arts & Science College CMS',
    },
    importMap: {
      baseDir: path.resolve(dirname),
    },
    components: {
      actions: ['@/components/admin/AdminAuthActions#AdminAuthActions'],
      afterLogin: ['@/components/admin/AdminThemeSwitcher#AdminLoginThemeBar'],
      graphics: {
        Logo: '@/components/admin/AdminGraphics#AdminLogo',
        Icon: '@/components/admin/AdminGraphics#AdminIcon',
      },
      Nav: '@/components/admin/AdminNav#AdminNav',
      beforeDashboard: ['@/components/admin/WebsiteUiDashboard#WebsiteUiDashboard'],
    },
  },
  collections: [
    Departments,
    Courses,
    Pages,
    News,
    Circulars,
    GalleryAlbums,
    Media,
    AdmissionApplications,
    ContactInquiries,
    Users,
  ],
  globals: [
    Navigation,
    SiteSettings,
    Homepage,
    AboutUs,
    AdmissionsPortal,
    ActivitiesPortal,
    AcademicsPortal,
    NirfIqacPortal,
    MediaPortal,
    WebsiteDesign,
  ],
  editor: lexicalEditor(),
  defaultMaxTextLength: 2000000,
  secret: process.env.PAYLOAD_SECRET || 'sankara-college-secret-key',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: sqliteAdapter({
    busyTimeout: 10000,
    wal: true,
    client: {
      url: process.env.DATABASE_URL || 'file:./data/sankara.db',
    },
  }),
  sharp,
})

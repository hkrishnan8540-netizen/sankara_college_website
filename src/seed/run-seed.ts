import fs from 'node:fs'
import path from 'node:path'
import { randomBytes } from 'node:crypto'

// Ensure .env is loaded when executed via tsx CLI
const envPath = path.resolve(process.cwd(), '.env')
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf-8').split(/\r?\n/)
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eqIdx = trimmed.indexOf('=')
    if (eqIdx === -1) continue
    const key = trimmed.slice(0, eqIdx).trim()
    const val = trimmed.slice(eqIdx + 1).trim()
    if (!process.env[key]) {
      process.env[key] = val
    }
  }
}

import { getPayload } from 'payload'
import config from '../payload.config'

interface RawPage {
  wpId: number
  wpParentId: number
  title: string
  bannerTitle: string
  slug: string
  path: string
  section: string
  template: string
  menuOrder: number
  breadcrumbs: { label: string; href: string }[]
  sidebarTitle: string
  sidebarLinks: { label: string; href: string; active?: boolean }[]
  layoutMode: 'two-column' | 'full-width'
  pageHeading?: string
  introParagraphs?: { text: string }[]
  bulletGroups?: {
    groupHeading?: string
    boxStyle?: 'grey-box' | 'plain'
    groupItems: { text: string; linkUrl?: string }[]
  }[]
  downloadAccordions?: {
    accordionTitle: string
    groupHeading?: string
    downloadFiles: { label: string; pdfUrl: string }[]
  }[]
  contentHtml: string
}

interface RawNews {
  title: string
  slug: string
  day?: string
  month?: string
  dateLabel?: string
  summary?: string
  contentHtml?: string
  category: 'news' | 'event' | 'conference'
  featuredOnHome?: boolean
  homeOrder?: number
}

interface RawNavItem {
  label: string
  href: string
  openInNewTab?: boolean
  isMegaMenu?: boolean
  children?: RawNavItem[]
}

interface RawDepartment {
  name: string
  slug: string
  pagePath: string
  shortDescription: string
  iconUrl: string
  iconBgColor: 'navy' | 'maroon'
  hodName: string
  facultyCount: number
  sortOrder: number
  aboutHeading: string
  aboutIntroParagraph: string
  aboutImageUrl: string
  aboutSideParagraphs: { text: string }[]
  aboutHighlightsTitle: string
  aboutHighlights: { text: string }[]
  aboutExtraHtml: string
  aboutHtml: string
  staffMembers: {
    uniqueId: string
    name: string
    designation: string
    qualification: string
    dateOfJoining: string
    email: string
    mobile: string
    photoUrl: string
    profilePdfUrl: string
  }[]
  syllabusGroups: {
    academicYearTitle: string
    syllabusFiles: {
      levelHeading: string
      categoryHeading: string
      label: string
      pdfUrl: string
    }[]
  }[]
  deptSubSections: {
    subSlug: string
    title: string
    bodyHtml: string
    subSectionLinks: { label: string; url: string }[]
  }[]
  subPages: { label: string; href: string }[]
}

interface RawCourse {
  title: string
  slug: string
  level: 'UG' | 'PG' | 'Research'
  pagePath: string
  duration: string
  eligibility: string
  sortOrder: number
  semesters: {
    semesterTitle: string
    subjects: { subjectName: string }[]
  }[]
  overviewHtml: string
}

interface RawAboutUs {
  genesisHeading: string
  genesisParagraphs: { text: string }[]
  genesisImageUrl: string
  patronHeading: string
  patronIntro: string
  patronCards: {
    imageUrl: string
    cardStyle: 'white' | 'grey'
    imageOnRight: boolean
    patronParagraphs: { text: string }[]
  }[]
  visionQuote: string
  visionPillars: {
    title: string
    imageUrl: string
    visionBullets: { text: string }[]
  }[]
  inaugurationTitle: string
  inaugurationImages: { thumbUrl: string; fullUrl: string; caption: string }[]
  collectorTitle: string
  collectorThumbUrl: string
  collectorFullUrl: string
  committeeMembers: { name: string; qualification: string; role: string; photoUrl: string }[]
  campusBlocks: {
    label: string
    labelColor: 'maroon' | 'blue'
    description: string
    imageUrl: string
  }[]
  facilitiesHeading: string
  facilitiesLeft: { text: string }[]
  facilitiesRight: { text: string }[]
  approvalsHeading: string
  approvalSections: {
    sectionHeading: string
    approvalBullets: { labelPrefix: string; text: string }[]
  }[]
  specialFeaturesHeading: string
  specialFeaturesSections: {
    sectionHeading: string
    featureItems: { text: string }[]
  }[]
  governanceBodies: {
    slug: string
    title: string
    bodyHtml: string
    governanceFiles: { label: string; pdfUrl: string }[]
  }[]
}

interface SeedBundle {
  navTree: RawNavItem[]
  heroSlides: { title: string; imageUrl: string; altText: string }[]
  newsItems: RawNews[]
  eventItems: RawNews[]
  confItems: RawNews[]
  circulars: {
    kind: 'circular' | 'announcement'
    title: string
    slug: string
    excerpt?: string
    contentHtml?: string
    externalUrl?: string
    showOnHome?: boolean
  }[]
  galleryItems: { imageUrl: string; caption: string }[]
  aboutUs: RawAboutUs
  admissionsPortal: Record<string, unknown>
  academicsPortal: Record<string, unknown>
  activitiesPortal: Record<string, unknown>
  mediaPortal: Record<string, unknown>
  nirfIqacPortal: Record<string, unknown>
  departments: RawDepartment[]
  courses: RawCourse[]
  pages: RawPage[]
}

const VALID_SECTIONS = new Set([
  'about-us',
  'departments',
  'courses',
  'admission',
  'activities',
  'academics',
  'media',
  'nirf',
  'gallery',
  'contact-us',
  'general',
])

const FALLBACK_PAGE_CONTENT: Record<string, string> = {
  activities: `<h1>Activities</h1>
<p>Sri Sankara Arts and Science College (Autonomous) offers a vibrant range of co-curricular, extra-curricular, social outreach, and career readiness cells to support holistic student development.</p>
<div class="grey-box">
<h3>Student Cells &amp; Committees</h3>
<ul>
<li><a href="/activities/nss">National Service Scheme (NSS)</a></li>
<li><a href="/activities/co-curricular">Co-Curricular Activities</a></li>
<li><a href="/activities/extra-curricular">Extra-Curricular Activities</a></li>
<li><a href="/activities/placement-cell">Swathyayam Career &amp; Placement Cell</a></li>
<li><a href="/activities/srushti-enactus">Srushti Enactus</a></li>
<li><a href="/activities/alumni">Alumni Association</a></li>
<li><a href="/activities/anti-ragging-committee">Anti Ragging Committee</a></li>
<li><a href="/activities/student-grievance-redressal-committee">Student Grievance Redressal Committee</a></li>
</ul>
</div>`,
  'activities/nss': `<h1>National Service Scheme (NSS)</h1>
<p>The National Service Scheme (NSS) units of Sri Sankara Arts and Science College actively engage students in community service, rural health awareness, blood donation camps, environmental conservation, and national integration programmes.</p>
<p>Our NSS volunteers regularly represent the University of Madras at State and National Republic Day Parades and special 7-day rural service camps across Kancheepuram district.</p>`,
}

async function withBusyRetry<T>(fn: () => Promise<T>, retries = 8): Promise<T> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn()
    } catch (err: unknown) {
      const msg = String(err)
      if ((msg.includes('SQLITE_BUSY') || msg.includes('database is locked')) && attempt < retries) {
        await new Promise((r) => setTimeout(r, 300 * (attempt + 1)))
        continue
      }
      throw err
    }
  }
  throw new Error('Exhausted SQLITE_BUSY retries')
}

function getMimeType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase()
  if (ext === '.png') return 'image/png'
  if (ext === '.gif') return 'image/gif'
  if (ext === '.webp') return 'image/webp'
  return 'image/jpeg'
}

async function main() {
  const seedMarker = path.resolve(process.cwd(), 'data/.initial-seed-in-progress')
  // Startup may run on an installation that already contains CMS edits.
  // Only initialize a database with no content or uploads.
  if (process.argv.includes('--if-empty')) {
    const payload = await getPayload({ config })
    const [users, media, pages, homepage] = await Promise.all([
      payload.count({ collection: 'users' }),
      payload.count({ collection: 'media' }),
      payload.count({ collection: 'pages' }),
      payload.findGlobal({ slug: 'homepage', depth: 0 }),
    ])
    if (!fs.existsSync(seedMarker) &&
      (users.totalDocs || media.totalDocs || pages.totalDocs || homepage.heroSlides?.length)) {
      console.log('Existing CMS content found. Skipping initial seed.')
      process.exit(0)
    }
    const resuming = fs.existsSync(seedMarker)
    fs.mkdirSync(path.dirname(seedMarker), { recursive: true })
    fs.writeFileSync(seedMarker, 'Initial seed in progress\n')
    console.log(resuming
      ? 'Resuming initial content and image import...'
      : 'Empty CMS database found. Importing bundled content and images...')
  }
  const dataPath = path.resolve(process.cwd(), 'src/seed/seed_data.json')
  const bundle: SeedBundle = JSON.parse(fs.readFileSync(dataPath, 'utf-8'))
  const publicDir = path.resolve(process.cwd(), 'public')

  const payload = await getPayload({ config })

  // 0. Build Media Library importer
  const existingMediaRes = await payload.find({ collection: 'media', limit: 2000 })
  const mediaByFilename = new Map<string, { id: number; url: string }>()
  for (const m of existingMediaRes.docs) {
    if (m.filename) {
      mediaByFilename.set(m.filename, {
        id: m.id as number,
        url: m.url || `/api/media/file/${encodeURIComponent(m.filename)}`,
      })
    }
  }
  const mediaBySourcePath = new Map<string, { id: number; url: string }>()

  const getTargetFilename = (localPath: string): string => {
    const clean = localPath.split('?')[0].trim()
    const base = path.basename(clean)
    if (clean === '/assets/images/campus-img1.jpg' || clean === '/assets/images/campus-img2.jpg') {
      return `home-${base}`
    }
    return base
  }

  const ensureMedia = async (
    localPath: string | undefined,
    altText: string,
    caption?: string,
  ): Promise<{ id: number; url: string } | undefined> => {
    if (!localPath) return undefined
    const clean = localPath.split('?')[0].trim()
    if (!clean.startsWith('/')) return undefined
    if (mediaBySourcePath.has(clean)) return mediaBySourcePath.get(clean)

    const absPath = path.join(publicDir, clean.replace(/^\/+/, ''))
    if (!fs.existsSync(absPath)) return undefined

    const targetName = getTargetFilename(clean)
    if (mediaByFilename.has(targetName)) {
      const hit = mediaByFilename.get(targetName)!
      mediaBySourcePath.set(clean, hit)
      return hit
    }

    const buf = fs.readFileSync(absPath)
    const created = await withBusyRetry(() =>
      payload.create({
        collection: 'media',
        file: {
          data: buf,
          mimetype: getMimeType(absPath),
          name: targetName,
          size: buf.length,
        },
        data: {
          alt: altText || targetName,
          caption: caption || altText || '',
        },
      }),
    )

    const entry = {
      id: created.id as number,
      url: created.url || `/api/media/file/${encodeURIComponent(created.filename || targetName)}`,
    }
    mediaByFilename.set(created.filename || targetName, entry)
    mediaBySourcePath.set(clean, entry)
    return entry
  }

  const rewriteHtmlImagesToMedia = async (htmlText: string): Promise<string> => {
    if (!htmlText) return ''
    // Strip WP srcset/sizes attributes so browsers don't pull extra thumbnails from wp-uploads
    let out = htmlText
      .replace(/\s+srcset="[^"]*"/gi, '')
      .replace(/\s+sizes="[^"]*"/gi, '')

    const matches = Array.from(
      out.matchAll(/(\/(?:wp-uploads|assets\/images)\/[^\s"'<>)]+\.(?:jpg|jpeg|png|gif|webp))/gi),
    )
    const replacements = new Map<string, string>()
    for (const m of matches) {
      const rawUrl = m[1]
      if (replacements.has(rawUrl)) continue
      const media = await ensureMedia(rawUrl, path.basename(rawUrl))
      if (media) {
        replacements.set(rawUrl, media.url)
      }
    }
    for (const [oldUrl, newUrl] of replacements.entries()) {
      out = out.split(oldUrl).join(newUrl)
    }
    return out
  }

  // 1. Ensure default admin user exists
  const existingUsers = await payload.find({ collection: 'users', limit: 1 })
  if (existingUsers.totalDocs === 0) {
    const password = process.env.INITIAL_ADMIN_PASSWORD ||
      (process.argv.includes('--if-empty') ? randomBytes(24).toString('base64url') : 'Admin@2026')
    await payload.create({
      collection: 'users',
      data: {
        name: 'Sri Sankara Admin',
        email: 'admin@sankaracollege.edu.in',
        password,
        role: 'admin',
      },
    })
    console.log(`Created admin user: admin@sankaracollege.edu.in / ${password}`)
  }

  // 2. Import Core Branding & UI Photos into Media first, then seed SiteSettings
  const logoMedia = await ensureMedia('/assets/images/logo.png', 'Sri Sankara Arts and Science College Logo')
  const naacMedia = await ensureMedia('/wp-uploads/2020/05/naac-img.png', 'NAAC Accreditation Badge')
  const isoMedia = await ensureMedia('/wp-uploads/2020/05/iso-img.png', 'ISO 9001 Certification Badge')
  const placeholderMedia = await ensureMedia('/assets/images/placeholder.jpg', 'Default Portrait Placeholder')
  await ensureMedia('/assets/images/camp-arr.png', 'Campus Arrow Icon')
  await ensureMedia('/assets/images/gallery-search.png', 'Gallery Zoom Icon')
  await ensureMedia('/assets/images/pagination-prev.png', 'Previous Page Icon')
  await ensureMedia('/assets/images/pagination-next.png', 'Next Page Icon')
  const innerBannerMedia = await ensureMedia(
    '/assets/images/inner-banner.jpg',
    'Inner Page Top Banner',
  )

  const acharyaSources = [
    { src: '/wp-uploads/2020/05/swamiji-img1.png', altText: 'Sri Adi Sankaracharya' },
    { src: '/wp-uploads/2020/05/swamiji-img4.png', altText: 'HH Sri Chandrasekharendra Saraswathi Swamigal' },
    { src: '/wp-uploads/2020/05/swamiji-img3.png', altText: 'HH Sri Jayendra Saraswathi Swamigal' },
    { src: '/wp-uploads/2020/05/swamiji-img2.png', altText: 'HH Sri Sankara Vijayendra Saraswathi Swamigal' },
  ]
  const acharyas: { image: number; altText: string }[] = []
  for (const a of acharyaSources) {
    const m = await ensureMedia(a.src, a.altText)
    if (m) acharyas.push({ image: m.id, altText: a.altText })
  }

  const socialSources = [
    { platform: 'Facebook', src: '/assets/images/ftr-fb-ico.png', href: '#facebook' },
    { platform: 'Twitter', src: '/assets/images/ftr-twt-ico.png', href: '#twitter' },
    { platform: 'LinkedIn', src: '/assets/images/ftr-in-ico.png', href: '#linkedin' },
    { platform: 'Google Plus', src: '/assets/images/ftr-gplus-ico.png', href: '#social' },
  ]
  const socialLinks: { platform: string; icon: number; href: string }[] = []
  for (const s of socialSources) {
    const m = await ensureMedia(s.src, s.platform)
    if (m) socialLinks.push({ platform: s.platform, icon: m.id, href: s.href })
  }

  const radioMedia = await ensureMedia('/assets/images/live-stream-img.jpg', 'Radio Enabled Learning')

  const facilitySources = [
    {
      src: '/assets/images/dept-car-img1.jpg',
      caption: 'MoU Signed with Redington and inauguration of Elite Smart Learning Centre',
      href: '/about-us/the-campus',
    },
    {
      src: '/assets/images/dept-car-img2.jpg',
      caption: 'Our college cricket team- winners in District level Friends of police championship',
      href: '/activities/extra-curricular',
    },
    {
      src: '/assets/images/dept-car-img3.jpg',
      caption: 'Ph.D Research facilities International conference in English.',
      href: '/departments/english',
    },
    {
      src: '/assets/images/dept-car-img4.jpg',
      caption: 'Prof.Ragavan, VC, SCSVMV and Dr.Lalitha Balakrishnan Principal MOP in Srishti Bazaar',
      href: '/activities/srushti-enactus',
    },
  ]
  const sidebarFacilities: { image: number; caption: string; href: string }[] = []
  for (const f of facilitySources) {
    const m = await ensureMedia(f.src, f.caption)
    if (m) sidebarFacilities.push({ image: m.id, caption: f.caption, href: f.href })
  }

  await withBusyRetry(() =>
    payload.updateGlobal({
      slug: 'site-settings',
      data: {
        collegeName: 'SRI SANKARA ARTS AND SCIENCE COLLEGE',
        autonomousSubtitle: '(Autonomous) Enathur, Kanchipuram - 631 561',
        affiliationText: 'Affiliated to University of Madras',
        logo: logoMedia?.id,
        naacBadge: naacMedia?.id,
        isoBadge: isoMedia?.id,
        acharyaPortraits: acharyas,
        raggingBadgeLabel: 'National Ragging Prevention Programme',
        raggingBadgeUrl: '/wp-uploads/2024/06/antiragging-information.pdf',
        marqueeItems: [
          {
            text: 'Admissions open for the academic year 2026-2027',
            href: '/admission/download-applications',
            openInNewTab: false,
            active: true,
          },
          {
            text: 'Constitution of National Task Force to address the mental health concerns of students and prevent the commission of suicides in HEls - https://ntf.education.gov.in',
            href: 'https://ntf.education.gov.in',
            openInNewTab: true,
            active: true,
          },
        ],
        addressTitle: 'Sri Sankara Arts & Science College',
        addressLine2: '(Autonomous)',
        addressLine3: 'Enathur, Kancheepuram - 631561',
        phone: '044 - 27264066',
        fax: '044 - 27264066',
        generalEmail: 'admin@sankaracollege.edu.in',
        principalEmail: 'Principal@sankaracollege.edu.in',
        antiraggingEmail: 'antiragging@sankaracollege.edu.in',
        websiteDisplay: 'sankaracollege.edu.in',
        websiteUrl: '/',
        googleMapEmbedUrl:
          'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3889.7564738062533!2d79.72963501533143!3d12.858999490929762!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a52c20c8ad79c01%3A0x83186bcefc0a18c4!2sSri%20Sankara%20Arts%20%26%20Science%20College!5e0!3m2!1sen!2sin!4v1588333767179!5m2!1sen!2sin',
        quickLinks: [
          { label: 'Home', href: '/' },
          { label: 'About Us', href: '/about-us' },
          { label: 'Academics', href: '/academics' },
          { label: 'Activities', href: '/activities' },
          { label: 'Admission', href: '/admission' },
          { label: 'Contact Us', href: '/contact-us' },
          { label: 'Courses', href: '/courses' },
          { label: 'Departments', href: '/departments' },
          { label: 'Gallery', href: '/gallery' },
          { label: 'Media', href: '/media' },
          { label: 'NIRF', href: '/nirf' },
        ],
        copyrightText: 'Copyright © Sri Sankara Arts and Science College. All Rights Reserved',
        socialLinks,
        radioWidgetTitle: 'Radio Enabled Learning',
        radioWidgetImage: radioMedia?.id,
        radioWidgetHref: '/media/radio-enabled-learning',
        sidebarFacilities,
        siteBaseUrl: 'https://www.sankaracollege.edu.in',
        seoTitle:
          'Sri Sankara Arts and Science College (Autonomous) | Enathur, Kanchipuram',
        seoTitleTemplate: '%s | Sri Sankara Arts and Science College',
        seoDescription:
          'Sri Sankara Arts and Science College (Autonomous), Enathur, Kanchipuram - 631 561, Affiliated to University of Madras, ISO 9001:2015 Certified.',
        innerBannerImage: innerBannerMedia?.id,
      },
    }),
  )
  console.log('Seeded site-settings global with Media photos.')

  // 3. Seed Navigation Global
  await withBusyRetry(() =>
    payload.updateGlobal({
      slug: 'navigation',
      data: {
        items: bundle.navTree.map((item) => ({
          label: item.label,
          href: item.href,
          openInNewTab: Boolean(item.openInNewTab),
          isMegaMenu: Boolean(item.isMegaMenu),
          subItems: (item.children || []).map((sub) => ({
            label: sub.label,
            href: sub.href,
            openInNewTab: Boolean(sub.openInNewTab),
            nestedItems: (sub.children || []).map((sub2) => ({
              label: sub2.label,
              href: sub2.href,
              openInNewTab: Boolean(sub2.openInNewTab),
            })),
          })),
        })),
      },
    }),
  )
  console.log('Seeded navigation global.')

  // 4. Seed Homepage Global with Media photos
  const heroSlides: { title: string; image: number; altText: string; linkUrl: string }[] = []
  for (let idx = 0; idx < bundle.heroSlides.length; idx++) {
    const s = bundle.heroSlides[idx]
    const m = await ensureMedia(s.imageUrl, s.altText || s.title)
    if (m) {
      heroSlides.push({
        title: s.title,
        image: m.id,
        altText: s.altText,
        linkUrl: idx === 0 ? '/about-us/approvals-and-recognitions' : '/about-us/the-campus',
      })
    }
  }

  const admIco = await ensureMedia('/assets/images/adm-ico.png', 'Apply Online Icon')
  const examIco = await ensureMedia('/assets/images/exam-ico.png', 'Examination Account Icon')
  const portalButtons: { label: string; icon: number; href: string }[] = []
  if (admIco) portalButtons.push({ label: 'Apply on line Portal', icon: admIco.id, href: '/admission/online-admission' })
  if (examIco) portalButtons.push({ label: 'Examination Account', icon: examIco.id, href: '/admission/examination-account' })

  const qaDefs = [
    { title: 'Courses', src: '/wp-uploads/2020/05/course-ico.png', href: '/courses/under-graduate/b-a-english' },
    { title: 'Admission', src: '/wp-uploads/2020/05/admission-ico.png', href: '/admission/admission-procedure' },
    { title: 'Activities', src: '/wp-uploads/2020/05/activities-ico.png', href: '/activities/nss' },
    { title: 'Academics', src: '/wp-uploads/2020/05/academics-ico.png', href: '/academics/regulations' },
  ]
  const quickAccessCards: { title: string; linkLabel: string; icon: number; href: string }[] = []
  for (const qa of qaDefs) {
    const m = await ensureMedia(qa.src, `${qa.title} Icon`)
    if (m) quickAccessCards.push({ title: qa.title, linkLabel: 'Read More', icon: m.id, href: qa.href })
  }

  const welMedia = await ensureMedia('/assets/images/wel-img.jpg', 'Welcome to Sankara College')
  const awarMedia = await ensureMedia('/assets/images/awarness-img.jpg', 'World Consumer Awareness Day')
  const camp1Media = await ensureMedia('/assets/images/campus-img1.jpg', 'Conference & Seminar')
  const camp2Media = await ensureMedia('/assets/images/campus-img2.jpg', 'Campus Life @ Sankara')

  const campusCards: { titleLine1: string; titleLine2: string; theme: 'navy' | 'maroon'; image: number; href: string }[] = []
  if (camp1Media) {
    campusCards.push({
      titleLine1: 'Conference &',
      titleLine2: 'Seminar',
      theme: 'navy' as const,
      image: camp1Media.id,
      href: '/media/conference-seminars',
    })
  }
  if (camp2Media) {
    campusCards.push({
      titleLine1: 'Campus Life',
      titleLine2: '@ Sankara',
      theme: 'maroon' as const,
      image: camp2Media.id,
      href: '/about-us/the-campus',
    })
  }

  await withBusyRetry(() =>
    payload.updateGlobal({
      slug: 'homepage',
      data: {
        heroSlides,
        portalButtons,
        quickAccessCards,
        welcomePrefix: 'Welcome to',
        welcomeHeading: 'Sankara College',
        welcomeDescription:
          'Kancheepuram, one of the Seven Mokshapuris has been blessed by the great Ascetic Preceptor Lord Sankara, in the guise of Sri Sankara Baghavdapada who had established the Sarvgna Peeta to foster Sanadhana Dharma.',
        welcomeCtaLabel: 'View More',
        welcomeCtaHref: '/about-us/history',
        welcomeBgImage: welMedia?.id,
        highlightImage: awarMedia?.id,
        highlightText: 'District collector gives Prize in World Consumer awareness day',
        highlightCtaLabel: 'Read More',
        highlightCtaHref: '/media/events',
        latestNewsHeading: 'Latest News & Events',
        campusCards,
        circularHeading: 'Circular',
        announcementHeading: 'Announcement',
      },
    }),
  )
  console.log('Seeded homepage global with Media photos.')

  // 4b. Seed About Us Global with Media photos
  const au = bundle.aboutUs
  const genesisImg = await ensureMedia(au.genesisImageUrl, 'College Genesis')
  const patronCards: { image: number; cardStyle: 'white' | 'grey'; imageOnRight: boolean; patronParagraphs: { text: string }[] }[] = []
  for (const c of au.patronCards) {
    const m = await ensureMedia(c.imageUrl, 'College Patron')
    if (m) {
      patronCards.push({
        image: m.id,
        cardStyle: c.cardStyle,
        imageOnRight: c.imageOnRight,
        patronParagraphs: c.patronParagraphs,
      })
    }
  }
  const visionPillars: { title: string; image: number; visionBullets: { text: string }[] }[] = []
  for (const p of au.visionPillars) {
    const m = await ensureMedia(p.imageUrl, p.title)
    if (m) visionPillars.push({ title: p.title, image: m.id, visionBullets: p.visionBullets })
  }
  const inaugurationImages: { thumbImage: number; fullImage: number; caption: string }[] = []
  for (const im of au.inaugurationImages) {
    const tm = await ensureMedia(im.thumbUrl, im.caption || 'Inauguration')
    const fm = await ensureMedia(im.fullUrl, im.caption || 'Inauguration Large')
    if (tm && fm) inaugurationImages.push({ thumbImage: tm.id, fullImage: fm.id, caption: im.caption })
  }
  const collectorThumb = await ensureMedia(au.collectorThumbUrl, au.collectorTitle)
  const collectorFull = await ensureMedia(au.collectorFullUrl, au.collectorTitle)

  const committeeMembers: { name: string; qualification: string; role: string; photo?: number }[] = []
  for (const cm of au.committeeMembers) {
    const m = (await ensureMedia(cm.photoUrl, cm.name)) || placeholderMedia
    committeeMembers.push({
      name: cm.name,
      qualification: cm.qualification,
      role: cm.role,
      photo: m?.id,
    })
  }

  const campusBlocks: { label: string; labelColor: 'maroon' | 'blue'; description: string; image: number }[] = []
  for (const cb of au.campusBlocks) {
    const m = await ensureMedia(cb.imageUrl, cb.description)
    if (m) {
      campusBlocks.push({
        label: cb.label,
        labelColor: cb.labelColor,
        description: cb.description,
        image: m.id,
      })
    }
  }

  const governanceBodies: { slug: string; title: string; bodyHtml: string; governanceFiles: { label: string; pdfUrl: string }[] }[] = []
  for (const gb of au.governanceBodies) {
    governanceBodies.push({
      slug: gb.slug,
      title: gb.title,
      bodyHtml: await rewriteHtmlImagesToMedia(gb.bodyHtml),
      governanceFiles: gb.governanceFiles,
    })
  }

  await withBusyRetry(() =>
    payload.updateGlobal({
      slug: 'about-us',
      data: {
        genesisHeading: au.genesisHeading,
        genesisParagraphs: au.genesisParagraphs,
        genesisImage: genesisImg?.id,
        patronHeading: au.patronHeading,
        patronIntro: au.patronIntro,
        patronCards,
        visionQuote: au.visionQuote,
        visionPillars,
        inaugurationTitle: au.inaugurationTitle,
        inaugurationImages,
        collectorTitle: au.collectorTitle,
        collectorThumb: collectorThumb?.id,
        collectorFull: collectorFull?.id,
        committeeMembers,
        campusBlocks,
        facilitiesHeading: au.facilitiesHeading,
        facilitiesLeft: au.facilitiesLeft,
        facilitiesRight: au.facilitiesRight,
        approvalsHeading: au.approvalsHeading,
        approvalSections: au.approvalSections,
        specialFeaturesHeading: au.specialFeaturesHeading,
        specialFeaturesSections: au.specialFeaturesSections,
        governanceBodies,
      },
    }),
  )
  console.log('Seeded about-us global with Media photos.')

  // 4c. Seed Admissions & Fees Global with Media photo
  const apData = { ...bundle.admissionsPortal }
  const feeImgUrl = apData.feeStructureImageUrl as string | undefined
  delete apData.feeStructureImageUrl
  const feeMedia = await ensureMedia(feeImgUrl, 'Fee Structure')
  await withBusyRetry(() =>
    payload.updateGlobal({
      slug: 'admissions-portal',
      data: {
        ...apData,
        feeStructureImage: feeMedia?.id,
      } as unknown as Record<string, never>,
    }),
  )
  console.log('Seeded admissions-portal global with Media photo.')

  // 4d. Seed Academics Global
  await withBusyRetry(() =>
    payload.updateGlobal({
      slug: 'academics-portal',
      data: bundle.academicsPortal as Record<string, never>,
    }),
  )
  console.log('Seeded academics-portal global.')

  // 4e. Seed Activities Global (rewriting inline bodyHtml images to Media URLs)
  const actPortal = bundle.activitiesPortal as {
    overviewHeading: string
    overviewIntro: string
    activitySections: { bodyHtml?: string; [k: string]: unknown }[]
  }
  for (const s of actPortal.activitySections || []) {
    if (s.bodyHtml) s.bodyHtml = await rewriteHtmlImagesToMedia(s.bodyHtml)
  }
  await withBusyRetry(() =>
    payload.updateGlobal({
      slug: 'activities-portal',
      data: actPortal as unknown as Record<string, never>,
    }),
  )
  console.log('Seeded activities-portal global.')

  // 4f. Seed Media Portal Global
  const medPortal = bundle.mediaPortal as {
    radioOverviewHtml?: string
    radioChapters?: { bodyHtml?: string; [k: string]: unknown }[]
    archivesHtml?: string
    [k: string]: unknown
  }
  if (medPortal.radioOverviewHtml) {
    medPortal.radioOverviewHtml = await rewriteHtmlImagesToMedia(medPortal.radioOverviewHtml)
  }
  for (const ch of medPortal.radioChapters || []) {
    if (ch.bodyHtml) ch.bodyHtml = await rewriteHtmlImagesToMedia(ch.bodyHtml)
  }
  if (medPortal.archivesHtml) {
    medPortal.archivesHtml = await rewriteHtmlImagesToMedia(medPortal.archivesHtml)
  }
  await withBusyRetry(() =>
    payload.updateGlobal({
      slug: 'media-portal',
      data: medPortal as Record<string, never>,
    }),
  )
  console.log('Seeded media-portal global.')

  // 4g. Seed NIRF, IQAC & Mandatory Disclosure Global
  const nirfPortal = bundle.nirfIqacPortal as {
    nirfLandingHtml?: string
    grievanceMechanismHtml?: string
    iqacSections?: { bodyHtml?: string; [k: string]: unknown }[]
    mandatorySections?: { bodyHtml?: string; [k: string]: unknown }[]
    [k: string]: unknown
  }
  if (nirfPortal.nirfLandingHtml) {
    nirfPortal.nirfLandingHtml = await rewriteHtmlImagesToMedia(nirfPortal.nirfLandingHtml)
  }
  if (nirfPortal.grievanceMechanismHtml) {
    nirfPortal.grievanceMechanismHtml = await rewriteHtmlImagesToMedia(nirfPortal.grievanceMechanismHtml)
  }
  for (const s of nirfPortal.iqacSections || []) {
    if (s.bodyHtml) s.bodyHtml = await rewriteHtmlImagesToMedia(s.bodyHtml)
  }
  for (const s of nirfPortal.mandatorySections || []) {
    if (s.bodyHtml) s.bodyHtml = await rewriteHtmlImagesToMedia(s.bodyHtml)
  }
  await withBusyRetry(() =>
    payload.updateGlobal({
      slug: 'nirf-iqac-portal',
      data: nirfPortal as Record<string, never>,
    }),
  )
  console.log('Seeded nirf-iqac-portal global.')

  // 5. Seed or Sync Pages (with Media URLs in contentHtml)
  const existingPages = await payload.find({ collection: 'pages', limit: 1000 })
  const existingByPath = new Map(existingPages.docs.map((doc) => [doc.path, doc.id]))
  const seenPaths = new Set<string>()
  let pageCount = 0
  for (const p of bundle.pages) {
    let pagePath = (p.path || p.slug || `page-${p.wpId}`).replace(/^\/+|\/+$/g, '')
    if (seenPaths.has(pagePath)) {
      pagePath = `${pagePath}-${p.wpId}`
    }
    seenPaths.add(pagePath)

    const section = VALID_SECTIONS.has(p.section) ? p.section : 'general'
    const rawHtml =
      p.contentHtml && p.contentHtml.trim().length > 0
        ? p.contentHtml
        : FALLBACK_PAGE_CONTENT[pagePath] ||
          `<h1>${p.title}</h1><p>${p.title} — Sri Sankara Arts and Science College (Autonomous), Enathur, Kanchipuram.</p>`
    const contentHtml = await rewriteHtmlImagesToMedia(rawHtml)

    const pageData = {
      title: p.title,
      bannerTitle: p.bannerTitle || p.title,
      path: pagePath,
      slug: p.slug || pagePath.split('/').pop() || pagePath,
      section: section as 'general',
      layoutMode: p.layoutMode || 'full-width',
      template: p.template || 'default',
      status: 'published' as const,
      menuOrder: p.menuOrder || 0,
      wpId: p.wpId,
      wpParentId: p.wpParentId,
      sidebarTitle: p.sidebarTitle || '',
      sidebarLinks: (p.sidebarLinks || []).map((s) => ({
        label: s.label,
        href: s.href,
        active: Boolean(s.active),
      })),
      breadcrumbs: (p.breadcrumbs || []).map((b) => ({
        label: b.label,
        href: b.href || '',
      })),
      useStructuredContent: false,
      pageHeading: p.pageHeading || p.title,
      introParagraphs: p.introParagraphs || [],
      bulletGroups: (p.bulletGroups || []).map((bg) => ({
        groupHeading: bg.groupHeading || '',
        boxStyle: (bg.boxStyle || 'grey-box') as 'grey-box' | 'plain',
        groupItems: bg.groupItems || [],
      })),
      downloadAccordions: (p.downloadAccordions || []).map((da) => ({
        accordionTitle: da.accordionTitle,
        groupHeading: da.groupHeading || '',
        downloadFiles: da.downloadFiles || [],
      })),
      contentHtml,
    }

    const existingId = existingByPath.get(pagePath)
    if (existingId) {
      await withBusyRetry(() => payload.update({ collection: 'pages', id: existingId, data: pageData }))
    } else {
      await withBusyRetry(() => payload.create({ collection: 'pages', data: pageData }))
    }
    pageCount++
  }
  console.log(`Synced ${pageCount} pages.`)

  // 6. Seed or Sync Departments (uploading icons, feature images & all 133 staff photos to Media!)
  const existingDepts = await payload.find({ collection: 'departments', limit: 100 })
  const existingDeptsBySlug = new Map(existingDepts.docs.map((d) => [d.slug, d.id]))
  for (const d of bundle.departments) {
    const iconMedia = await ensureMedia(d.iconUrl, `${d.name} Icon`)
    const aboutMedia = await ensureMedia(d.aboutImageUrl, `${d.name} Feature Photo`)
    const staffMembers = []
    for (const st of d.staffMembers) {
      const pm = (await ensureMedia(st.photoUrl, st.name, st.designation)) || placeholderMedia
      staffMembers.push({
        uniqueId: st.uniqueId,
        name: st.name,
        designation: st.designation,
        qualification: st.qualification,
        dateOfJoining: st.dateOfJoining,
        email: st.email,
        mobile: st.mobile,
        photo: pm?.id,
        profilePdfUrl: st.profilePdfUrl,
      })
    }

    const deptSubSections = []
    for (const sub of d.deptSubSections) {
      deptSubSections.push({
        subSlug: sub.subSlug,
        title: sub.title,
        bodyHtml: await rewriteHtmlImagesToMedia(sub.bodyHtml),
        subSectionLinks: sub.subSectionLinks,
      })
    }

    const deptData = {
      name: d.name,
      slug: d.slug,
      pagePath: d.pagePath,
      shortDescription: d.shortDescription,
      icon: iconMedia?.id,
      iconBgColor: d.iconBgColor,
      hodName: d.hodName,
      facultyCount: d.facultyCount,
      sortOrder: d.sortOrder,
      aboutHeading: d.aboutHeading,
      aboutIntroParagraph: d.aboutIntroParagraph,
      aboutImage: aboutMedia?.id,
      aboutSideParagraphs: d.aboutSideParagraphs,
      aboutHighlightsTitle: d.aboutHighlightsTitle,
      aboutHighlights: d.aboutHighlights,
      aboutExtraHtml: await rewriteHtmlImagesToMedia(d.aboutExtraHtml),
      aboutHtml: await rewriteHtmlImagesToMedia(d.aboutHtml),
      staffMembers,
      syllabusGroups: d.syllabusGroups,
      deptSubSections,
      subPages: d.subPages,
    }
    const existingId = existingDeptsBySlug.get(d.slug)
    if (existingId) {
      await withBusyRetry(() => payload.update({ collection: 'departments', id: existingId, data: deptData }))
    } else {
      await withBusyRetry(() => payload.create({ collection: 'departments', data: deptData }))
    }
  }
  console.log(`Synced ${bundle.departments.length} departments with Media photos.`)

  // 7. Seed or Sync Courses
  const existingCourses = await payload.find({ collection: 'courses', limit: 100 })
  const existingCoursesBySlug = new Map(existingCourses.docs.map((c) => [c.slug, c.id]))
  for (const c of bundle.courses) {
    const courseData = {
      title: c.title,
      slug: c.slug,
      level: c.level,
      pagePath: c.pagePath,
      duration: c.duration,
      eligibility: c.eligibility,
      sortOrder: c.sortOrder,
      semesters: c.semesters,
      overviewHtml: await rewriteHtmlImagesToMedia(c.overviewHtml),
    }
    const existingId = existingCoursesBySlug.get(c.slug)
    if (existingId) {
      await withBusyRetry(() => payload.update({ collection: 'courses', id: existingId, data: courseData }))
    } else {
      await withBusyRetry(() => payload.create({ collection: 'courses', data: courseData }))
    }
  }
  console.log(`Synced ${bundle.courses.length} courses.`)

  // 8. Seed or Sync News, Events & Conferences
  const existingNews = await payload.find({ collection: 'news', limit: 500 })
  const existingNewsBySlug = new Map(existingNews.docs.map((doc) => [doc.slug, doc.id]))
  const allNews = [...bundle.newsItems, ...bundle.eventItems, ...bundle.confItems]
  const seenSlugs = new Set<string>()
  let newsCount = 0
  for (let i = 0; i < allNews.length; i++) {
    const item = allNews[i]
    let slug = (item.slug || `item-${i}`).slice(0, 120)
    if (seenSlugs.has(slug)) {
      slug = `${slug}-${i}`
    }
    seenSlugs.add(slug)

    const newsHtml = await rewriteHtmlImagesToMedia(
      item.contentHtml || `<div class="news-detail-fallback"><p>${item.summary || item.title}</p></div>`,
    )
    const firstImgMatch = newsHtml.match(/<img[^>]+src="([^"]+)"/i)
    let featId: number | undefined = undefined
    if (firstImgMatch && mediaByFilename.has(decodeURIComponent(path.basename(firstImgMatch[1])))) {
      featId = mediaByFilename.get(decodeURIComponent(path.basename(firstImgMatch[1])))?.id
    }

    const newsData = {
      title: item.title,
      slug,
      category: item.category,
      day: item.day || '',
      month: item.month || '',
      dateLabel: item.dateLabel || '',
      summary: item.summary || item.title,
      featuredImage: featId,
      contentHtml: newsHtml,
      featuredOnHome: Boolean(item.featuredOnHome),
      homeOrder: item.homeOrder || 99,
      sortOrder: i + 1,
    }

    const existingId = existingNewsBySlug.get(slug)
    if (existingId) {
      await withBusyRetry(() => payload.update({ collection: 'news', id: existingId, data: newsData }))
    } else {
      await withBusyRetry(() => payload.create({ collection: 'news', data: newsData }))
    }
    newsCount++
  }
  console.log(`Synced ${newsCount} news, events & conference items.`)

  // 9. Seed Circulars & Announcements
  const existingCirculars = await payload.find({ collection: 'circulars', limit: 1 })
  if (existingCirculars.totalDocs === 0) {
    for (let i = 0; i < bundle.circulars.length; i++) {
      const c = bundle.circulars[i]
      await withBusyRetry(() =>
        payload.create({
          collection: 'circulars',
          data: {
            kind: c.kind,
            title: c.title,
            slug: c.slug,
            dateLabel: i === 0 ? '01 Jul 2020' : '2026',
            excerpt: c.excerpt || c.title,
            contentHtml: c.contentHtml || `<p>${c.excerpt || c.title}</p>`,
            externalUrl: c.externalUrl || '',
            showOnHome: c.showOnHome !== false,
            sortOrder: i + 1,
          },
        }),
      )
    }
    console.log(`Seeded ${bundle.circulars.length} circulars & announcements.`)
  }

  // 10. Seed Gallery Albums with Media photos
  const existingGallery = await payload.find({ collection: 'gallery-albums', limit: 10 })
  const galleryPhotos: { image: number; caption: string; altText: string }[] = []
  for (let idx = 0; idx < bundle.galleryItems.length; idx++) {
    const g = bundle.galleryItems[idx]
    const m = await ensureMedia(g.imageUrl, g.caption || `Campus Photograph ${idx + 1}`)
    if (m) {
      galleryPhotos.push({
        image: m.id,
        caption: g.caption || `Campus Photograph ${idx + 1}`,
        altText: g.caption || 'Sri Sankara Arts and Science College Campus',
      })
    }
  }
  if (existingGallery.totalDocs === 0 && galleryPhotos.length > 0) {
    await withBusyRetry(() =>
      payload.create({
        collection: 'gallery-albums',
        data: {
          title: 'Campus & Institutional Gallery',
          slug: 'campus-institutional-gallery',
          category: 'campus',
          description:
            'Academic blocks, hostels, library, laboratories, NSS outreach, and student campus moments at Sri Sankara Arts and Science College.',
          photos: galleryPhotos,
          sortOrder: 1,
        },
      }),
    )
    console.log(`Seeded gallery album with ${galleryPhotos.length} Media photos.`)
  }

  // 11. Initialize Website Design & Layout global defaults if unset
  try {
    const existingDesign = await payload.findGlobal({ slug: 'website-design' })
    if (!existingDesign?.primaryColor) {
      await withBusyRetry(() =>
        payload.updateGlobal({
          slug: 'website-design',
          data: {
            colorPreset: 'classic',
            primaryColor: '#5f0030',
            headerBgColor: '#001f3a',
            secondaryColor: '#142c4d',
            iconColor: '#1e4e78',
            accentColor: '#ec462c',
            highlightTextColor: '#fccb84',
            pageBgColor: '#ffffff',
            sectionAltBgColor: '#f7f7f7',
            textColor: '#000000',
            headingColor: '#000000',
            bodyFont: 'latoregular',
            headingFont: 'roboto_slabregular',
            baseFontSize: '16',
            containerWidth: '1220',
            borderRadius: '0',
            sectionSpacing: 'normal',
            headerVariant: 'classic-dual',
            headerSticky: true,
            showHeaderAcharyas: true,
            showNewsTicker: true,
            footerTheme: 'classic',
            showFooterCalendar: true,
            showSocialLinks: true,
            innerPageLayout: 'sidebar-right',
            showInnerBanner: true,
            showBreadcrumbs: true,
            homeSectionOrder: 'default',
            welcomeLayout: 'split',
            showHeroSlider: true,
            showPortalButtons: true,
            showQuickAccess: true,
            showWelcomeSection: true,
            showHighlightBox: true,
            showLatestNews: true,
            showCampusShowcase: true,
            showCircularsSplit: true,
          },
        }),
      )
      console.log('Initialized Website Design & Layout global defaults.')
    }
  } catch (e) {
    console.warn('Skipped website-design init:', e)
  }

  // 12. Populate Homepage Latest News, Circulars & Announcements arrays directly on Homepage global
  const currentHome = await payload.findGlobal({ slug: 'homepage' })
  const featNewsDocs = await payload.find({
    collection: 'news',
    where: { featuredOnHome: { equals: true } },
    sort: 'homeOrder',
    limit: 12,
  })
  const allCirDocs = await payload.find({
    collection: 'circulars',
    where: { showOnHome: { equals: true } },
    sort: 'sortOrder',
    limit: 20,
  })
  const needsHomeNews = !(currentHome?.homeNewsItems && currentHome.homeNewsItems.length > 0)
  const needsHomeCir = !(currentHome?.homeCirculars && currentHome.homeCirculars.length > 0)
  const needsHomeAnn = !(currentHome?.homeAnnouncements && currentHome.homeAnnouncements.length > 0)

  if (needsHomeNews || needsHomeCir || needsHomeAnn) {
    const cirDocs = allCirDocs.docs.filter((c) => c.kind === 'circular')
    const annDocs = allCirDocs.docs.filter((c) => c.kind === 'announcement')
    await withBusyRetry(() =>
      payload.updateGlobal({
        slug: 'homepage',
        data: {
          ...(needsHomeNews
            ? {
                homeNewsItems: featNewsDocs.docs.map((n, idx) => ({
                  title: n.title,
                  badgeNumber: String(n.homeOrder && n.homeOrder < 99 ? n.homeOrder : idx + 1).padStart(2, '0'),
                  dateLabel: n.dateLabel || '',
                  linkHref: `/sankara-news/${encodeURIComponent(n.slug)}`,
                  summary: n.summary || '',
                })),
              }
            : {}),
          ...(needsHomeCir
            ? {
                homeCirculars: cirDocs.map((c) => ({
                  title: c.title,
                  excerpt: c.excerpt || '',
                  linkHref: c.externalUrl || `/circular/${encodeURIComponent(c.slug)}`,
                  image: typeof c.image === 'number' ? c.image : c.image?.id,
                })),
              }
            : {}),
          ...(needsHomeAnn
            ? {
                homeAnnouncements: annDocs.map((a) => ({
                  title: a.excerpt || a.title,
                  linkHref: a.externalUrl || `/circular/${encodeURIComponent(a.slug)}`,
                })),
              }
            : {}),
        },
      }),
    )
    console.log('Synced Homepage Latest News, Circulars & Announcements arrays.')
  }

  console.log(`Total imported Media assets: ${mediaByFilename.size}`)
  console.log('All seed operations completed successfully!')
  if (fs.existsSync(seedMarker)) fs.unlinkSync(seedMarker)
  process.exit(0)
}

main().catch((err) => {
  console.error('Seed failed:', err)
  process.exit(1)
})

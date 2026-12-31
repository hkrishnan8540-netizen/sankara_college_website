import React from 'react'
import { getPayload } from 'payload'
import config from '@payload-config'
import {
  WebsiteUiExplorer,
  type AdminDirectorySnapshot,
  type SitePageGroup,
  type SiteSubPage,
} from './WebsiteUiExplorer'
import {
  HOME_SECTION_VISIBILITY_FIELD_MAP,
  normalizePageLayoutConfig,
} from '@/lib/pageLayoutConfig'

export async function WebsiteUiDashboard() {
  const payload = await getPayload({ config })

  const [
    siteSettings,
    navigation,
    homepage,
    aboutUs,
    admissionsPortal,
    activitiesPortal,
    academicsPortal,
    mediaPortal,
    nirfIqacPortal,
    websiteDesign,
    departmentsRes,
    coursesRes,
    allNewsRes,
    circularsRes,
    galleryRes,
    mediaCountRes,
    appsRes,
    inquiriesRes,
    pagesListRes,
  ] = await Promise.all([
    payload.findGlobal({ slug: 'site-settings' }),
    payload.findGlobal({ slug: 'navigation' }),
    payload.findGlobal({ slug: 'homepage' }),
    payload.findGlobal({ slug: 'about-us' }),
    payload.findGlobal({ slug: 'admissions-portal' }),
    payload.findGlobal({ slug: 'activities-portal' }),
    payload.findGlobal({ slug: 'academics-portal' }),
    payload.findGlobal({ slug: 'media-portal' }),
    payload.findGlobal({ slug: 'nirf-iqac-portal' }),
    payload.findGlobal({ slug: 'website-design' }).catch(() => null),
    payload.find({ collection: 'departments', sort: 'sortOrder', limit: 50 }),
    payload.find({ collection: 'courses', sort: 'sortOrder', limit: 100 }),
    payload.find({ collection: 'news', limit: 500 }),
    payload.find({ collection: 'circulars', limit: 50 }),
    payload.find({ collection: 'gallery-albums', sort: 'sortOrder', limit: 10 }),
    payload.count({ collection: 'media' }),
    payload.count({ collection: 'admission-applications' }),
    payload.count({ collection: 'contact-inquiries' }),
    payload.find({ collection: 'pages', sort: 'path', limit: 500 }),
  ])

  const allNews = allNewsRes.docs
  const newsCount = allNews.filter((n) => n.category === 'news').length
  const eventsCount = allNews.filter((n) => n.category === 'event').length
  const confCount = allNews.filter((n) => n.category === 'conference').length
  const featuredNewsCount = allNews.filter((n) => n.featuredOnHome).length
  const circularOnlyCount = circularsRes.docs.filter((c) => c.kind === 'circular').length
  const announcementOnlyCount = circularsRes.docs.filter((c) => c.kind === 'announcement').length
  const totalGalleryPhotos = galleryRes.docs.reduce((acc, a) => acc + (a.photos?.length || 0), 0)

  const pageGroups: SitePageGroup[] = [
    {
      id: 'home',
      title: 'Home Page',
      livePath: '/',
      summary: 'Landing page banner slides, portal links, intro, news carousel & circular/announcement boxes.',
      subPages: [
        {
          id: 'home-main',
          title: 'Home Landing Page',
          livePath: '/',
          badge: '8 Sections',
          sections: [
            {
              id: 'home-hero',
              title: '1. Hero Banner Slider',
              detail: `${(homepage.heroSlides || []).length} banner slides with slide titles, photos, and target links.`,
              editHref: '/admin/globals/homepage?tab=1',
              liveHref: '/',
            },
            {
              id: 'home-portals',
              title: '2. Floating Portal Buttons',
              detail: `${(homepage.portalButtons || []).length} buttons overlaid on hero banner (Examination Account, Apply Portal).`,
              editHref: '/admin/globals/homepage?tab=1',
              liveHref: '/',
            },
            {
              id: 'home-quick',
              title: '3. Quick Access Strip (4 Cards)',
              detail: `${(homepage.quickAccessCards || []).length} shortcut cards (Courses, Admission, Activities, Academics).`,
              editHref: '/admin/globals/homepage?tab=2',
              liveHref: '/',
            },
            {
              id: 'home-welcome',
              title: '4. Welcome to Sankara College Intro',
              detail: 'Main welcome heading, paragraph, View More link, and background campus photo.',
              editHref: '/admin/globals/homepage?tab=3',
              liveHref: '/',
            },
            {
              id: 'home-highlight',
              title: '5. Featured Highlight Box',
              detail: `Right-side spotlight block: "${homepage.highlightText || 'Featured Highlight'}".`,
              editHref: '/admin/globals/homepage?tab=3',
              liveHref: '/',
            },
            {
              id: 'home-news',
              title: '6. Latest News & Events Carousel',
              detail: `${(homepage.homeNewsItems || []).length || featuredNewsCount} news items shown on Home Page.`,
              editHref: '/admin/globals/homepage?tab=4',
              liveHref: '/',
            },
            {
              id: 'home-campus',
              title: '7. Dual Campus Showcase Cards',
              detail: `${(homepage.campusCards || []).length} navy/maroon split image cards & headings.`,
              editHref: '/admin/globals/homepage?tab=5',
              liveHref: '/',
            },
            {
              id: 'home-notices',
              title: '8. Circular & Announcement Split Boxes',
              detail: `${(homepage.homeCirculars || []).length || circularOnlyCount} Circulars and ${(homepage.homeAnnouncements || []).length || announcementOnlyCount} Announcements shown on Home Page.`,
              editHref: '/admin/globals/homepage?tab=6',
              liveHref: '/',
            },
          ],
        },
      ],
    },
    {
      id: 'about-us',
      title: 'About Us',
      livePath: '/about-us/history',
      summary: 'Institutional heritage, Patrons, Vision/Mission, Management, Campus blocks, Approvals & Statutory Bodies.',
      subPages: [
        {
          id: 'about-history',
          title: 'History (Genesis & Patrons)',
          livePath: '/about-us/history',
          sections: [
            {
              id: 'about-genesis',
              title: '1. Genesis Story & Photo',
              detail: `${(aboutUs.genesisParagraphs || []).length} genesis paragraphs and campus history photo.`,
              editHref: '/admin/globals/about-us?tab=1',
              liveHref: '/about-us/history',
            },
            {
              id: 'about-patrons',
              title: '2. Our Patron Biography Cards',
              detail: `${(aboutUs.patronCards || []).length} patron bio cards with portraits and alternating layouts.`,
              editHref: '/admin/globals/about-us?tab=1',
              liveHref: '/about-us/history',
            },
          ],
        },
        {
          id: 'about-vision',
          title: 'Vision, Mission & Gallery',
          livePath: '/about-us/vision-and-mission',
          sections: [
            {
              id: 'vision-quote',
              title: '1. Motto Quote & 3 Mission Pillars',
              detail: `${(aboutUs.visionPillars || []).length} pillar columns with icons and bullet points.`,
              editHref: '/admin/globals/about-us?tab=2',
              liveHref: '/about-us/vision-and-mission',
            },
            {
              id: 'vision-gallery',
              title: '2. Inauguration & Collector Photo Gallery',
              detail: `${(aboutUs.inaugurationImages || []).length} gallery photos plus District Collector photo.`,
              editHref: '/admin/globals/about-us?tab=2',
              liveHref: '/about-us/vision-and-mission',
            },
          ],
        },
        {
          id: 'about-committee',
          title: 'Management Committee',
          livePath: '/about-us/management-commitee',
          sections: [
            {
              id: 'committee-members',
              title: '1. Committee Members List & Portraits',
              detail: `${(aboutUs.committeeMembers || []).length} members (Name, Qualification, Role, Portrait Photo).`,
              editHref: '/admin/globals/about-us?tab=3',
              liveHref: '/about-us/management-commitee',
            },
          ],
        },
        {
          id: 'about-campus',
          title: 'The Campus & Facilities',
          livePath: '/about-us/the-campus',
          sections: [
            {
              id: 'campus-blocks',
              title: '1. Campus Buildings & Blocks Grid',
              detail: `${(aboutUs.campusBlocks || []).length} paginated building cards with photos & maroon/blue badges.`,
              editHref: '/admin/globals/about-us?tab=4',
              liveHref: '/about-us/the-campus',
            },
            {
              id: 'campus-facilities',
              title: '2. Our Facility 2-Column List',
              detail: `${(aboutUs.facilitiesLeft || []).length + (aboutUs.facilitiesRight || []).length} campus facility items across left & right columns.`,
              editHref: '/admin/globals/about-us?tab=4',
              liveHref: '/about-us/the-campus',
            },
          ],
        },
        {
          id: 'about-approvals',
          title: 'Approvals and Recognitions',
          livePath: '/about-us/approvals-and-recognitions',
          sections: [
            {
              id: 'approvals-lists',
              title: '1. Approvals, Accreditations & Recent Additions',
              detail: `${(aboutUs.approvalSections || []).length} grey bullet list groups (UGC, AICTE, NAAC, ISO, etc.).`,
              editHref: '/admin/globals/about-us?tab=5',
              liveHref: '/about-us/approvals-and-recognitions',
            },
          ],
        },
        {
          id: 'about-special',
          title: 'Special Features',
          livePath: '/about-us/special-features',
          sections: [
            {
              id: 'special-features-sec',
              title: '1. Department Special Highlights',
              detail: `${(aboutUs.specialFeaturesSections || []).length} highlight categories.`,
              editHref: '/admin/globals/about-us?tab=6',
              liveHref: '/about-us/special-features',
            },
          ],
        },
        ...(aboutUs.governanceBodies || []).map((g) => ({
          id: `gov-${g.slug}`,
          title: g.title,
          livePath: `/about-us/${g.slug}`,
          badge: `${(g.governanceFiles || []).length} PDFs`,
          sections: [
            {
              id: `gov-body-${g.slug}`,
              title: `1. ${g.title} Content & Minutes PDFs`,
              detail: `Edit committee members with Rich Text or upload/manage ${(g.governanceFiles || []).length} PDF files.`,
              editHref: `/admin/globals/about-us?tab=6&row=${encodeURIComponent(g.title)}`,
              liveHref: `/about-us/${g.slug}`,
            },
          ],
        })),
      ],
    },
    {
      id: 'departments',
      title: 'Departments',
      livePath: '/departments',
      summary: `All ${departmentsRes.totalDocs} Academic Departments — Overview, About, Faculty, Syllabus & Sub-Pages.`,
      subPages: [
        {
          id: 'dept-index',
          title: 'All Departments Overview Page',
          livePath: '/departments',
          badge: `${departmentsRes.totalDocs} Depts`,
          sections: [
            {
              id: 'dept-grid',
              title: '1. Departments Directory Cards',
              detail: 'Each department card on /departments comes from its Department record (Tab 1: Card & Overview).',
              editHref: '/admin/collections/departments',
              liveHref: '/departments',
            },
            {
              id: 'dept-create',
              title: '2. Create a New Department',
              detail: 'Add a brand new academic department with icon, about section, faculty & syllabus.',
              editHref: '/admin/collections/departments/create',
            },
          ],
        },
        ...departmentsRes.docs.map((d) => ({
          id: `dept-${d.id}`,
          title: d.name,
          livePath: `/${(d.pagePath || `departments/${d.slug}`).replace(/^\/+|\/+$/g, '')}`,
          badge: `${d.facultyCount || 0} Faculty`,
          sections: [
            {
              id: `d-${d.id}-card`,
              title: '1. Card Overview, Icon & HOD Details',
              detail: `Department name, card icon color (${d.iconBgColor || 'navy'}), HOD (${d.hodName || '—'}), short summary.`,
              editHref: `/admin/collections/departments/${d.id}?tab=1`,
              liveHref: '/departments',
            },
            {
              id: `d-${d.id}-about`,
              title: '2. About the Department',
              detail: `Intro paragraphs, feature photo, side paragraphs, ${d.aboutHighlights?.length || 0} highlights & Rich Text.`,
              editHref: `/admin/collections/departments/${d.id}?tab=2`,
              liveHref: `/departments/${d.slug}`,
            },
            {
              id: `d-${d.id}-staff`,
              title: `3. Staff Details (${d.staffMembers?.length || 0} Faculty Members)`,
              detail: 'Add or edit faculty names, designations, qualifications, contact info, photos & profile PDFs.',
              editHref: `/admin/collections/departments/${d.id}?tab=3`,
              liveHref: `/departments/${d.slug}/staff-details`,
            },
            {
              id: `d-${d.id}-syllabus`,
              title: `4. Syllabus & Regulations (${d.syllabusGroups?.length || 0} Accordions)`,
              detail: 'Manage academic year syllabus accordions and upload UG/PG syllabus PDFs.',
              editHref: `/admin/collections/departments/${d.id}?tab=4`,
              liveHref: `/departments/${d.slug}/syllabus`,
            },
            ...(d.deptSubSections || []).map((sub, sIdx) => ({
              id: `d-${d.id}-sub-${sIdx}`,
              title: `${5 + sIdx}. Sub-Page: ${sub.title}`,
              detail: `Edit visual content or manage ${(sub.subSectionLinks || []).length} PDF/document links for ${sub.title}.`,
              editHref: `/admin/collections/departments/${d.id}?tab=5&row=${encodeURIComponent(sub.title)}`,
              liveHref: `/departments/${d.slug}/${sub.subSlug}`,
            })),
            {
              id: `d-${d.id}-sidebar`,
              title: 'Sidebar Navigation Links',
              detail: `${(d.subPages || []).length} sidebar menu links displayed on all pages of ${d.name}.`,
              editHref: `/admin/collections/departments/${d.id}?tab=5`,
              liveHref: `/departments/${d.slug}`,
            },
          ],
        })),
      ],
    },
    {
      id: 'courses',
      title: 'Courses',
      livePath: '/courses/under-graduate/b-sc-computer-science',
      summary: `${coursesRes.totalDocs} Under Graduate (UG) & Post Graduate (PG) Degree Programmes.`,
      subPages: [
        {
          id: 'courses-all',
          title: 'Manage / Create Courses',
          livePath: '/courses/under-graduate/b-sc-computer-science',
          badge: `${coursesRes.totalDocs} Courses`,
          sections: [
            {
              id: 'course-list',
              title: '1. All Courses Table',
              detail: 'Browse or filter all UG, PG & Research courses.',
              editHref: '/admin/collections/courses',
            },
            {
              id: 'course-new',
              title: '2. Add New Degree Course',
              detail: 'Create a new UG or PG course with eligibility and semester subjects.',
              editHref: '/admin/collections/courses/create',
            },
          ],
        },
        ...coursesRes.docs.map((c) => {
          const livePath = `/${(c.pagePath || '').replace(/^\/+|\/+$/g, '')}`
          return {
            id: `course-${c.id}`,
            title: c.title,
            livePath,
            badge: c.level,
            sections: [
              {
                id: `c-${c.id}-overview`,
                title: '1. Course Overview, Duration & Eligibility',
                detail: `${c.level} • ${c.duration || 'Standard duration'} • Path: ${livePath}`,
                editHref: `/admin/collections/courses/${c.id}?tab=1`,
                liveHref: livePath,
              },
              {
                id: `c-${c.id}-semesters`,
                title: `2. Semester-Wise Subjects (${(c.semesters || []).length} Semesters)`,
                detail: 'Edit semester accordion titles, individual subjects, and overview notes.',
                editHref: `/admin/collections/courses/${c.id}?tab=2`,
                liveHref: livePath,
              },
            ],
          }
        }),
      ],
    },
    {
      id: 'admission',
      title: 'Admission & Fees',
      livePath: '/admission/online-admission',
      summary: 'Online Admission, Admission Procedure, Fee Structure, Accounts, Forms, Gateway & Applications.',
      subPages: [
        {
          id: 'adm-online',
          title: 'Online Admission Registration',
          livePath: '/admission/online-admission',
          sections: [
            {
              id: 'adm-online-sec',
              title: '1. Apply Portal, Fee PDF & College Bank Box',
              detail: 'Edit Apply Now link, fee details PDF upload, Indian Bank account details & enquiry phone.',
              editHref: '/admin/globals/admissions-portal?tab=1',
              liveHref: '/admission/online-admission',
            },
          ],
        },
        {
          id: 'adm-proc',
          title: 'Admission Procedure',
          livePath: '/admission/admission-procedure',
          sections: [
            {
              id: 'adm-proc-sec',
              title: '1. Rules, Required Certificates, Hostel & Bus Routes',
              detail: `${(admissionsPortal.requiredCertificates || []).length} certificate rules and ${(admissionsPortal.busRoutes || []).length} bus routes.`,
              editHref: '/admin/globals/admissions-portal?tab=2',
              liveHref: '/admission/admission-procedure',
            },
          ],
        },
        {
          id: 'adm-fee',
          title: 'Fee Structure',
          livePath: '/admission/fee-structure',
          sections: [
            {
              id: 'adm-fee-sec',
              title: '1. Fee Schedule Image, Notes & Additional PDFs',
              detail: 'Upload updated Fee Structure schedule image and downloadable fee PDFs.',
              editHref: '/admin/globals/admissions-portal?tab=3',
              liveHref: '/admission/fee-structure',
            },
          ],
        },
        {
          id: 'adm-accounts',
          title: 'Examination & Semester Accounts',
          livePath: '/admission/examination-account',
          sections: [
            {
              id: 'adm-exam',
              title: '1. Examination Account & Pay Link',
              detail: 'Edit Examination fee bank details and payment gateway URL.',
              editHref: '/admin/globals/admissions-portal?tab=4',
              liveHref: '/admission/examination-account',
            },
            {
              id: 'adm-sem',
              title: '2. Semester Account & eShiksa Link',
              detail: 'Edit Semester savings account details and direct pay link.',
              editHref: '/admin/globals/admissions-portal?tab=4',
              liveHref: '/admission/semester-account',
            },
          ],
        },
        {
          id: 'adm-downloads',
          title: 'Download Applications',
          livePath: '/admission/download-applications',
          sections: [
            {
              id: 'adm-dl-sec',
              title: `1. Application Form PDFs (${(admissionsPortal.applicationFiles || []).length} Files)`,
              detail: 'Upload or update UG, PG & MBA downloadable application PDFs.',
              editHref: '/admin/globals/admissions-portal?tab=5',
              liveHref: '/admission/download-applications',
            },
          ],
        },
        {
          id: 'adm-minutes',
          title: 'Admission Committee Minutes',
          livePath: '/admission/minutes-of-the-admission-committee-meetings',
          sections: [
            {
              id: 'adm-min-sec',
              title: `1. Committee Meeting Minutes (${(admissionsPortal.minutesFiles || []).length} PDFs)`,
              detail: 'Upload or update chronological admission committee minutes.',
              editHref: '/admin/globals/admissions-portal?tab=5',
              liveHref: '/admission/minutes-of-the-admission-committee-meetings',
            },
          ],
        },
        {
          id: 'adm-gateway',
          title: 'Online Fees Payment Gateway',
          livePath: '/online-fees-payment',
          sections: [
            {
              id: 'adm-gw-sec',
              title: '1. Fees Gateway Heading & Form Labels',
              detail: 'Edit headings and college address displayed on the online fee payment form.',
              editHref: '/admin/globals/admissions-portal?tab=6',
              liveHref: '/online-fees-payment',
            },
          ],
        },
        {
          id: 'adm-inbox',
          title: 'Submitted Admission Applications',
          livePath: '/admin/collections/admission-applications',
          badge: `${appsRes.totalDocs} Inbox`,
          sections: [
            {
              id: 'adm-inbox-sec',
              title: `1. Applicant Submissions (${appsRes.totalDocs})`,
              detail: 'Review applicant details, update admission status, and record admin notes.',
              editHref: '/admin/collections/admission-applications',
            },
          ],
        },
      ],
    },
    {
      id: 'activities',
      title: 'Activities',
      livePath: '/activities',
      summary: `NSS, Co-Curricular, Extra-Curricular, Alumni, Placement, Anti-Ragging & Student Cells (${(activitiesPortal.activitySections || []).length} Sub-Pages).`,
      subPages: [
        {
          id: 'act-overview',
          title: 'Activities Main Overview',
          livePath: '/activities',
          sections: [
            {
              id: 'act-ov-sec',
              title: '1. Activities Heading & Introduction',
              detail: 'Main heading and overview paragraph shown at /activities.',
              editHref: '/admin/globals/activities-portal',
              liveHref: '/activities',
            },
          ],
        },
        ...(activitiesPortal.activitySections || []).map((a) => ({
          id: `act-${a.slug}`,
          title: a.title,
          livePath: `/${a.slug.replace(/^\/+|\/+$/g, '')}`,
          badge: `${(a.activityFiles || []).length} PDFs`,
          sections: [
            {
              id: `act-sec-${a.slug}`,
              title: `1. ${a.title} Content, Highlights & PDFs`,
              detail: `Edit visual content, ${(a.activityBullets || []).length} bullets & ${(a.activityFiles || []).length} reports for /${a.slug}.`,
              editHref: `/admin/globals/activities-portal?row=${encodeURIComponent(a.title)}`,
              liveHref: `/${a.slug.replace(/^\/+|\/+$/g, '')}`,
            },
          ],
        })),
      ],
    },
    {
      id: 'academics',
      title: 'Academics',
      livePath: '/academics/academic-calendar',
      summary: 'Academic Calendar PDFs, Research Publications, Regulations & Collaborative Programmes.',
      subPages: [
        {
          id: 'ac-cal',
          title: 'Academic Calendar',
          livePath: '/academics/academic-calendar',
          sections: [
            {
              id: 'ac-cal-sec',
              title: `1. Calendar PDFs (${(academicsPortal.calendarFiles || []).length} Files)`,
              detail: 'Upload or update academic year calendar PDFs.',
              editHref: '/admin/globals/academics-portal?tab=1',
              liveHref: '/academics/academic-calendar',
            },
          ],
        },
        {
          id: 'ac-pub',
          title: 'Research Publications',
          livePath: '/academics/publications',
          sections: [
            {
              id: 'ac-pub-sec',
              title: `1. Publications Citations (${(academicsPortal.publicationsList || []).length} Entries)`,
              detail: 'Manage faculty research publication titles and DOI links.',
              editHref: '/admin/globals/academics-portal?tab=2',
              liveHref: '/academics/publications',
            },
          ],
        },
        {
          id: 'ac-reg',
          title: 'Regulations',
          livePath: '/academics/regulations',
          sections: [
            {
              id: 'ac-reg-sec',
              title: '1. Regulations Content & PDFs',
              detail: 'Edit regulations text visually and attach PDF regulations.',
              editHref: '/admin/globals/academics-portal?tab=3',
              liveHref: '/academics/regulations',
            },
          ],
        },
        {
          id: 'ac-col',
          title: 'Collaborative Programme',
          livePath: '/academics/colloborative-programme',
          sections: [
            {
              id: 'ac-col-sec',
              title: '1. Collaborative Programmes & MoU Files',
              detail: 'Edit collaborative programme details and MoU documents.',
              editHref: '/admin/globals/academics-portal?tab=4',
              liveHref: '/academics/colloborative-programme',
            },
          ],
        },
      ],
    },
    {
      id: 'media',
      title: 'Media',
      livePath: '/media/news',
      summary: 'News, Events, Conference Seminars, Circulars, Radio Enabled Learning (Ch 1–8) & Archives.',
      subPages: [
        {
          id: 'med-news',
          title: 'College News',
          livePath: '/media/news',
          badge: `${newsCount} Posts`,
          sections: [
            {
              id: 'med-news-list',
              title: `1. All News Articles (${newsCount})`,
              detail: 'Edit news posts or mark "Featured on Home" for the homepage carousel.',
              editHref: '/admin/collections/news',
              liveHref: '/media/news',
            },
            {
              id: 'med-news-new',
              title: '2. Publish New News Article',
              detail: 'Add a news post with date badge, featured photo, and visual Rich Text.',
              editHref: '/admin/collections/news/create',
            },
          ],
        },
        {
          id: 'med-events',
          title: 'College Events',
          livePath: '/media/events',
          badge: `${eventsCount} Events`,
          sections: [
            {
              id: 'med-ev-list',
              title: `1. All Campus Events (${eventsCount})`,
              detail: 'Edit event photos, dates, summaries, and full details.',
              editHref: '/admin/collections/news',
              liveHref: '/media/events',
            },
          ],
        },
        {
          id: 'med-conf',
          title: 'Conference & Seminars',
          livePath: '/media/conference-seminars',
          badge: `${confCount} Seminars`,
          sections: [
            {
              id: 'med-conf-list',
              title: `1. All Symposia & Seminars (${confCount})`,
              detail: 'Manage academic conference and seminar pages.',
              editHref: '/admin/collections/news',
              liveHref: '/media/conference-seminars',
            },
          ],
        },
        {
          id: 'med-cir',
          title: 'Circulars & Announcements',
          livePath: '/',
          badge: `${circularsRes.totalDocs} Notices`,
          sections: [
            {
              id: 'med-cir-list',
              title: `1. Manage Circulars (${circularOnlyCount}) & Announcements (${announcementOnlyCount})`,
              detail: 'Control items shown in the Homepage Circular & Announcement boxes.',
              editHref: '/admin/collections/circulars',
              liveHref: '/',
            },
            {
              id: 'med-cir-new',
              title: '2. Post New Circular or Announcement',
              detail: 'Publish a notice with photo, PDF attachment, or external link.',
              editHref: '/admin/collections/circulars/create',
            },
          ],
        },
        {
          id: 'med-radio-ov',
          title: 'Radio Enabled Learning (Overview)',
          livePath: '/media/radio-enabled-learning',
          sections: [
            {
              id: 'med-radio-ov-sec',
              title: '1. Radio Overview & Chapter Links',
              detail: 'Edit main Radio Enabled Learning page text and overview.',
              editHref: '/admin/globals/media-portal?tab=1',
              liveHref: '/media/radio-enabled-learning',
            },
          ],
        },
        ...(mediaPortal.radioChapters || []).map((ch) => ({
          id: `radio-${ch.slug}`,
          title: `Radio: ${ch.title}`,
          livePath: `/media/radio-enabled-learning/${ch.slug}`,
          badge: `${(ch.radioFiles || []).length} Files`,
          sections: [
            {
              id: `radio-sec-${ch.slug}`,
              title: `1. ${ch.title} Lectures & Audio/PDFs`,
              detail: `Edit chapter notes and manage ${(ch.radioFiles || []).length} lecture links.`,
              editHref: `/admin/globals/media-portal?tab=1&row=${encodeURIComponent(ch.title)}`,
              liveHref: `/media/radio-enabled-learning/${ch.slug}`,
            },
          ],
        })),
        {
          id: 'med-archives',
          title: 'Media Archives',
          livePath: '/media/archives',
          sections: [
            {
              id: 'med-arch-sec',
              title: `1. Archived Reports (${(mediaPortal.archiveFiles || []).length} Documents)`,
              detail: 'Edit archive intro and upload/manage archived PDF files.',
              editHref: '/admin/globals/media-portal?tab=2',
              liveHref: '/media/archives',
            },
          ],
        },
      ],
    },
    {
      id: 'nirf',
      title: 'NIRF & IQAC',
      livePath: '/nirf',
      summary: 'NIRF Rankings, AICTE Mandatory Disclosure, NISP, IQAC Sub-Pages & Committee Disclosures.',
      subPages: [
        {
          id: 'nirf-core',
          title: 'NIRF Overview, College, Overall, AICTE & NISP',
          livePath: '/nirf',
          sections: [
            {
              id: 'nirf-land',
              title: '1. NIRF Overview Landing Content',
              detail: 'Edit /nirf overview text using Visual Rich Text.',
              editHref: '/admin/globals/nirf-iqac-portal?tab=1',
              liveHref: '/nirf',
            },
            {
              id: 'nirf-col',
              title: `2. NIRF College Reports (${(nirfIqacPortal.nirfCollegeFiles || []).length} PDFs)`,
              detail: 'Upload or manage annual NIRF College ranking PDFs.',
              editHref: '/admin/globals/nirf-iqac-portal?tab=1',
              liveHref: '/nirf/college',
            },
            {
              id: 'nirf-ov',
              title: `3. NIRF Overall Reports (${(nirfIqacPortal.nirfOverallFiles || []).length} PDFs)`,
              detail: 'Upload or manage annual NIRF Overall PDFs.',
              editHref: '/admin/globals/nirf-iqac-portal?tab=1',
              liveHref: '/nirf/over-all',
            },
            {
              id: 'nirf-aicte',
              title: `4. AICTE Mandatory Disclosure & NISP (${(nirfIqacPortal.aicteFiles || []).length + (nirfIqacPortal.nispFiles || []).length} PDFs)`,
              detail: 'Manage AICTE & NISP PDF documents.',
              editHref: '/admin/globals/nirf-iqac-portal?tab=1',
              liveHref: '/nirf/aicte',
            },
            {
              id: 'nirf-griev',
              title: '5. Online Grievance Redressal Mechanism',
              detail: 'Edit online grievance policy page content.',
              editHref: '/admin/globals/nirf-iqac-portal?tab=1',
              liveHref: '/nirf/online-grievance-redressal-mechanism',
            },
          ],
        },
        ...(nirfIqacPortal.iqacSections || []).map((q) => ({
          id: `iqac-${q.slug}`,
          title: `IQAC: ${q.title}`,
          livePath: `/${q.slug.replace(/^\/+|\/+$/g, '')}`,
          badge: `${(q.iqacFiles || []).length} PDFs`,
          sections: [
            {
              id: `iqac-sec-${q.slug}`,
              title: `1. ${q.title} Content & PDFs`,
              detail: `Edit visual content and manage ${(q.iqacFiles || []).length} attached PDF reports.`,
              editHref: `/admin/globals/nirf-iqac-portal?tab=2&row=${encodeURIComponent(q.title)}`,
              liveHref: `/${q.slug.replace(/^\/+|\/+$/g, '')}`,
            },
          ],
        })),
        ...(nirfIqacPortal.mandatorySections || []).map((m) => ({
          id: `mand-${m.slug}`,
          title: `Disclosure: ${m.title}`,
          livePath: `/${m.slug.replace(/^\/+|\/+$/g, '')}`,
          badge: `${(m.mandatoryFiles || []).length} PDFs`,
          sections: [
            {
              id: `mand-sec-${m.slug}`,
              title: `1. ${m.title} Content & Committee Minutes`,
              detail: `Edit committee info and manage ${(m.mandatoryFiles || []).length} PDFs.`,
              editHref: `/admin/globals/nirf-iqac-portal?tab=3&row=${encodeURIComponent(m.title)}`,
              liveHref: `/${m.slug.replace(/^\/+|\/+$/g, '')}`,
            },
          ],
        })),
      ],
    },
    {
      id: 'gallery',
      title: 'Gallery & Media',
      livePath: '/gallery',
      summary: `Photo Gallery albums (${totalGalleryPhotos} photos) and Central Media & PDF Library (${mediaCountRes.totalDocs} files).`,
      subPages: [
        {
          id: 'gal-page',
          title: 'Campus & Institutional Photo Gallery',
          livePath: '/gallery',
          badge: `${totalGalleryPhotos} Photos`,
          sections: [
            {
              id: 'gal-album-sec',
              title: `1. Manage Photo Gallery Albums (${galleryRes.totalDocs} Album, ${totalGalleryPhotos} Photos)`,
              detail: 'Upload, caption, or reorder campus photos shown in /gallery grid.',
              editHref: '/admin/collections/gallery-albums',
              liveHref: '/gallery',
            },
          ],
        },
        {
          id: 'gal-media-lib',
          title: 'Central Media & PDFs Library',
          livePath: '/admin/collections/media',
          badge: `${mediaCountRes.totalDocs} Files`,
          sections: [
            {
              id: 'gal-media-browse',
              title: `1. Browse / Search Media Library (${mediaCountRes.totalDocs} Assets)`,
              detail: 'All website images, icons, faculty portraits, and PDFs stored here.',
              editHref: '/admin/collections/media',
            },
            {
              id: 'gal-media-up',
              title: '2. Upload New Photo or PDF',
              detail: 'Upload images or PDF documents to use anywhere across pages.',
              editHref: '/admin/collections/media/create',
            },
          ],
        },
      ],
    },
    {
      id: 'contact',
      title: 'Contact Us',
      livePath: '/contact-us',
      summary: 'College address, phone/fax/email cards, Google Map embed, Enquiry Form headings & Inbox.',
      subPages: [
        {
          id: 'contact-page',
          title: 'Contact Us Page',
          livePath: '/contact-us',
          sections: [
            {
              id: 'contact-info-sec',
              title: '1. Address, Phone, Email & Map Embed',
              detail: `${siteSettings.addressTitle || 'College Address'} • ${siteSettings.phone || ''} • ${siteSettings.generalEmail || ''}`,
              editHref: '/admin/globals/site-settings?tab=3',
              liveHref: '/contact-us',
            },
            {
              id: 'contact-labels-sec',
              title: '2. Contact Card & Enquiry Form Headings',
              detail: 'Edit headings on the 3 Contact cards, Enquiry Form title, and Submit button label.',
              editHref: '/admin/globals/site-settings?tab=3',
              liveHref: '/contact-us',
            },
            {
              id: 'contact-inbox-sec',
              title: `3. Enquiry, Grievance & Fee Form Inbox (${inquiriesRes.totalDocs})`,
              detail: 'Read, track status, and reply to incoming visitor enquiries.',
              editHref: '/admin/collections/contact-inquiries',
            },
          ],
        },
      ],
    },
    {
      id: 'site-setup',
      title: 'Site Setup & Navigation',
      livePath: '/',
      summary: 'Header Branding, Top Navigation Menu, Notice Ticker, Footer Links & Custom Pages.',
      subPages: [
        {
          id: 'setup-header',
          title: 'Header, Logo, Badges & Ticker',
          livePath: '/',
          sections: [
            {
              id: 'setup-brand',
              title: '1. College Name, Logo, NAAC/ISO Badges & Acharya Portraits',
              detail: `${(siteSettings.acharyaPortraits || []).length} Acharya portraits and institution header branding.`,
              editHref: '/admin/globals/site-settings?tab=1',
              liveHref: '/',
            },
            {
              id: 'setup-ticker',
              title: '2. National Ragging Badge & Scrolling Notice Ticker',
              detail: `${(siteSettings.marqueeItems || []).length} ticker announcements shown below the header.`,
              editHref: '/admin/globals/site-settings?tab=2',
              liveHref: '/',
            },
          ],
        },
        {
          id: 'setup-nav',
          title: 'Main Navigation Menu',
          livePath: '/',
          badge: `${(navigation.items || []).length} Menus`,
          sections: [
            {
              id: 'setup-nav-sec',
              title: `1. Top Menu Items & Mega Dropdowns (${(navigation.items || []).length} Items)`,
              detail: 'Add, rename, reorder top bar items and nested submenus across the whole site.',
              editHref: '/admin/globals/navigation',
              liveHref: '/',
            },
          ],
        },
        {
          id: 'setup-footer',
          title: 'Footer & Inner Page Sidebar',
          livePath: '/',
          sections: [
            {
              id: 'setup-ftr-sec',
              title: '1. Quick Links, Social Icons, Copyright & Sidebar Facilities Carousel',
              detail: `${(siteSettings.quickLinks || []).length} footer links, ${(siteSettings.socialLinks || []).length} social icons & ${(siteSettings.sidebarFacilities || []).length} sidebar slides.`,
              editHref: '/admin/globals/site-settings?tab=4',
              liveHref: '/',
            },
          ],
        },
        {
          id: 'setup-design',
          title: 'Website Design, Colors, Fonts & Layout Structure',
          livePath: '/',
          sections: [
            {
              id: 'setup-design-colors',
              title: '1. Theme Color Presets & Brand Color Palette',
              detail: 'Switch color theme or edit primary maroon, header navy, footer bar, text, and section backgrounds.',
              editHref: '/admin/globals/website-design?tab=1',
            },
            {
              id: 'setup-design-typo',
              title: '2. Typography, Container Width & Card Corners',
              detail: 'Edit body/heading fonts, base text size, container max width, border radius, and section spacing.',
              editHref: '/admin/globals/website-design?tab=2',
            },
            {
              id: 'setup-design-layout',
              title: '3. Header, Footer & Inner Page Column Layout',
              detail: 'Toggle sticky menu, Acharya portraits, news ticker, footer theme, calendar, and sidebar left/right/full-width.',
              editHref: '/admin/globals/website-design?tab=3',
            },
            {
              id: 'setup-design-home',
              title: '4. Home Page Section Order & Visibility',
              detail: 'Rearrange section order or toggle Hero Slider, Quick Links, Welcome Split, News Carousel, Campus & Circulars.',
              editHref: '/admin/globals/website-design?tab=4',
            },
          ],
        },
        {
          id: 'setup-pages',
          title: `Custom Website Pages (${pagesListRes.totalDocs})`,
          livePath: '/admin/collections/pages',
          badge: `${pagesListRes.totalDocs} Pages`,
          sections: [
            {
              id: 'setup-pages-create',
              title: '1. Create a Brand-New Website Page',
              detail: 'Publish a new page anywhere on your website using the Visual Rich Text editor.',
              editHref: '/admin/collections/pages/create',
            },
            {
              id: 'setup-pages-list',
              title: `2. Browse All Pages Collection (${pagesListRes.totalDocs})`,
              detail: 'Filter, publish/draft, edit breadcrumbs or structured boxes across all routes.',
              editHref: '/admin/collections/pages',
            },
          ],
        },
      ],
    },
  ]

  const initialLayout = normalizePageLayoutConfig(websiteDesign?.pageLayoutConfig)
  for (const [sectionId, fieldName] of Object.entries(HOME_SECTION_VISIBILITY_FIELD_MAP)) {
    const flagVal = (websiteDesign as unknown as Record<string, unknown> | null)?.[fieldName]
    if (typeof flagVal === 'boolean' && initialLayout.sectionVisibility[sectionId] === undefined) {
      initialLayout.sectionVisibility[sectionId] = flagVal
    }
  }

  const snapshot: AdminDirectorySnapshot = {
    stats: {
      pagesCount: pageGroups.length,
      subPagesCount: pageGroups.reduce((acc, g) => acc + g.subPages.length, 0),
      sectionsCount: pageGroups.reduce(
        (acc, g) => acc + g.subPages.reduce((sAcc, sp) => sAcc + sp.sections.length, 0),
        0,
      ),
      mediaFiles: mediaCountRes.totalDocs,
      applications: appsRes.totalDocs,
      inquiries: inquiriesRes.totalDocs,
      totalDbPages: pagesListRes.totalDocs,
      departmentsCount: departmentsRes.totalDocs,
      coursesCount: coursesRes.totalDocs,
      newsCount: allNewsRes.totalDocs,
      circularsCount: circularsRes.totalDocs,
      galleryPhotos: totalGalleryPhotos,
    },
    hostedUrl: siteSettings.siteBaseUrl || 'https://www.sankaracollege.edu.in',
    pageGroups,
    extraPages: pagesListRes.docs.map((p) => ({
      id: p.id,
      title: p.title,
      path: p.path,
      section: p.section,
      status: p.status || 'published',
    })),
    initialLayout,
  }

  return <WebsiteUiExplorer data={snapshot} />
}

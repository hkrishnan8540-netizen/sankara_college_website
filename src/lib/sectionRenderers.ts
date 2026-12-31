import type {
  AboutUs,
  AcademicsPortal,
  ActivitiesPortal,
  AdmissionsPortal,
  Course,
  Circular,
  Department,
  GalleryAlbum,
  MediaPortal,
  News,
  NirfIqacPortal,
  Page,
  SiteSetting,
} from '@/payload-types'
import {
  normalizeLocalSiteUrl,
  resolveMediaUrl,
  rewriteLegacyHtmlLocalLinks,
  toLocalDocumentViewerUrl,
} from '@/lib/mediaUrl'
import { lexicalToHtmlString, renderFormattedBlockHtml, renderFormattedTextHtml } from '@/lib/richTextHtml'
import { isSectionShown } from '@/lib/pageLayoutConfig'

interface LinkLikeItem {
  label?: string | null
  pdfFile?: unknown
  pdfUrl?: string | null
  fileUrl?: string | null
  url?: string | null
}

function resolveDocumentUrl(
  fileField: unknown,
  urlFallback?: string | null,
  defaultFallback = '#',
  title?: string | null,
): string {
  const safeTitle = title || undefined
  const uploaded = resolveMediaUrl(fileField as number | null | undefined)
  if (uploaded) return toLocalDocumentViewerUrl(uploaded, safeTitle)
  const raw = normalizeLocalSiteUrl(urlFallback)
  if (raw) return toLocalDocumentViewerUrl(raw, safeTitle)
  const fallbackNorm = normalizeLocalSiteUrl(defaultFallback)
  return fallbackNorm ? toLocalDocumentViewerUrl(fallbackNorm, safeTitle) : defaultFallback
}

function isLinkAlreadyInHtml(html: string, href: string): boolean {
  if (!html || !href || href === '#') return false
  if (html.includes(href)) return true
  const base = href.split('/').pop()?.split('?')[0]
  return Boolean(base && base.length > 4 && html.includes(base))
}

function renderLinksBulletList(items: LinkLikeItem[], excludeFromHtml?: string): string {
  const rendered = (items || [])
    .map((item) => {
      const href = resolveDocumentUrl(
        item.pdfFile,
        item.pdfUrl || item.fileUrl || item.url,
        '#',
        item.label || 'Document',
      )
      if (excludeFromHtml && isLinkAlreadyInHtml(excludeFromHtml, href)) return ''
      return `<li><a href="${esc(href)}" download>${esc(item.label || 'Document')}</a></li>`
    })
    .filter(Boolean)
  if (rendered.length === 0) return ''
  return `<div class="grey-box bullet-pts inner-pg-bullet"><ul>${rendered.join('\n')}</ul></div>`
}

function renderRichAndLegacySection({
  title,
  richContent,
  overrideLegacyHtml,
  bodyHtml,
  files = [],
  summaryText = '',
  bulletsHtml = '',
  filesAsDownloads = false,
}: {
  title: string
  richContent?: unknown
  overrideLegacyHtml?: boolean | null
  bodyHtml?: string | null
  files?: LinkLikeItem[]
  summaryText?: string
  bulletsHtml?: string
  filesAsDownloads?: boolean
}): string {
  const richHtml = lexicalToHtmlString(richContent)
  const hasLegacy = Boolean(bodyHtml && bodyHtml.trim().length > 0)

  const buildFilesBlock = (excludeHtml?: string) => {
    if (!files || files.length === 0) return ''
    if (!filesAsDownloads) return renderLinksBulletList(files, excludeHtml)
    const lis = files
      .map((f) => {
        const href = resolveDocumentUrl(f.pdfFile, f.pdfUrl || f.fileUrl || f.url)
        if (excludeHtml && isLinkAlreadyInHtml(excludeHtml, href)) return ''
        return `<li><a download="" href="${esc(href)}"><p>${esc(f.label || 'Download')}</p> <span></span></a></li>`
      })
      .filter(Boolean)
    if (lis.length === 0) return ''
    return `<div class="downloads"><ul class="application-list">${lis.join('\n')}</ul></div>`
  }

  if (overrideLegacyHtml || !hasLegacy) {
    const cleanSummary = summaryText ? `<p>${esc(summaryText)}</p>` : ''
    const filesBlock = buildFilesBlock()
    return `<h1>${esc(title)}</h1>\n${cleanSummary}\n${richHtml}\n${bulletsHtml}\n${filesBlock}`
  }

  const sanitizedLegacy = sanitizeBalancedInnerHtml(bodyHtml)
  const baseWithHeading = /<h1[\s>]/i.test(sanitizedLegacy)
    ? sanitizedLegacy
    : `<h1>${esc(title)}</h1>\n${sanitizedLegacy}`
  const appendedFiles = buildFilesBlock(sanitizedLegacy)
  const parts = [baseWithHeading]
  if (richHtml) parts.push(richHtml)
  if (appendedFiles) parts.push(appendedFiles)
  return parts.join('\n')
}

function esc(str: string | null | undefined): string {
  if (!str) return ''
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/**
 * Strips extra unmatched trailing </div> tags copied from page wrappers so injecting inner
 * HTML back into .depart-l never prematurely closes .depart-l / .row / .depart-pad.
 */
function sanitizeBalancedInnerHtml(rawHtml: string | null | undefined): string {
  if (!rawHtml) return ''
  let html = rawHtml.trim()
  const countBalance = (input: string) => {
    const opens = (input.match(/<div\b/gi) || []).length
    const closes = (input.match(/<\/div\s*>/gi) || []).length
    return opens - closes
  }
  while (countBalance(html) < 0 && /<\/div\s*>$/i.test(html)) {
    html = html.replace(/<\/div\s*>$/i, '').trim()
  }
  return html
}

function normalizePath(href: string | null | undefined): string {
  if (!href) return '/'
  if (href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('javascript:')) {
    return href
  }
  const clean = href.replace(/\/+$/, '')
  return clean || '/'
}

export function renderRightSidebar(
  sidebarTitle: string,
  sidebarLinks: { label: string; href: string; active?: boolean | null }[],
  activePath: string,
  siteSettings?: Partial<SiteSetting> | null,
  showMenuBox = true,
): string {
  const cleanActive = '/' + activePath.replace(/^\/+|\/+$/g, '')
  const linksHtml = (sidebarLinks || [])
    .map((l) => {
      const targetHref = normalizePath(l.href)
      const isAct = l.active || targetHref === cleanActive
      return `<li${isAct ? ' class="active"' : ''}><a href="${esc(l.href)}">${esc(l.label)}</a></li>`
    })
    .join('\n')

  const radioTitle = siteSettings?.radioWidgetTitle || 'Radio Enabled Learning'
  const radioImg = resolveMediaUrl(siteSettings?.radioWidgetImage)
  const radioHref = siteSettings?.radioWidgetHref || '/media/radio-enabled-learning'
  const titleWords = radioTitle.split(/\s+/)
  const radioCaptionHtml =
    titleWords.length >= 3
      ? `${esc(titleWords[0])}<br>${esc(titleWords[1])}<br> ${esc(titleWords.slice(2).join(' '))}`
      : esc(radioTitle)

  const facilities = (siteSettings?.sidebarFacilities || []).map((f) => ({
    img: resolveMediaUrl(f.image),
    caption: f.caption,
    href: f.href,
  }))

  const facSlides = facilities
    .map(
      (f) => `<div class="item">
  <a href="${esc(f.href || '/about-us/the-campus')}">
    ${f.img ? `<div class="fac-img"><img src="${esc(f.img)}"></div>` : ''}
    <p>${esc(f.caption)}</p>
  </a>
</div>`,
    )
    .join('\n')

  const facHeading = siteSettings?.facilitiesHeading || 'Facilities'

  return `<div class="depart-r">
  ${showMenuBox ? `<div class="fac-list">
    <h2>${esc(sidebarTitle)}</h2>
    <ul>
      ${linksHtml}
    </ul>
  </div>` : ''}
  <div class="radio-learn">
    ${radioImg ? `<img src="${esc(radioImg)}" alt="${esc(radioTitle)}">` : ''}
    <div class="radio-cap">
      <h2>${radioCaptionHtml}</h2>
      <a href="${esc(radioHref)}">Live Stream</a>
    </div>
  </div>
  ${facilities.length > 0 ? `<div class="facility-car">
    <h2>${esc(facHeading)}</h2>
    <div class="owl-carousel" id="dept-car">
      ${facSlides}
    </div>
  </div>` : ''}
</div>`
}

export function wrapTwoColumn({
  leftHtml,
  leftClass = 'depart-l',
  sidebarTitle,
  sidebarLinks,
  activePath,
  siteSettings,
  showSidebarMenu = true,
}: {
  leftHtml: string
  leftClass?: string
  sidebarTitle: string
  sidebarLinks: { label: string; href: string; active?: boolean | null }[]
  activePath: string
  siteSettings?: Partial<SiteSetting> | null
  showSidebarMenu?: boolean
}): string {
  return `<div class="depart-pad">
  <div class="row">
    <div class="${leftClass}">
      ${leftHtml}
    </div>
    ${renderRightSidebar(sidebarTitle, sidebarLinks, activePath, siteSettings, showSidebarMenu)}
  </div>
</div>`
}

export function renderAboutHistoryHtml(
  aboutUs: AboutUs,
  sectionVisibility?: Record<string, boolean>,
): string {
  const showGenesis = isSectionShown(sectionVisibility, 'about-genesis')
  const showPatrons = isSectionShown(sectionVisibility, 'about-patrons')

  const genParas = (aboutUs.genesisParagraphs || [])
    .map((p) => `<p>${renderFormattedTextHtml(p.text)}</p>`)
    .join('\n')

  const patronCards = (aboutUs.patronCards || [])
    .map((card) => {
      const boxCls = card.cardStyle === 'grey' ? 'white-box grey-box' : 'white-box'
      const imgCls = card.imageOnRight ? 'pat-l img-r' : 'pat-l'
      const imgSrc = resolveMediaUrl(card.image)
      const paras = (card.patronParagraphs || []).map((p) => `<p>${renderFormattedTextHtml(p.text)}</p>`).join('\n')
      return `<div class="${boxCls}">
  ${imgSrc ? `<div class="${imgCls}"><img src="${esc(imgSrc)}"></div>` : ''}
  <div class="pat-r">
    ${paras}
  </div>
</div>`
    })
    .join('\n')

  const parts: string[] = []
  if (showGenesis) {
    parts.push(`<div class="genesis">
  <div class="row">
    <div class="genesis-l">
      <h1>${esc(aboutUs.genesisHeading || 'Genesis')}</h1>
      ${genParas}
    </div>
    <div class="genesis-r">
      ${resolveMediaUrl(aboutUs.genesisImage) ? `<img src="${esc(resolveMediaUrl(aboutUs.genesisImage))}">` : ''}
    </div>
  </div>
</div>`)
  }
  if (showPatrons) {
    parts.push(`<div class="patron">
  <div class="row">
    <h1>${esc(aboutUs.patronHeading || 'Our Patron')}</h1>
    <p class="center">${renderFormattedTextHtml(aboutUs.patronIntro || '')}</p>
    ${patronCards}
  </div>
</div>`)
  }
  return parts.join('\n')
}

export function renderAboutVisionHtml(
  aboutUs: AboutUs,
  sectionVisibility?: Record<string, boolean>,
): string {
  const showQuote = isSectionShown(sectionVisibility, 'vision-quote')
  const showGallery = isSectionShown(sectionVisibility, 'vision-gallery')

  const pillars = (aboutUs.visionPillars || [])
    .map((pillar) => {
      const bullets = (pillar.visionBullets || []).map((b) => `<li>${renderFormattedTextHtml(b.text)}</li>`).join('\n')
      const imgSrc = resolveMediaUrl(pillar.image)
      return `<li>
  <div class="wid-30">
    <h2>${esc(pillar.title)}</h2>
    ${imgSrc ? `<img src="${esc(imgSrc)}" alt="">` : ''}
    <ul>${bullets}</ul>
  </div>
</li>`
    })
    .join('\n')

  const inaug = (aboutUs.inaugurationImages || [])
    .map((img) => {
      const photoUrl = resolveMediaUrl(img.thumbImage)
      return photoUrl ? `<li><a class="fancybox" href="${esc(photoUrl)}" data-fancybox-group="gallery"><img src="${esc(photoUrl)}" alt="${esc(img.caption || '')}"></a></li>` : ''
    })
    .join('\n')

  const collectorUrl = resolveMediaUrl(aboutUs.collectorThumb)

  const quoteBlock = showQuote
    ? `<div class="quotes">${esc(aboutUs.visionQuote || '')}</div>
    <div class="clear"></div>
    <div class="mission">
      <ul>${pillars}</ul>
    </div>
    <div class="clear"></div>`
    : ''

  const galleryBlock = showGallery
    ? `<div class="image-pad">
      <div class="wid-60">
        <h2>${esc(aboutUs.inaugurationTitle || 'Inauguration of Humanities Block')}</h2>
        <ul>${inaug}</ul>
      </div>
      <div class="wid-32">
        <h2>${esc(aboutUs.collectorTitle || 'District Collector Inaugurates Placement Drive and Exhibition')}</h2>
        ${collectorUrl ? `<div class="single-img">
          <a class="fancybox" href="${esc(collectorUrl)}" data-fancybox-group="gallery"><img src="${esc(collectorUrl)}" alt="${esc(aboutUs.collectorTitle || '')}"></a>
        </div>` : ''}
      </div>
    </div>`
    : ''

  if (!quoteBlock && !galleryBlock) return ''

  return `<div class="vision-pad p-50 bdr-btm">
  <div class="row">
    ${quoteBlock}
    ${galleryBlock}
  </div>
</div>`
}

export function renderAboutCommitteeHtml(
  aboutUs: AboutUs,
  sectionVisibility?: Record<string, boolean>,
): string {
  if (!isSectionShown(sectionVisibility, 'committee-members')) return ''
  const items = (aboutUs.committeeMembers || [])
    .map(
      (m) => `<li>
  ${resolveMediaUrl(m.photo) ? `<div class="commit-img"><img src="${esc(resolveMediaUrl(m.photo))}" alt=""></div>` : ''}
  <h2>${esc(m.name)} ${m.qualification ? `<small>${esc(m.qualification)}</small>` : ''}</h2>
  <span>${esc(m.role)}</span>
</li>`,
    )
    .join('\n')

  return `<div class="members m-50 bdr-btm">
  <div class="row">
    <ul>${items}</ul>
  </div>
</div>`
}

export function renderAboutCampusHtml(
  aboutUs: AboutUs,
  sectionVisibility?: Record<string, boolean>,
): string {
  const showBlocks = isSectionShown(sectionVisibility, 'campus-blocks')
  const showFacilities = isSectionShown(sectionVisibility, 'campus-facilities')

  const blocks = (aboutUs.campusBlocks || [])
    .map(
      (b) => `<li class="tableItem">
  <a href="javascript:void(0);">
    ${resolveMediaUrl(b.image) ? `<div class="campus-img"><img src="${esc(resolveMediaUrl(b.image))}" alt=""></div>` : ''}
    <div class="block-txt">
      <span${b.labelColor === 'blue' ? ' class="blue"' : ''}>${esc(b.label || 'The Campus')}</span>
      <p>${esc(b.description)}</p>
    </div>
  </a>
</li>`,
    )
    .join('\n')

  const leftList = (aboutUs.facilitiesLeft || []).map((f) => `<li>${renderFormattedTextHtml(f.text)}</li>`).join('\n')
  const rightList = (aboutUs.facilitiesRight || []).map((f) => `<li>${renderFormattedTextHtml(f.text)}</li>`).join('\n')

  const parts: string[] = []
  if (showBlocks) {
    parts.push(`<div class="campus-list">
  <div class="row">
    <ul class="paginationTable">${blocks}</ul>
    <div id="pagination-container">
      <p class="paginacaoCursor" id="beforePagination"><img src="/api/media/file/pagination-prev.png"></p>
      <p class="paginacaoCursor" id="afterPagination"><img src="/api/media/file/pagination-next.png"></p>
    </div>
  </div>
</div>`)
  }
  if (showFacilities) {
    parts.push(`<div class="facility-pad">
  <div class="row">
    &nbsp;
    <h1>${esc(aboutUs.facilitiesHeading || 'Our Facility')}</h1>
    <div class="list-l"><ul>${leftList}</ul></div>
    <div class="list-l list-r"><ul>${rightList}</ul></div>
  </div>
</div>`)
  }
  return parts.join('\n')
}

export function renderAboutApprovalsHtml(
  aboutUs: AboutUs,
  page: Page | null,
  siteSettings: Partial<SiteSetting> | null,
  sectionVisibility?: Record<string, boolean>,
): string {
  const showLists = isSectionShown(sectionVisibility, 'approvals-lists')
  const sectionsHtml = showLists
    ? (aboutUs.approvalSections || [])
        .map((sec) => {
          const lis = (sec.approvalBullets || [])
            .map((b) =>
              b.labelPrefix
                ? `<li><strong>${esc(b.labelPrefix)}</strong> ${renderFormattedTextHtml(b.text)}</li>`
                : `<li>${renderFormattedTextHtml(b.text)}</li>`,
            )
            .join('\n')
          return `<h5>${esc(sec.sectionHeading)}</h5>
<div class="grey-box bullet-pts inner-pg-bullet">
  <ul>${lis}</ul>
</div>`
        })
        .join('\n')
    : ''

  const leftHtml = showLists
    ? `<h1>${esc(aboutUs.approvalsHeading || 'Approvals and Recognitions')}</h1>
<div class="inner-pg-h5-align">
  ${sectionsHtml}
</div>`
    : ''

  const sidebarLinks =
    (page?.sidebarLinks && page.sidebarLinks.length > 0
      ? page.sidebarLinks
      : [
          { label: 'History', href: '/about-us/history' },
          { label: 'Vision and Mission', href: '/about-us/vision-and-mission' },
          { label: 'Management Commitee', href: '/about-us/management-commitee' },
          { label: 'Academic Council', href: '/about-us/academic-council' },
          { label: 'Governing Body', href: '/about-us/statutory-bodies-under-autonomous-scheme' },
          { label: 'Approvals and Recognitions', href: '/about-us/approvals-and-recognitions' },
          { label: 'The Campus', href: '/about-us/the-campus' },
          { label: 'Special Features', href: '/about-us/special-features' },
        ]) || []

  return wrapTwoColumn({
    leftHtml,
    leftClass: 'depart-l admission',
    sidebarTitle: page?.sidebarTitle || 'About Us',
    sidebarLinks,
    activePath: 'about-us/approvals-and-recognitions',
    siteSettings,
  })
}

export function renderDepartmentsIndexHtml(
  departments: Department[],
  sectionVisibility?: Record<string, boolean>,
  subPageVisibility?: Record<string, boolean>,
): string {
  if (!isSectionShown(sectionVisibility, 'dept-grid')) return ''
  const visibleDepartments = departments.filter(
    (d) =>
      subPageVisibility?.[`dept-${d.id}`] !== false &&
      isSectionShown(sectionVisibility, `d-${d.id}-card`),
  )
  const items = visibleDepartments
    .map((d, idx) => {
      const spanCls = d.iconBgColor === 'maroon' || (idx % 2 === 1 && d.iconBgColor !== 'navy') ? ' class="pink-bg"' : ''
      const href = '/' + (d.pagePath || `departments/${d.slug}`).replace(/^\/+|\/+$/g, '')
      const iconSrc = resolveMediaUrl(d.icon)
      return `<li>
  <span${spanCls}>${iconSrc ? `<img src="${esc(iconSrc)}" alt="">` : ''}</span>
  <h2>${esc(d.name)}</h2>
  <p>${esc(d.shortDescription || '')}</p>
  <a href="${esc(href)}">Read More </a>
</li>`
    })
    .join('\n')

  return `<div class="depart-list all-dep-pg">
  <div class="row">
    <ul>${items}</ul>
  </div>
</div>`
}

export function renderDepartmentAboutHtml(
  dept: Department,
  page: Page | null,
  activePath: string,
  siteSettings: Partial<SiteSetting> | null,
  sectionVisibility?: Record<string, boolean>,
): string {
  const showAbout = isSectionShown(sectionVisibility, `d-${dept.id}-about`)
  const showSidebarMenu = isSectionShown(sectionVisibility, `d-${dept.id}-sidebar`)

  const sidebarLinks =
    dept.subPages && dept.subPages.length > 0
      ? dept.subPages
      : page?.sidebarLinks || []

  if (!showAbout) {
    return wrapTwoColumn({
      leftHtml: '',
      leftClass: 'depart-l',
      sidebarTitle: page?.sidebarTitle || dept.name,
      sidebarLinks,
      activePath,
      siteSettings,
      showSidebarMenu,
    })
  }

  const aboutImgSrc = resolveMediaUrl(dept.aboutImage)
  const aboutRichHtml = lexicalToHtmlString(dept.aboutRichContent)
  const hasRichStructure =
    Boolean(aboutImgSrc) ||
    Boolean(aboutRichHtml) ||
    Boolean(dept.aboutIntroParagraph?.trim()) ||
    (dept.aboutSideParagraphs && dept.aboutSideParagraphs.length > 0) ||
    (dept.aboutHighlights && dept.aboutHighlights.length > 0)

  if (!hasRichStructure && dept.aboutHtml) {
    const innerMatch = dept.aboutHtml.match(
      /<div class="depart-l([^"]*)">\s*([\s\S]*?)<\/div>\s*<div class="depart-r">/,
    )
    if (innerMatch && innerMatch[2]) {
      const clsName = `depart-l${innerMatch[1] || ''}`
      const rawNoH1 = innerMatch[2].replace(/^<h1>[\s\S]*?<\/h1>/i, '').trim()
      return wrapTwoColumn({
        leftHtml: `<h1>${esc(dept.aboutHeading || dept.name)}</h1>\n${sanitizeBalancedInnerHtml(rawNoH1)}`,
        leftClass: clsName,
        sidebarTitle: page?.sidebarTitle || dept.name,
        sidebarLinks,
        activePath,
        siteSettings,
        showSidebarMenu,
      })
    }
    return dept.aboutHtml
  }

  const parts: string[] = []
  parts.push(`<h1>${esc(dept.aboutHeading || dept.name)}</h1>`)

  if (dept.aboutIntroParagraph) {
    parts.push(renderFormattedBlockHtml(dept.aboutIntroParagraph))
  }

  if (aboutImgSrc || (dept.aboutSideParagraphs && dept.aboutSideParagraphs.length > 0)) {
    const sidePs = (dept.aboutSideParagraphs || []).map((p) => `<p>${renderFormattedTextHtml(p.text)}</p>`).join('\n')
    parts.push(`<div class="dept-inn-cnt">
  ${aboutImgSrc ? `<div class="d-img-l"><img src="${esc(aboutImgSrc)}" alt="${esc(dept.name)}"></div>` : ''}
  <div class="d-img-r">${sidePs}</div>
</div>`)
  }

  if (dept.aboutHighlights && dept.aboutHighlights.length > 0) {
    const hLis = dept.aboutHighlights.map((h) => `<li>${renderFormattedTextHtml(h.text)}</li>`).join('\n')
    parts.push(`<div class="grey-box objective">
  ${dept.aboutHighlightsTitle ? `<h3>${esc(dept.aboutHighlightsTitle)}</h3>` : ''}
  <ul>${hLis}</ul>
</div>`)
  }

  if (aboutRichHtml) {
    parts.push(aboutRichHtml)
  }

  if (dept.aboutExtraHtml && !dept.aboutExtraHtml.includes('class="depart-pad"') && !dept.aboutExtraHtml.includes('class="depart-l')) {
    parts.push(sanitizeBalancedInnerHtml(dept.aboutExtraHtml))
  }

  return wrapTwoColumn({
    leftHtml: parts.join('\n'),
    leftClass: hasRichStructure ? 'depart-l' : 'depart-l admission',
    sidebarTitle: page?.sidebarTitle || dept.name,
    sidebarLinks,
    activePath,
    siteSettings,
    showSidebarMenu,
  })
}

export function renderDepartmentStaffHtml(
  dept: Department,
  page: Page | null,
  activePath: string,
  siteSettings: Partial<SiteSetting> | null,
  sectionVisibility?: Record<string, boolean>,
): string {
  const showStaff = isSectionShown(sectionVisibility, `d-${dept.id}-staff`)
  const showSidebarMenu = isSectionShown(sectionVisibility, `d-${dept.id}-sidebar`)
  const sidebarLinks =
    dept.subPages && dept.subPages.length > 0 ? dept.subPages : page?.sidebarLinks || []

  if (!showStaff) {
    return wrapTwoColumn({
      leftHtml: '',
      leftClass: 'depart-l',
      sidebarTitle: page?.sidebarTitle || dept.name,
      sidebarLinks,
      activePath,
      siteSettings,
      showSidebarMenu,
    })
  }

  const members = dept.staffMembers || []
  if (members.length === 0 && page?.contentHtml) {
    return page.contentHtml
  }
  const lis = members
    .map((m) => {
      const mailto = m.email ? `<a href="mailto:${esc(m.email)}">${esc(m.email)}</a>` : ''
      const profileHref = resolveDocumentUrl(
        m.profilePdfFile,
        m.profilePdfUrl,
        '',
        `${m.name || 'Faculty'} Profile`,
      )
      const plus = profileHref
        ? `<a href="${esc(profileHref)}" class="plus" download>+</a>`
        : `<a href="javascript:void(0);" class="plus">+</a>`
      const photoSrc = resolveMediaUrl(m.photo)
      return `<li>
  ${photoSrc ? `<div class="faculty-list-img"><img src="${esc(photoSrc)}" alt="faculty"></div>` : ''}
  <div class="faculty-list-cnt">
    ${m.uniqueId ? `<p><strong>Unique ID </strong> ${esc(m.uniqueId)}</p>` : ''}
    <p><strong>Name </strong> ${esc(m.name)}</p>
    ${m.designation ? `<p><strong>Designation</strong> ${esc(m.designation)}</p>` : ''}
    ${m.qualification ? `<p><strong>Qualification</strong> ${esc(m.qualification)}</p>` : ''}
    ${m.dateOfJoining ? `<p><strong>Date of Joining</strong> ${esc(m.dateOfJoining)}</p>` : ''}
    ${m.email ? `<p><strong>Email</strong> ${mailto}</p>` : ''}
    ${m.mobile ? `<p><strong>Mobile</strong> ${esc(m.mobile)}</p>` : ''}
  </div>
  ${plus}
</li>`
    })
    .join('\n')

  return wrapTwoColumn({
    leftHtml: `<h1>Staff Details</h1>\n<ul class="faculty-list">\n${lis}\n</ul>`,
    leftClass: 'depart-l',
    sidebarTitle: page?.sidebarTitle || dept.name,
    sidebarLinks,
    activePath,
    siteSettings,
    showSidebarMenu,
  })
}

export function renderDepartmentSyllabusHtml(
  dept: Department,
  page: Page | null,
  activePath: string,
  siteSettings: Partial<SiteSetting> | null,
  sectionVisibility?: Record<string, boolean>,
): string {
  const showSyllabus = isSectionShown(sectionVisibility, `d-${dept.id}-syllabus`)
  const showSidebarMenu = isSectionShown(sectionVisibility, `d-${dept.id}-sidebar`)
  const sidebarLinks =
    dept.subPages && dept.subPages.length > 0 ? dept.subPages : page?.sidebarLinks || []

  if (!showSyllabus) {
    return wrapTwoColumn({
      leftHtml: '',
      leftClass: 'depart-l',
      sidebarTitle: page?.sidebarTitle || dept.name,
      sidebarLinks,
      activePath,
      siteSettings,
      showSidebarMenu,
    })
  }

  const groups = dept.syllabusGroups || []
  if (groups.length === 0 && page?.contentHtml) {
    return page.contentHtml
  }

  const accHtml = groups
    .map((grp) => {
      const files = grp.syllabusFiles || []
      // Group sequentially by levelHeading -> categoryHeading preserving exact reference headings
      const chunks: string[] = []
      let lastLevel: string | null = null
      let lastCat: string | null = null
      let openUl = false

      const flushList = () => {
        if (openUl) {
          chunks.push('</ul></div>')
          openUl = false
        }
      }

      for (const f of files) {
        const lvl = f.levelHeading || ''
        const cat = f.categoryHeading || ''
        if (lvl !== lastLevel) {
          flushList()
          if (lastLevel !== null) {
            chunks.push('<div class="clear"></div>')
          }
          if (lvl) chunks.push(`<h2>${esc(lvl)}</h2>`)
          lastLevel = lvl
          lastCat = null
        }
        if (cat !== lastCat) {
          flushList()
          if (cat) chunks.push(`<h3>${esc(cat)}</h3>`)
          lastCat = cat
        }
        if (!openUl) {
          chunks.push('<div class="downloads"><ul class="application-list">')
          openUl = true
        }
        const pdfHref = resolveDocumentUrl(f.pdfFile, f.pdfUrl, '#', f.label)
        chunks.push(
          `<li><a download="" href="${esc(pdfHref)}"><p>${esc(f.label)}</p> <span></span></a></li>`,
        )
      }
      flushList()
      chunks.push('<div class="clear"></div>')

      return `<div class="accordion_in">
  <div class="acc_head">${esc(grp.academicYearTitle)}</div>
  <div class="acc_content">
    ${chunks.join('\n')}
  </div>
</div>`
    })
    .join('\n')

  return wrapTwoColumn({
    leftHtml: `<h1>Syllabus</h1>\n<div class="accordion-faculty no-margin">\n${accHtml}\n</div>`,
    leftClass: 'depart-l',
    sidebarTitle: page?.sidebarTitle || dept.name,
    sidebarLinks,
    activePath,
    siteSettings,
    showSidebarMenu,
  })
}

export function renderCourseHtml(
  course: Course,
  page: Page | null,
  activePath: string,
  siteSettings: Partial<SiteSetting> | null,
  sectionVisibility?: Record<string, boolean>,
): string {
  const showOverview = isSectionShown(sectionVisibility, `c-${course.id}-overview`)
  const showSemesters = isSectionShown(sectionVisibility, `c-${course.id}-semesters`)
  const sems = course.semesters || []
  const courseRichHtml = lexicalToHtmlString(course.overviewRichContent)
  if (showOverview && showSemesters && sems.length === 0 && !courseRichHtml && course.overviewHtml) {
    return course.overviewHtml
  }
  const accHtml = showSemesters
    ? sems
        .map((sem) => {
          const subLis = (sem.subjects || []).map((s) => `<li>${esc(s.subjectName)}</li>`).join('\n')
          return `<div class="accordion_in">
  <div class="acc_head">${esc(sem.semesterTitle)}</div>
  <div class="acc_content grey-box bullet-pts">
    <ul>${subLis}</ul>
  </div>
</div>`
        })
        .join('\n')
    : ''

  const parts: string[] = []
  if (showOverview) {
    parts.push(`<h1>${esc(course.title)}</h1>`)
    if (courseRichHtml) parts.push(courseRichHtml)
  }
  if (showSemesters && accHtml) {
    parts.push(`<div class="accordion-faculty no-margin">\n${accHtml}\n</div>`)
  }

  const sidebarLinks = page?.sidebarLinks || []
  return wrapTwoColumn({
    leftHtml: parts.join('\n'),
    leftClass: 'depart-l',
    sidebarTitle: page?.sidebarTitle || (course.level === 'PG' ? 'Post Graduate' : 'Under Graduate'),
    sidebarLinks,
    activePath,
    siteSettings,
  })
}

export function renderAdmissionPageHtml(
  pathKey: string,
  ap: AdmissionsPortal,
  page: Page | null,
  siteSettings: Partial<SiteSetting> | null,
  sectionVisibility?: Record<string, boolean>,
): string | null {
  const sidebarLinks =
    page?.sidebarLinks && page.sidebarLinks.length > 0
      ? page.sidebarLinks
      : [
          { label: 'Online Admission Registration', href: '/admission/online-admission' },
          { label: 'Examination Account', href: '/admission/examination-account' },
          { label: 'Semester Account', href: '/admission/semester-account' },
          { label: 'Admission Procedure', href: '/admission/admission-procedure' },
          { label: 'Fee Structure', href: '/admission/fee-structure' },
          { label: 'Download Applications', href: '/admission/download-applications' },
          {
            label: 'Minutes of the Admission Committee Meetings',
            href: '/admission/minutes-of-the-admission-committee-meetings',
          },
        ]

  if (pathKey === 'admission' || pathKey === 'admission/online-admission') {
    const leftHtml = isSectionShown(sectionVisibility, 'adm-online-sec')
      ? `<h1>${esc(ap.onlineTitle || 'Online Admission Registration')}</h1>
<h2>${esc(ap.onlineSubtitle || 'Sri Sankara Arts & Science College Online Admission Registration')}</h2>
<p style="width:100%">${esc(ap.onlineAddress || '').replace(/\n/g, '<br>')}</p>
<a href="${esc(ap.applyNowUrl || 'https://sankaracollege.in')}" class="apply-now" target="_blank" rel="noopener">${esc(ap.applyNowLabel || 'Apply Now')}</a>
<div class="acc-details">
  <div class="fee-lbl">${esc(ap.feeDetailsPrompt || 'For fee details UG/PG programmes click the link')} <a href="${esc(resolveDocumentUrl(ap.feeDetailsPdfFile, ap.feeDetailsPdfUrl, '/wp-uploads/2024/05/courses-offered-30-04-2024-1.pdf'))}" download> ${esc(ap.feeDetailsPdfLabel || 'Fee Details')}</a></div>
  <div class="acc-details">
    <h5>${esc(ap.bankBoxHeading || 'Account Details:')}</h5>
    ${esc(ap.bankBoxIntro || '')}
    <ul>
      <li>Account Name: ${esc(ap.bankAccountName)}</li>
      <li>Account Number: ${esc(ap.bankAccountNumber)}</li>
      <li>IFSC Code: ${esc(ap.bankIfscCode)}</li>
      <li>Bank Name: ${esc(ap.bankName)}</li>
      <li>Branch: ${esc(ap.bankBranch)}</li>
    </ul>
  </div>
  <div class="acc-details" style="border: none; background: none; padding: 10px 20px;">
    <h5 style="font-size: 20px;">${esc(ap.admissionContactHeading || 'Admission contact details:')}</h5>
    <div class="fee-lbl">Enquiry no: <span style="font-family: 'lorabold'!important;">${esc(ap.admissionEnquiryPhone || '044 27264066')}</span></div>
  </div>
</div>`
      : ''
    return wrapTwoColumn({
      leftHtml,
      leftClass: 'depart-l admission',
      sidebarTitle: 'Admission',
      sidebarLinks,
      activePath: pathKey,
      siteSettings,
    })
  }

  if (pathKey === 'admission/admission-procedure') {
    if (!isSectionShown(sectionVisibility, 'adm-proc-sec')) {
      return wrapTwoColumn({
        leftHtml: '',
        leftClass: 'depart-l admission',
        sidebarTitle: 'Admission',
        sidebarLinks,
        activePath: pathKey,
        siteSettings,
      })
    }
    const certs = (ap.requiredCertificates || []).map((c) => `<li>${esc(c.text)}</li>`).join('\n')
    const routes = (ap.busRoutes || []).map((r) => `<li>${esc(r.route)}</li>`).join('\n')
    const leftHtml = `<h1>${esc(ap.procedureHeading || 'Admission Procedure')}</h1>
<div class="ad-proc">
  <ul>
    <li>
      <h5>Prescribed Application Form</h5>
      <ul class="no-bullets" style="margin-bottom:10px;">
        <li><span>Cost of the Application Form</span> ${esc(ap.applicationCostText)}</li>
        <li><span>Downloading of Application Forms</span> ${esc(ap.downloadingNoteText)}</li>
      </ul>
    </li>
    <li>
      <h5 style="margin-bottom:0;">Original Certificate to be Produced during Admission</h5>
      <ul class="bullets">${certs}</ul>
      <p>${esc(ap.verificationNote)}</p>
    </li>
    <li><ul><h5>Fees</h5><p>${esc(ap.feesPolicyText)}</p></ul></li>
    <li><ul><h5>${esc(ap.freeEducationHeading)}</h5><p>${esc(ap.freeEducationText)}</p></ul></li>
    <li><ul><h5>${esc(ap.scholarshipsHeading)}</h5><p>${esc(ap.scholarshipsText)}</p></ul></li>
    <li><ul><h5>${esc(ap.hostelHeading)}</h5><p>${esc(ap.hostelText)}</p></ul></li>
    <li><ul><h5>${esc(ap.canteenHeading)}</h5><p>${esc(ap.canteenText)}</p></ul></li>
    <li>
      <h5>Bus Facilities</h5>
      <p style="margin-bottom:0;">${esc(ap.busPolicyIntro)}</p>
      <ul class="bullets">${routes}</ul>
    </li>
    <li><ul><h5>Discipline</h5><p>${esc(ap.disciplineText)}</p></ul></li>
    <li><ul><h5>Last Date</h5><p>${esc(ap.lastDateText)}</p></ul></li>
    <li>
      <ul>
        <h5>Contact</h5>
        <ul class="contact-split">
          <li><span>Office:</span> ${esc(ap.contactOfficePhone)}</li>
          <li><span>Mail:</span> <a href="mailto:${esc(ap.contactOfficeEmail)}">${esc(ap.contactOfficeEmail)}</a></li>
        </ul>
      </ul>
    </li>
  </ul>
</div>`
    return wrapTwoColumn({
      leftHtml,
      leftClass: 'depart-l admission',
      sidebarTitle: 'Admission',
      sidebarLinks,
      activePath: pathKey,
      siteSettings,
    })
  }

  if (pathKey === 'admission/fee-structure') {
    if (!isSectionShown(sectionVisibility, 'adm-fee-sec')) {
      return wrapTwoColumn({
        leftHtml: '',
        leftClass: 'depart-l admission',
        sidebarTitle: 'Admission',
        sidebarLinks,
        activePath: pathKey,
        siteSettings,
      })
    }
    const extraAttachments =
      ap.feeStructureAttachments && ap.feeStructureAttachments.length > 0
        ? `<div class="downloads"><ul class="application-list">${ap.feeStructureAttachments
            .map(
              (a) =>
                `<li><a download="" href="${esc(resolveDocumentUrl(a.pdfFile, a.fileUrl))}"><p>${esc(a.label)}</p> <span></span></a></li>`,
            )
            .join('\n')}</ul></div>`
        : ''
    const notesHtml = ap.feeStructureNotes ? `<p>${esc(ap.feeStructureNotes)}</p>` : ''
    const feeImgSrc = resolveMediaUrl(ap.feeStructureImage)
    const leftHtml = `<h1>${esc(ap.feeStructureHeading || 'Fee Structure')}</h1>
${feeImgSrc ? `<a href="${esc(ap.feeStructureLinkUrl || feeImgSrc)}"><img src="${esc(feeImgSrc)}" alt="${esc(ap.feeStructureHeading || 'Fee Structure')}" width="525" height="371" class="alignnone size-large"></a>` : ''}
${notesHtml}
${extraAttachments}`
    return wrapTwoColumn({
      leftHtml,
      leftClass: 'depart-l admission',
      sidebarTitle: 'Admission',
      sidebarLinks,
      activePath: pathKey,
      siteSettings,
    })
  }

  if (pathKey === 'admission/examination-account' || pathKey === 'admission/semester-account') {
    const isExam = pathKey === 'admission/examination-account'
    if (!isSectionShown(sectionVisibility, isExam ? 'adm-exam' : 'adm-sem')) {
      return wrapTwoColumn({
        leftHtml: '',
        leftClass: 'depart-l admission',
        sidebarTitle: 'Admission',
        sidebarLinks,
        activePath: pathKey,
        siteSettings,
      })
    }
    const heading = isExam ? ap.examHeading || 'Examination Account' : ap.semHeading || 'Semester Account'
    const college = isExam ? ap.examCollegeTitle : ap.semCollegeTitle
    const addr = (isExam ? ap.examAddress : ap.semAddress) || ''
    const intro = (isExam ? ap.examIntro : ap.semIntro) || ''
    const accName = (isExam ? ap.examAccountName : ap.semAccountName) || ''
    const accNo = (isExam ? ap.examAccountNo : ap.semAccountNo) || ''
    const ifsc = (isExam ? ap.examIfsc : ap.semIfsc) || ''
    const bank = (isExam ? ap.examBankName : ap.semBankName) || ''
    const branch = (isExam ? ap.examBranch : ap.semBranch) || ''
    const payLabel = (isExam ? ap.examPayLabel : ap.semPayLabel) || 'Click here to pay'
    const payUrl = (isExam ? ap.examPayUrl : ap.semPayUrl) || ''
    const accNoLabel = isExam ? 'Account No' : 'Examination Savings Account No'

    const leftHtml = `<h1>${esc(heading)}</h1>
<h2>${esc(college)}</h2>
${esc(addr).replace(/\n/g, '<br>')}
<div class="acc-details">
  <h5>Account Details:</h5>
  ${esc(intro)}
  <ul>
    <li>Account Name: ${esc(accName)}</li>
    ${accNo ? `<li>${accNoLabel}: ${esc(accNo)}</li>` : ''}
    <li>IFSC Code: ${esc(ifsc)}</li>
    <li>Bank Name: ${esc(bank)}</li>
    <li>Branch: ${esc(branch)}</li>
  </ul>
  <div class="fee-link"><a href="${esc(payUrl || '#')}" ${payUrl ? 'target="_blank" rel="noopener"' : ''}>${esc(payLabel)}</a></div>
</div>`
    return wrapTwoColumn({
      leftHtml,
      leftClass: 'depart-l admission',
      sidebarTitle: 'Admission',
      sidebarLinks,
      activePath: pathKey,
      siteSettings,
    })
  }

  if (pathKey === 'admission/download-applications') {
    const leftHtml = isSectionShown(sectionVisibility, 'adm-dl-sec')
      ? (() => {
          const lis = (ap.applicationFiles || [])
            .map(
              (f) =>
                `<li><a download="" href="${esc(resolveDocumentUrl(f.pdfFile, f.pdfUrl))}"><p>${esc(f.label)}</p> <span></span></a></li>`,
            )
            .join('\n')
          return `<h1>${esc(ap.downloadsPageHeading || 'Download Applications')}</h1>
<div class="accordion-faculty no-margin">
  <div class="accordion_in">
    <div class="acc_head">${esc(ap.downloadsAccordionHeading || 'Download Applications')}</div>
    <div class="acc_content">
      <div class="downloads"><ul class="application-list">${lis}</ul></div>
      <div class="clear"></div>
    </div>
  </div>
</div>`
        })()
      : ''
    return wrapTwoColumn({
      leftHtml,
      leftClass: 'depart-l',
      sidebarTitle: 'Admission',
      sidebarLinks,
      activePath: pathKey,
      siteSettings,
    })
  }

  if (pathKey === 'admission/minutes-of-the-admission-committee-meetings') {
    const leftHtml = isSectionShown(sectionVisibility, 'adm-min-sec')
      ? `<h1>${esc(ap.minutesHeading || 'Minutes of the Admission Committee Meetings')}</h1>\n${(ap.minutesFiles || [])
          .map(
            (f) => `<ul><a href="${esc(resolveDocumentUrl(f.pdfFile, f.pdfUrl))}" download>${esc(f.label)}</a></ul>`,
          )
          .join('\n')}`
      : ''
    return wrapTwoColumn({
      leftHtml,
      leftClass: 'depart-l admission',
      sidebarTitle: 'Admission',
      sidebarLinks,
      activePath: pathKey,
      siteSettings,
    })
  }

  if (pathKey === 'online-fees-payment') {
    const leftHtml = isSectionShown(sectionVisibility, 'adm-gw-sec')
      ? `<h1>${esc(ap.gatewayHeading || 'Fees Payment Gateway')}</h1>
<h2>${esc(ap.gatewaySubtitle || 'Sri Sankara Arts & Science College Fees Payment Gateway')}</h2>
${esc(ap.gatewayAddress || 'Sri Sankara Arts & Science College (Autonomous)\nEnathur, Kancheepuram – 631561').replace(/\n/g, '<br>')}
<div class="form online-form">
  <div class="required"><span>*</span> Fields are mandatory</div>
  <div class="wpcf7">
    <form action="/online-fees-payment" method="post" class="wpcf7-form init" aria-label="Fee payment form" novalidate="novalidate">
      <ul>
        <li><p>${esc(ap.gatewayFormTitle || 'Fees Payment Gateway for UG/PG programmes')}</p></li>
        <li><p><label>Registration Number <sup>*</sup></label></p><div class="input-box"><p><input size="40" maxlength="400" class="wpcf7-form-control wpcf7-text" type="text" name="Registration_No" required /></p></div></li>
        <li><p><label>Name of the Student <sup>*</sup></label></p><div class="input-box"><p><input size="40" maxlength="400" class="wpcf7-form-control wpcf7-text" type="text" name="Student_Name" required /></p></div></li>
        <li><p><label>Semester Fees <sup>*</sup></label></p><div class="input-box"><p><input size="40" maxlength="400" class="wpcf7-form-control wpcf7-text" type="text" name="Semester_Fees" /></p></div></li>
        <li><p><label>Bus Fees <sup>*</sup></label></p><div class="input-box"><p><input size="40" maxlength="400" class="wpcf7-form-control wpcf7-text" type="text" name="Bus_Fees" /></p></div></li>
        <li><p><label>Others <sup>*</sup></label></p><div class="input-box"><p><input size="40" maxlength="400" class="wpcf7-form-control wpcf7-text" type="text" name="Others" /></p></div></li>
        <li><p><label>Remarks if any / Transaction Reference ID if Payment Done </label></p><div class="input-box"><p><textarea cols="40" rows="10" maxlength="2000" class="wpcf7-form-control wpcf7-textarea" name="payment_details"></textarea></p></div></li>
        <li class="p-l-lbl"><p><input class="wpcf7-form-control wpcf7-submit has-spinner" type="submit" value="Submit" /></p></li>
      </ul>
      <div class="wpcf7-response-output" aria-hidden="true"></div>
    </form>
  </div>
</div>`
      : ''

    const facSidebar = [
      { label: 'About Us', href: '/about-us' },
      { label: 'Departments', href: '/departments' },
      { label: 'News', href: '/media/news' },
      { label: 'Colloborative Programme', href: '/academics/colloborative-programme' },
      { label: 'Gallery', href: '/gallery' },
      { label: 'Contact Us', href: '/contact-us' },
    ]
    return wrapTwoColumn({
      leftHtml,
      leftClass: 'depart-l admission',
      sidebarTitle: 'Faculties',
      sidebarLinks: facSidebar,
      activePath: pathKey,
      siteSettings,
    })
  }

  return null
}

export function renderAcademicsPageHtml(
  pathKey: string,
  ac: AcademicsPortal,
  page: Page | null,
  siteSettings: Partial<SiteSetting> | null,
  sectionVisibility?: Record<string, boolean>,
): string | null {
  const sidebarLinks =
    page?.sidebarLinks && page.sidebarLinks.length > 0
      ? page.sidebarLinks
      : [
          { label: 'Publications', href: '/academics/publications' },
          { label: 'Regulations', href: '/academics/regulations' },
          { label: 'Colloborative Programme', href: '/academics/colloborative-programme' },
          { label: 'Academic Calendar', href: '/academics/academic-calendar' },
        ]

  if (pathKey === 'academics/academic-calendar') {
    const leftHtml = isSectionShown(sectionVisibility, 'ac-cal-sec')
      ? (() => {
          const lis = (ac.calendarFiles || [])
            .map(
              (f) =>
                `<li><a download="" href="${esc(resolveDocumentUrl(f.pdfFile, f.pdfUrl))}"><p>${esc(f.label)}</p> <span></span></a></li>`,
            )
            .join('\n')
          return `<h1>${esc(ac.calendarHeading || 'Academic Calendar')}</h1>
<div class="accordion-faculty no-margin">
  <div class="accordion_in">
    <div class="acc_head">${esc(ac.calendarAccordionTitle || 'Academic Calendar')}</div>
    <div class="acc_content">
      <div class="downloads"><ul class="application-list">${lis}</ul></div>
      <div class="clear"></div>
    </div>
  </div>
</div>`
        })()
      : ''
    return wrapTwoColumn({
      leftHtml,
      leftClass: 'depart-l',
      sidebarTitle: 'Academics',
      sidebarLinks,
      activePath: pathKey,
      siteSettings,
    })
  }

  if (pathKey === 'academics/publications') {
    const leftHtml = isSectionShown(sectionVisibility, 'ac-pub-sec')
      ? (() => {
          const lis = (ac.publicationsList || [])
            .map((p) => {
              const doiLink = p.doiUrl
                ? ` <a href="${esc(p.doiUrl)}" target="_blank" rel="noopener noreferrer">${esc(p.doiUrl)}</a>`
                : ''
              return `<li>${esc(p.citation)}${doiLink}</li>`
            })
            .join('\n')
          return `<h1>${esc(ac.publicationsHeading || 'Publications')}</h1>
<div class="grey-box bullet-pts inner-pg-bullet">
  ${ac.publicationsBoxTitle ? `<h3>${esc(ac.publicationsBoxTitle)}</h3>` : ''}
  <ul>${lis}</ul>
</div>`
        })()
      : ''
    return wrapTwoColumn({
      leftHtml,
      leftClass: 'depart-l admssion',
      sidebarTitle: 'Academics',
      sidebarLinks,
      activePath: pathKey,
      siteSettings,
    })
  }

  if (pathKey === 'academics' || pathKey === 'academics/regulations') {
    const leftHtml = isSectionShown(sectionVisibility, 'ac-reg-sec')
      ? (() => {
          const richHtml = lexicalToHtmlString(ac.regulationsRichContent)
          const filesHtml =
            ac.regulationsFiles && ac.regulationsFiles.length > 0
              ? `<div class="downloads"><ul class="application-list">${ac.regulationsFiles
                  .map(
                    (f) =>
                      `<li><a download="" href="${esc(resolveDocumentUrl(f.pdfFile, f.pdfUrl))}"><p>${esc(f.label)}</p> <span></span></a></li>`,
                  )
                  .join('\n')}</ul></div>`
              : ''
          const contentPara = ac.regulationsContent ? `<div class="cms-rich-paragraph">${renderFormattedTextHtml(ac.regulationsContent)}</div>` : ''
          return `<h1>${esc(ac.regulationsHeading || 'Regulations')}</h1>\n${richHtml || contentPara}\n${filesHtml}`
        })()
      : ''
    return wrapTwoColumn({
      leftHtml,
      leftClass: 'depart-l admission',
      sidebarTitle: 'Academics',
      sidebarLinks,
      activePath: 'academics/regulations',
      siteSettings,
    })
  }

  if (pathKey === 'academics/colloborative-programme') {
    const leftHtml = isSectionShown(sectionVisibility, 'ac-col-sec')
      ? (() => {
          const richHtml = lexicalToHtmlString(ac.collaborativeRichContent)
          const filesHtml =
            ac.collaborativeFiles && ac.collaborativeFiles.length > 0
              ? `<div class="downloads"><ul class="application-list">${ac.collaborativeFiles
                  .map(
                    (f) =>
                      `<li><a download="" href="${esc(resolveDocumentUrl(f.pdfFile, f.pdfUrl))}"><p>${esc(f.label)}</p> <span></span></a></li>`,
                  )
                  .join('\n')}</ul></div>`
              : ''
          const contentPara = ac.collaborativeContent ? `<div class="cms-rich-paragraph">${renderFormattedTextHtml(ac.collaborativeContent)}</div>` : ''
          return `<h1>${esc(ac.collaborativeHeading || 'Colloborative Programme')}</h1>\n${richHtml || contentPara}\n${filesHtml}`
        })()
      : ''
    return wrapTwoColumn({
      leftHtml,
      leftClass: 'depart-l admission',
      sidebarTitle: 'Academics',
      sidebarLinks,
      activePath: pathKey,
      siteSettings,
    })
  }

  return null
}

export function renderMediaListingHtml(
  pathKey: string,
  items: News[],
  page: Page | null,
  siteSettings: Partial<SiteSetting> | null,
  sectionVisibility?: Record<string, boolean>,
): string {
  const isEvents = pathKey === 'media/events'
  const isConf = pathKey === 'media/conference-seminars'
  const heading = isEvents ? 'Events' : isConf ? 'Conference Seminars' : 'News'
  const sectionId = isEvents ? 'med-ev-list' : isConf ? 'med-conf-list' : 'med-news-list'
  const routePrefix = isEvents
    ? '/sankara-events/'
    : isConf
      ? '/conference-seminar/'
      : '/sankara-news/'

  const configuredSidebarLinks =
    page?.sidebarLinks && page.sidebarLinks.length > 0
      ? page.sidebarLinks
      : [
          { label: 'News', href: '/media/news' },
          { label: 'Events', href: '/media/events' },
          { label: 'Conference Seminars', href: '/media/conference-seminars' },
          { label: 'Archives', href: '/media/archives' },
          { label: 'Radio Enabled Learning', href: '/media/radio-enabled-learning' },
        ]
  const sidebarLinks = configuredSidebarLinks.some((link) => link.href === '/media/announcements')
    ? configuredSidebarLinks
    : [...configuredSidebarLinks, { label: 'Announcements', href: '/media/announcements' }]

  if (!isSectionShown(sectionVisibility, sectionId)) {
    return wrapTwoColumn({
      leftHtml: '',
      leftClass: 'depart-l',
      sidebarTitle: 'Media',
      sidebarLinks,
      activePath: pathKey,
      siteSettings,
    })
  }

  const lis = items
    .map((item) => {
      const dateBox =
        item.day || item.month
          ? `<div class="news-date"><h2>${esc(item.day || '')}<span>${esc(item.month || '')}</span></h2></div>`
          : ''
      return `<li class="tableItem">
  ${dateBox}
  <div class="news-txt">
    <h3>${esc(item.title)}</h3>
    <p>${esc(item.summary || item.title)}</p>
    <a href="${routePrefix}${encodeURIComponent(item.slug)}" class="read-more">Read More</a>
  </div>
</li>`
    })
    .join('\n')

  const leftHtml = `<h1>${esc(heading)}</h1>
<ul class="news-list paginationTable">${lis}</ul>
<div id="pagination-container">
  <p class="paginacaoCursor" id="beforePagination"><img src="/api/media/file/pagination-prev.png"></p>
  <p class="paginacaoCursor" id="afterPagination"><img src="/api/media/file/pagination-next.png"></p>
</div>`

  return wrapTwoColumn({
    leftHtml,
    leftClass: 'depart-l',
    sidebarTitle: 'Media',
    sidebarLinks,
    activePath: pathKey,
    siteSettings,
  })
}

export function renderAnnouncementListingHtml(
  items: Circular[],
  page: Page | null,
  siteSettings: Partial<SiteSetting> | null,
  sectionVisibility?: Record<string, boolean>,
): string {
  const sidebarLinks = page?.sidebarLinks?.length
    ? page.sidebarLinks
    : [
        { label: 'News', href: '/media/news' },
        { label: 'Events', href: '/media/events' },
        { label: 'Conference Seminars', href: '/media/conference-seminars' },
        { label: 'Announcements', href: '/media/announcements' },
        { label: 'Archives', href: '/media/archives' },
        { label: 'Radio Enabled Learning', href: '/media/radio-enabled-learning' },
      ]

  if (!isSectionShown(sectionVisibility, 'med-cir-list')) {
    return wrapTwoColumn({
      leftHtml: '',
      leftClass: 'depart-l',
      sidebarTitle: 'Media',
      sidebarLinks,
      activePath: 'media/announcements',
      siteSettings,
    })
  }

  const lis = items
    .map((item) => `<li class="tableItem">
  <div class="news-txt">
    <h3>${esc(item.title)}</h3>
    ${item.dateLabel ? `<p class="announcement-date">${esc(item.dateLabel)}</p>` : ''}
    <p>${esc(item.excerpt || item.title)}</p>
    <a href="/circular/${encodeURIComponent(item.slug)}" class="read-more">Read More</a>
  </div>
</li>`)
    .join('\n')

  const leftHtml = `<h1>Announcements</h1>
<ul class="news-list paginationTable">${lis || '<li class="tableItem"><div class="news-txt"><p>No announcements are available.</p></div></li>'}</ul>
<div id="pagination-container">
  <p class="paginacaoCursor" id="beforePagination"><img src="/api/media/file/pagination-prev.png"></p>
  <p class="paginacaoCursor" id="afterPagination"><img src="/api/media/file/pagination-next.png"></p>
</div>`

  return wrapTwoColumn({
    leftHtml,
    leftClass: 'depart-l',
    sidebarTitle: 'Media',
    sidebarLinks,
    activePath: 'media/announcements',
    siteSettings,
  })
}

export function renderGalleryHtml(
  albums: GalleryAlbum[],
  page: Page | null,
  siteSettings: Partial<SiteSetting> | null,
  sectionVisibility?: Record<string, boolean>,
): string {
  const sidebarLinks =
    page?.sidebarLinks && page.sidebarLinks.length > 0
      ? page.sidebarLinks
      : [
          { label: 'About Us', href: '/about-us' },
          { label: 'Departments', href: '/departments' },
          { label: 'News', href: '/media/news' },
          { label: 'Colloborative Programme', href: '/academics/colloborative-programme' },
          { label: 'Gallery', href: '/gallery' },
          { label: 'Contact Us', href: '/contact-us' },
        ]

  if (!isSectionShown(sectionVisibility, 'gal-album-sec')) {
    return wrapTwoColumn({
      leftHtml: '',
      leftClass: 'depart-l admission',
      sidebarTitle: page?.sidebarTitle || 'Faculties',
      sidebarLinks,
      activePath: 'gallery',
      siteSettings,
    })
  }

  const allPhotos = albums.flatMap((a) => a.photos || [])
  const lis = allPhotos
    .map((p) => {
      const imgSrc = resolveMediaUrl(p.image)
      if (!imgSrc) return ''
      return `<li>
  <a href="${esc(imgSrc)}" class="fancybox" data-fancybox-group="gallery" title="${esc(p.caption || '')}">
    <div class="gal-img" style="background: url(${esc(imgSrc)}) no-repeat center center;">
      <img src="${esc(imgSrc)}" alt="${esc(p.altText || p.caption || 'Gallery photo')}">
      <div class="hov-ico"><img src="/api/media/file/gallery-search.png"></div>
    </div>
    <div class="gal-desc">${esc(p.caption || '')}</div>
  </a>
</li>`
    })
    .join('\n')

  const leftHtml = `<h1>Gallery</h1>
<div class="gallery-list"><ul>${lis}</ul></div>`

  return wrapTwoColumn({
    leftHtml,
    leftClass: 'depart-l admission',
    sidebarTitle: page?.sidebarTitle || 'Faculties',
    sidebarLinks,
    activePath: 'gallery',
    siteSettings,
  })
}

export function renderContactUsHtml(
  siteSettings: Partial<SiteSetting> | null,
  sectionVisibility?: Record<string, boolean>,
): string {
  const showInfo = isSectionShown(sectionVisibility, 'contact-info-sec')
  const showForm = isSectionShown(sectionVisibility, 'contact-labels-sec')
  const addr1 = siteSettings?.addressTitle || 'Sri Sankara Arts & Science College'
  const addr2 = siteSettings?.addressLine2 || '(Autonomous)'
  const addr3 = siteSettings?.addressLine3 || 'Enathur, Kancheepuram - 631561'
  const phone = siteSettings?.phone || '044 - 27264066'
  const fax = siteSettings?.fax || '044 - 27264066'
  const webDisp = siteSettings?.websiteDisplay || 'sankaracollege.edu.in'
  const webUrl = siteSettings?.websiteUrl || '/'
  const genEmail = siteSettings?.generalEmail || 'admin@sankaracollege.edu.in'
  const priEmail = siteSettings?.principalEmail || 'Principal@sankaracollege.edu.in'
  const antiEmail = siteSettings?.antiraggingEmail || 'antiragging@sankaracollege.edu.in'
  const mapUrl =
    siteSettings?.googleMapEmbedUrl ||
    'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3889.7564738062533!2d79.72963501533143!3d12.858999490929762!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a52c20c8ad79c01%3A0x83186bcefc0a18c4!2sSri%20Sankara%20Arts%20%26%20Science%20College!5e0!3m2!1sen!2sin!4v1588333767179!5m2!1sen!2sin'

  const extraContacts = (siteSettings?.extraContacts || []).filter(
    (item) => item?.showOnContactPage !== false && Boolean(item?.label && item?.value),
  )
  const extraInfoHtml = extraContacts
    .filter((item) => item.kind !== 'email')
    .map((item) => `<p><span>${esc(item.label)} :</span> ${esc(item.value)}</p>`)
    .join('\n        ')
  const extraEmailHtml = extraContacts
    .filter((item) => item.kind === 'email')
    .map(
      (item) =>
        `<p><span>${esc(item.label)} :</span> <a href="mailto:${esc(item.value)}">${esc(item.value)}</a></p>`,
    )
    .join('\n        ')

  const parts: string[] = []
  if (showInfo) {
    parts.push(`<div class="contact">
  <div class="row">
    <ul>
      <li class="addr">
        <span class="add-ico"></span>
        <h2>${esc(siteSettings?.addressCardHeading || 'Our Address')}</h2>
        <p><span>${esc(addr1)}</span><br>${esc(addr2)}<br>${esc(addr3)}</p>
      </li>
      <li class="addr">
        <span class="ph-ico"></span>
        <h2>${esc(siteSettings?.contactCardHeading || 'Contact Info')}</h2>
        <p><span>Phone :</span> ${esc(phone)}</p>
        <p><span>Fax :</span> ${esc(fax)}</p>
        <p><span>Website :</span> <a href="${esc(webUrl)}" target="_blank">${esc(webDisp)}</a></p>
        ${extraInfoHtml}
      </li>
      <li class="addr">
        <span class="mail-ico"></span>
        <h2>${esc(siteSettings?.mailCardHeading || 'Mail Info')}</h2>
        <p><span>General :</span> <a href="mailto:${esc(genEmail)}">${esc(genEmail)}</a></p>
        <p><span>Principal :</span> <a href="mailto:${esc(priEmail)}">${esc(priEmail)}</a></p>
        <p><span>Antiragging :</span> <a href="mailto:${esc(antiEmail)}">${esc(antiEmail)}</a></p>
        ${extraEmailHtml}
      </li>
    </ul>
  </div>
</div>`)
  }
  if (showForm) {
    parts.push(`<div class="form">
  <div class="row">
    <h1>${esc(siteSettings?.enquiryFormHeading || 'Enquiry Form')}</h1>
    <div class="wpcf7">
      <form action="/contact-us" method="post" class="wpcf7-form init" aria-label="Contact form" novalidate="novalidate">
        <ul>
          <li><p><label>Name <sup>*</sup></label></p><div class="input-box"><p><input size="40" maxlength="400" class="wpcf7-form-control wpcf7-text" type="text" name="Name" required /></p></div></li>
          <li><p><label>Email <sup>*</sup></label></p><div class="input-box"><p><input size="40" maxlength="400" class="wpcf7-form-control wpcf7-email" type="email" name="EmailID" required /></p></div></li>
          <li><p><label>Phone <sup>*</sup></label></p><div class="input-box"><p><input size="40" maxlength="400" class="wpcf7-form-control wpcf7-tel" type="tel" name="Phoneno" /></p></div></li>
          <li><p><label>Address </label></p><div class="input-box"><p><input size="40" maxlength="400" class="wpcf7-form-control wpcf7-text" type="text" name="Address" /></p></div></li>
          <li class="w100"><p><label>Comments</label></p><div class="input-box"><p><textarea cols="5" rows="2" maxlength="2000" class="wpcf7-form-control wpcf7-textarea" name="Comments"></textarea></p></div></li>
          <li class="w100 m-l-150"><p><input class="wpcf7-form-control wpcf7-submit has-spinner" type="submit" value="${esc(siteSettings?.submitButtonLabel || 'Submit')}" /></p></li>
        </ul>
        <div class="wpcf7-response-output" aria-hidden="true"></div>
      </form>
    </div>
  </div>
</div>`)
  }
  if (showInfo) {
    parts.push(`<div class="c-map">
  <iframe src="${esc(mapUrl)}" width="100%" height="" frameborder="0" style="border:0;" allowfullscreen="" aria-hidden="false" tabindex="0"></iframe>
</div>`)
  }
  return parts.join('\n')
}

export function renderStructuredGenericPageHtml(
  page: Page,
  siteSettings: Partial<SiteSetting> | null,
): string {
  const parts: string[] = []

  if (page.showPageHeading !== false) {
    parts.push(`<h1>${esc(page.pageHeading || page.title)}</h1>`)
  }

  if (page.showRichContent !== false) {
    const richHtml = lexicalToHtmlString(page.richContent)
    if (richHtml) parts.push(richHtml)
  }

  if (page.showIntroParagraphs !== false) {
    for (const p of page.introParagraphs || []) {
      if (p.text) parts.push(`<div class="cms-rich-paragraph">${renderFormattedTextHtml(p.text)}</div>`)
    }
  }

  if (page.showBulletGroups !== false) {
    for (const grp of page.bulletGroups || []) {
      const lis = (grp.groupItems || [])
        .map((item) => {
          const href = resolveDocumentUrl(item.linkFile, item.linkUrl, '')
          return href
            ? `<li><a href="${esc(href)}">${renderFormattedTextHtml(item.text)}</a></li>`
            : `<li>${renderFormattedTextHtml(item.text)}</li>`
        })
        .join('\n')
      const heading = grp.groupHeading ? `<h5>${esc(grp.groupHeading)}</h5>\n` : ''
      if (grp.boxStyle === 'plain') {
        parts.push(`${heading}<ul>${lis}</ul>`)
      } else {
        parts.push(`${heading}<div class="grey-box bullet-pts inner-pg-bullet"><ul>${lis}</ul></div>`)
      }
    }
  }

  if (
    page.showDownloadAccordions !== false &&
    page.downloadAccordions &&
    page.downloadAccordions.length > 0
  ) {
    const accs = page.downloadAccordions
      .map((acc) => {
        const lis = (acc.downloadFiles || [])
          .map((f) => {
            const pdfHref = resolveDocumentUrl(f.pdfFile, f.pdfUrl)
            return `<li><a download="" href="${esc(pdfHref)}"><p>${esc(f.label)}</p> <span></span></a></li>`
          })
          .join('\n')
        return `<div class="accordion_in">
  <div class="acc_head">${esc(acc.accordionTitle)}</div>
  <div class="acc_content">
    ${acc.groupHeading ? `<h3>${esc(acc.groupHeading)}</h3>` : ''}
    <div class="downloads"><ul class="application-list">${lis}</ul></div>
    <div class="clear"></div>
  </div>
</div>`
      })
      .join('\n')
    parts.push(`<div class="accordion-faculty no-margin">${accs}</div>`)
  }

  return wrapTwoColumn({
    leftHtml: parts.join('\n'),
    leftClass: 'depart-l admission',
    sidebarTitle: page.sidebarTitle || page.section || 'Details',
    sidebarLinks: page.sidebarLinks || [],
    activePath: page.path,
    siteSettings,
  })
}

export function renderAboutSpecialFeaturesHtml(
  aboutUs: AboutUs,
  page: Page | null,
  siteSettings: Partial<SiteSetting> | null,
  sectionVisibility?: Record<string, boolean>,
): string {
  const showSpecial = isSectionShown(sectionVisibility, 'special-features-sec')
  const blocks = showSpecial
    ? (aboutUs.specialFeaturesSections || [])
        .map((sec) => {
          const lis = (sec.featureItems || []).map((it) => `<li>${esc(it.text)}</li>`).join('\n')
          return `<h5>${esc(sec.sectionHeading)}</h5>\n<div class="grey-box bullet-pts inner-pg-bullet"><ul>${lis}</ul></div>`
        })
        .join('\n')
    : ''

  const sidebarLinks =
    page?.sidebarLinks && page.sidebarLinks.length > 0
      ? page.sidebarLinks
      : [
          { label: 'History', href: '/about-us/history' },
          { label: 'Vision and Mission', href: '/about-us/vision-and-mission' },
          { label: 'Management Commitee', href: '/about-us/management-commitee' },
          { label: 'Academic Council', href: '/about-us/academic-council' },
          { label: 'Governing Body', href: '/about-us/statutory-bodies-under-autonomous-scheme' },
          { label: 'Approvals and Recognitions', href: '/about-us/approvals-and-recognitions' },
          { label: 'The Campus', href: '/about-us/the-campus' },
          { label: 'Special Features', href: '/about-us/special-features' },
        ]

  return wrapTwoColumn({
    leftHtml: showSpecial
      ? `<h1>${esc(aboutUs.specialFeaturesHeading || 'Special Features')}</h1>\n<div class="inner-pg-h5-align">${blocks}</div>`
      : '',
    leftClass: 'depart-l admission',
    sidebarTitle: page?.sidebarTitle || 'About Us',
    sidebarLinks,
    activePath: 'about-us/special-features',
    siteSettings,
  })
}

export function renderAboutGovernanceHtml(
  govSlug: string,
  aboutUs: AboutUs,
  page: Page | null,
  siteSettings: Partial<SiteSetting> | null,
  sectionVisibility?: Record<string, boolean>,
): string | null {
  const bodyObj = (aboutUs.governanceBodies || []).find((b) => b.slug === govSlug)
  if (!bodyObj) return null

  const leftHtml = isSectionShown(sectionVisibility, `gov-body-${govSlug}`)
    ? renderRichAndLegacySection({
        title: bodyObj.title,
        richContent: bodyObj.richContent,
        overrideLegacyHtml: bodyObj.overrideLegacyHtml,
        bodyHtml: bodyObj.bodyHtml,
        files: bodyObj.governanceFiles || [],
      })
    : ''

  const sidebarLinks =
    page?.sidebarLinks && page.sidebarLinks.length > 0
      ? page.sidebarLinks
      : [
          { label: 'History', href: '/about-us/history' },
          { label: 'Vision and Mission', href: '/about-us/vision-and-mission' },
          { label: 'Management Commitee', href: '/about-us/management-commitee' },
          { label: 'Academic Council', href: '/about-us/academic-council' },
          { label: 'Governing Body', href: '/about-us/statutory-bodies-under-autonomous-scheme' },
          { label: 'Approvals and Recognitions', href: '/about-us/approvals-and-recognitions' },
          { label: 'The Campus', href: '/about-us/the-campus' },
          { label: 'Special Features', href: '/about-us/special-features' },
        ]

  return wrapTwoColumn({
    leftHtml,
    leftClass: 'depart-l admission',
    sidebarTitle: page?.sidebarTitle || 'About Us',
    sidebarLinks,
    activePath: `about-us/${govSlug}`,
    siteSettings,
  })
}

export function renderDepartmentSubSectionHtml(
  dept: Department,
  subSlug: string,
  page: Page | null,
  activePath: string,
  siteSettings: Partial<SiteSetting> | null,
  sectionVisibility?: Record<string, boolean>,
): string | null {
  const subIdx = (dept.deptSubSections || []).findIndex((s) => s.subSlug === subSlug)
  if (subIdx === -1) return null
  const subSec = (dept.deptSubSections || [])[subIdx]

  const sidebarLinks =
    dept.subPages && dept.subPages.length > 0 ? dept.subPages : page?.sidebarLinks || []
  const showSidebarMenu = isSectionShown(sectionVisibility, `d-${dept.id}-sidebar`)

  const leftHtml = isSectionShown(sectionVisibility, `d-${dept.id}-sub-${subIdx}`)
    ? renderRichAndLegacySection({
        title: subSec.title,
        richContent: subSec.richContent,
        overrideLegacyHtml: subSec.overrideLegacyHtml,
        bodyHtml: subSec.bodyHtml,
        files: subSec.subSectionLinks || [],
      })
    : ''

  return wrapTwoColumn({
    leftHtml,
    leftClass: 'depart-l admission',
    sidebarTitle: page?.sidebarTitle || dept.name,
    sidebarLinks,
    activePath,
    siteSettings,
    showSidebarMenu,
  })
}

export function renderActivityPageHtml(
  rawPath: string,
  ap: ActivitiesPortal,
  page: Page | null,
  siteSettings: Partial<SiteSetting> | null,
  sectionVisibility?: Record<string, boolean>,
  subPageVisibility?: Record<string, boolean>,
): string | null {
  const sidebarLinks =
    page?.sidebarLinks && page.sidebarLinks.length > 0
      ? page.sidebarLinks
      : [
          { label: 'NSS', href: '/activities/nss' },
          { label: 'Co-Curricular', href: '/activities/co-curricular' },
          { label: 'Extra-Curricular', href: '/activities/extra-curricular' },
          { label: 'Alumni', href: '/activities/alumni' },
          { label: 'Placement Cell', href: '/activities/placement-cell' },
          { label: 'Anti Ragging Committee', href: '/activities/anti-ragging-committee' },
          { label: 'Srushti Enactus', href: '/activities/srushti-enactus' },
          { label: 'Sankara Society', href: '/activities/sankara-society' },
        ]

  if (rawPath === 'activities') {
    const showOv = isSectionShown(sectionVisibility, 'act-ov-sec')
    const items = (ap.activitySections || [])
      .filter(
        (s) =>
          subPageVisibility?.[`act-${s.slug}`] !== false &&
          isSectionShown(sectionVisibility, `act-sec-${s.slug}`),
      )
      .map((s) => `<li><a href="/${esc(s.slug)}">${esc(s.title)}</a></li>`)
      .join('\n')
    const leftHtml = showOv
      ? `<h1>${esc(ap.overviewHeading || 'Activities')}</h1>
<div class="cms-rich-paragraph">${renderFormattedTextHtml(ap.overviewIntro || '')}</div>
<div class="grey-box bullet-pts inner-pg-bullet"><ul>${items}</ul></div>`
      : ''
    return wrapTwoColumn({
      leftHtml,
      leftClass: 'depart-l admission',
      sidebarTitle: 'Activities',
      sidebarLinks,
      activePath: rawPath,
      siteSettings,
    })
  }

  const sec = (ap.activitySections || []).find((s) => s.slug === rawPath)
  if (!sec) return null

  const bulletsHtml =
    sec.activityBullets && sec.activityBullets.length > 0
      ? `<div class="grey-box bullet-pts inner-pg-bullet"><ul>${sec.activityBullets
          .map((b) => `<li>${renderFormattedTextHtml(b.text)}</li>`)
          .join('\n')}</ul></div>`
      : ''

  const leftHtml = isSectionShown(sectionVisibility, `act-sec-${sec.slug}`)
    ? renderRichAndLegacySection({
        title: sec.title,
        richContent: sec.richContent,
        overrideLegacyHtml: sec.overrideLegacyHtml,
        bodyHtml: sec.bodyHtml,
        summaryText: sec.summary || '',
        bulletsHtml,
        files: sec.activityFiles || [],
        filesAsDownloads: true,
      })
    : ''

  return wrapTwoColumn({
    leftHtml,
    leftClass: 'depart-l admission',
    sidebarTitle: page?.sidebarTitle || 'Activities',
    sidebarLinks,
    activePath: rawPath,
    siteSettings,
  })
}

export function renderMediaPortalHtml(
  rawPath: string,
  mp: MediaPortal,
  page: Page | null,
  siteSettings: Partial<SiteSetting> | null,
  sectionVisibility?: Record<string, boolean>,
  subPageVisibility?: Record<string, boolean>,
): string | null {
  const mediaLinks =
    page?.sidebarLinks && page.sidebarLinks.length > 0
      ? page.sidebarLinks
      : [
          { label: 'News', href: '/media/news' },
          { label: 'Events', href: '/media/events' },
          { label: 'Conference Seminars', href: '/media/conference-seminars' },
          { label: 'Archives', href: '/media/archives' },
          { label: 'Radio Enabled Learning', href: '/media/radio-enabled-learning' },
        ]

  if (
    rawPath === 'media/radio-enabled-learning' ||
    rawPath === 'media/radio-enabled-learning/radio-enabled-learning'
  ) {
    const chLinks = (mp.radioChapters || [])
      .filter(
        (c) =>
          subPageVisibility?.[`radio-${c.slug}`] !== false &&
          isSectionShown(sectionVisibility, `radio-sec-${c.slug}`),
      )
      .map((c) => ({
        label: c.title,
        pdfUrl: `/media/radio-enabled-learning/${c.slug}`,
      }))
    const leftHtml = isSectionShown(sectionVisibility, 'med-radio-ov-sec')
      ? renderRichAndLegacySection({
          title: mp.radioHeading || 'Radio Enabled Learning',
          richContent: mp.radioOverviewRichContent,
          bodyHtml: mp.radioOverviewHtml,
          files: chLinks,
        })
      : ''

    return wrapTwoColumn({
      leftHtml,
      leftClass: 'depart-l admission',
      sidebarTitle: page?.sidebarTitle || 'Media',
      sidebarLinks: mediaLinks,
      activePath: rawPath,
      siteSettings,
    })
  }

  if (rawPath.startsWith('media/radio-enabled-learning/')) {
    const chSlug = rawPath.split('/').pop() || ''
    const ch = (mp.radioChapters || []).find((c) => c.slug === chSlug)
    if (!ch) return null
    const leftHtml = isSectionShown(sectionVisibility, `radio-sec-${ch.slug}`)
      ? renderRichAndLegacySection({
          title: ch.title,
          richContent: ch.richContent,
          overrideLegacyHtml: ch.overrideLegacyHtml,
          bodyHtml: ch.bodyHtml,
          files: ch.radioFiles || [],
        })
      : ''

    return wrapTwoColumn({
      leftHtml,
      leftClass: 'depart-l admission',
      sidebarTitle: page?.sidebarTitle || 'Radio Enabled Learning',
      sidebarLinks: mediaLinks,
      activePath: rawPath,
      siteSettings,
    })
  }

  if (rawPath === 'media/archives') {
    const leftHtml = isSectionShown(sectionVisibility, 'med-arch-sec')
      ? renderRichAndLegacySection({
          title: mp.archivesHeading || 'Archives',
          richContent: mp.archivesRichContent,
          bodyHtml: mp.archivesHtml,
          files: mp.archiveFiles || [],
        })
      : ''

    return wrapTwoColumn({
      leftHtml,
      leftClass: 'depart-l admission',
      sidebarTitle: page?.sidebarTitle || 'Media',
      sidebarLinks: mediaLinks,
      activePath: rawPath,
      siteSettings,
    })
  }

  return null
}

export function renderNirfIqacPageHtml(
  rawPath: string,
  np: NirfIqacPortal,
  page: Page | null,
  siteSettings: Partial<SiteSetting> | null,
  sectionVisibility?: Record<string, boolean>,
): string | null {
  const defaultNirfSidebar = [
    { label: 'NIRF', href: '/nirf' },
    { label: 'AICTE MANDATORY DISCLOSURE', href: '/nirf/aicte' },
    { label: 'NIRF College', href: '/nirf/college' },
    { label: 'NIRF Overall', href: '/nirf/over-all' },
    { label: 'NISP', href: '/nirf/nisp' },
    { label: 'IQAC', href: '/nirf/iqac' },
    { label: 'MANDATORY DISCLOSURE', href: '/nirf/mandatory-disclosure' },
    { label: 'GRIEVANCE REDRESSAL MECHANISM', href: '/nirf/online-grievance-redressal-mechanism' },
  ]
  const sidebarLinks =
    page?.sidebarLinks && page.sidebarLinks.length > 0 ? page.sidebarLinks : defaultNirfSidebar

  const renderPdfList = (title: string, files: LinkLikeItem[]) =>
    `<h1>${esc(title)}</h1>\n<div class="grey-box bullet-pts inner-pg-bullet"><ul>${files
      .map(
        (f) =>
          `<li><a href="${esc(resolveDocumentUrl(f.pdfFile, f.pdfUrl, '#', f.label))}" download>${esc(f.label)}</a></li>`,
      )
      .join('\n')}</ul></div>`

  if (rawPath === 'nirf' && (np.nirfLandingHtml || np.nirfLandingRichContent)) {
    const leftHtml = isSectionShown(sectionVisibility, 'nirf-land')
      ? renderRichAndLegacySection({
          title: 'NIRF',
          richContent: np.nirfLandingRichContent,
          bodyHtml: np.nirfLandingHtml,
        })
      : ''
    return wrapTwoColumn({
      leftHtml,
      leftClass: 'depart-l admission',
      sidebarTitle: page?.sidebarTitle || 'NIRF',
      sidebarLinks,
      activePath: rawPath,
      siteSettings,
    })
  }

  if (rawPath === 'nirf/college') {
    return wrapTwoColumn({
      leftHtml: isSectionShown(sectionVisibility, 'nirf-col')
        ? renderPdfList('NIRF College Reports', np.nirfCollegeFiles || [])
        : '',
      leftClass: 'depart-l admission',
      sidebarTitle: 'NIRF',
      sidebarLinks,
      activePath: rawPath,
      siteSettings,
    })
  }

  if (rawPath === 'nirf/over-all') {
    return wrapTwoColumn({
      leftHtml: isSectionShown(sectionVisibility, 'nirf-ov')
        ? renderPdfList('NIRF Overall Reports', np.nirfOverallFiles || [])
        : '',
      leftClass: 'depart-l admission',
      sidebarTitle: 'NIRF',
      sidebarLinks,
      activePath: rawPath,
      siteSettings,
    })
  }

  if (rawPath === 'nirf/aicte') {
    return wrapTwoColumn({
      leftHtml: isSectionShown(sectionVisibility, 'nirf-aicte')
        ? renderPdfList('AICTE MANDATORY DISCLOSURE', np.aicteFiles || [])
        : '',
      leftClass: 'depart-l admission',
      sidebarTitle: page?.sidebarTitle || 'NIRF',
      sidebarLinks,
      activePath: rawPath,
      siteSettings,
    })
  }

  if (rawPath === 'nirf/nisp') {
    return wrapTwoColumn({
      leftHtml: isSectionShown(sectionVisibility, 'nirf-aicte')
        ? renderPdfList('NISP', np.nispFiles || [])
        : '',
      leftClass: 'depart-l admission',
      sidebarTitle: page?.sidebarTitle || 'NIRF',
      sidebarLinks,
      activePath: rawPath,
      siteSettings,
    })
  }

  if (rawPath === 'nirf/online-grievance-redressal-mechanism' && (np.grievanceMechanismHtml || np.grievanceRichContent)) {
    const leftHtml = isSectionShown(sectionVisibility, 'nirf-griev')
      ? renderRichAndLegacySection({
          title: 'Online Grievance Redressal Mechanism',
          richContent: np.grievanceRichContent,
          bodyHtml: np.grievanceMechanismHtml,
        })
      : ''
    return wrapTwoColumn({
      leftHtml,
      leftClass: 'depart-l admission',
      sidebarTitle: page?.sidebarTitle || 'NIRF',
      sidebarLinks,
      activePath: rawPath,
      siteSettings,
    })
  }

  if (rawPath === 'nirf/iqac' || rawPath.startsWith('nirf/iqac/')) {
    const sec = (np.iqacSections || []).find((s) => s.slug === rawPath)
    if (!sec) return null
    const leftHtml = isSectionShown(sectionVisibility, `iqac-sec-${sec.slug}`)
      ? renderRichAndLegacySection({
          title: sec.title,
          richContent: sec.richContent,
          overrideLegacyHtml: sec.overrideLegacyHtml,
          bodyHtml: sec.bodyHtml,
          files: sec.iqacFiles || [],
        })
      : ''
    return wrapTwoColumn({
      leftHtml,
      leftClass: 'depart-l admission',
      sidebarTitle: page?.sidebarTitle || 'IQAC',
      sidebarLinks,
      activePath: rawPath,
      siteSettings,
    })
  }

  if (
    rawPath.startsWith('nirf/mandatory-disclosure') ||
    rawPath === 'nirf/minutes-of-the-grievance-committee'
  ) {
    const sec = (np.mandatorySections || []).find((s) => s.slug === rawPath)
    if (!sec) return null
    const leftHtml = isSectionShown(sectionVisibility, `mand-sec-${sec.slug}`)
      ? renderRichAndLegacySection({
          title: sec.title,
          richContent: sec.richContent,
          overrideLegacyHtml: sec.overrideLegacyHtml,
          bodyHtml: sec.bodyHtml,
          files: sec.mandatoryFiles || [],
        })
      : ''
    return wrapTwoColumn({
      leftHtml,
      leftClass: 'depart-l admission',
      sidebarTitle: page?.sidebarTitle || 'MANDATORY DISCLOSURE',
      sidebarLinks,
      activePath: rawPath,
      siteSettings,
    })
  }

  return null
}

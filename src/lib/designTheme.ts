export interface DesignPresetColors {
  label: string
  primaryColor: string
  headerBgColor: string
  secondaryColor: string
  iconColor: string
  accentColor: string
  highlightTextColor: string
  pageBgColor: string
  sectionAltBgColor: string
  textColor: string
  headingColor: string
}

export interface ColorChartGroup {
  groupName: string
  swatches: { name: string; hex: string }[]
}

export const COLOR_CHART_GROUPS: ColorChartGroup[] = [
  {
    groupName: 'Maroon & Crimson',
    swatches: [
      { name: 'College Maroon', hex: '#5f0030' },
      { name: 'Deep Burgundy', hex: '#7c0742' },
      { name: 'Royal Crimson', hex: '#8b1538' },
      { name: 'Garnet Red', hex: '#991b1b' },
      { name: 'Rosewood', hex: '#be123c' },
      { name: 'Magenta Rose', hex: '#9d174d' },
    ],
  },
  {
    groupName: 'Navy & Blues',
    swatches: [
      { name: 'Header Navy', hex: '#001f3a' },
      { name: 'Deep Navy', hex: '#142c4d' },
      { name: 'College Blue', hex: '#1e4e78' },
      { name: 'Royal Blue', hex: '#1d4ed8' },
      { name: 'Sky Cobalt', hex: '#0284c7' },
      { name: 'Slate Indigo', hex: '#1e293b' },
    ],
  },
  {
    groupName: 'Emerald & Teal',
    swatches: [
      { name: 'Academic Green', hex: '#0f5132' },
      { name: 'Forest Emerald', hex: '#065f46' },
      { name: 'Deep Pine', hex: '#0b2e1e' },
      { name: 'Ocean Teal', hex: '#0d9488' },
      { name: 'Leaf Green', hex: '#15803d' },
      { name: 'Mint Light', hex: '#bbf7d0' },
    ],
  },
  {
    groupName: 'Gold, Amber & Coral',
    swatches: [
      { name: 'Coral Accent', hex: '#ec462c' },
      { name: 'Warm Amber', hex: '#d97706' },
      { name: 'Temple Gold', hex: '#b45309' },
      { name: 'Sun Gold', hex: '#f59e0b' },
      { name: 'Warm Sand', hex: '#fccb84' },
      { name: 'Soft Cream Gold', hex: '#fde68a' },
    ],
  },
  {
    groupName: 'Neutrals & Surfaces',
    swatches: [
      { name: 'Pure White', hex: '#ffffff' },
      { name: 'Soft Ivory', hex: '#f9f9f6' },
      { name: 'Light Surface', hex: '#f7f7f7' },
      { name: 'Cool Slate', hex: '#f1f5f9' },
      { name: 'Charcoal', hex: '#334155' },
      { name: 'Pure Black', hex: '#000000' },
    ],
  },
]

export function formatColorValues(rawHex: string): { hex: string; rgb: string; hsl: string } {
  const clean = /^#[0-9a-fA-F]{6}$/.test(rawHex.trim()) ? rawHex.trim().toUpperCase() : '#142C4D'
  const r = Number.parseInt(clean.slice(1, 3), 16)
  const g = Number.parseInt(clean.slice(3, 5), 16)
  const b = Number.parseInt(clean.slice(5, 7), 16)

  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const d = max - min
  const l = (max + min) / 2
  let h = 0
  let s = 0
  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1))
    switch (max) {
      case rn:
        h = ((gn - bn) / d) % 6
        break
      case gn:
        h = (bn - rn) / d + 2
        break
      default:
        h = (rn - gn) / d + 4
        break
    }
    h = Math.round(h * 60)
    if (h < 0) h += 360
  }

  return {
    hex: clean,
    rgb: `rgb(${r}, ${g}, ${b})`,
    hsl: `hsl(${h}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`,
  }
}

export const DESIGN_COLOR_PRESETS: Record<string, DesignPresetColors> = {
  classic: {
    label: 'College Classic (Maroon & Navy)',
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
  },
  'royal-navy': {
    label: 'Royal Navy & Gold',
    primaryColor: '#102a43',
    headerBgColor: '#0b1d33',
    secondaryColor: '#1e3a5f',
    iconColor: '#1d4ed8',
    accentColor: '#d97706',
    highlightTextColor: '#fde68a',
    pageBgColor: '#ffffff',
    sectionAltBgColor: '#f4f7fb',
    textColor: '#0f172a',
    headingColor: '#0b1d33',
  },
  'emerald-slate': {
    label: 'Academic Emerald & Slate',
    primaryColor: '#0f5132',
    headerBgColor: '#0b2e1e',
    secondaryColor: '#1e293b',
    iconColor: '#0d9488',
    accentColor: '#0d9488',
    highlightTextColor: '#bbf7d0',
    pageBgColor: '#ffffff',
    sectionAltBgColor: '#f3f8f5',
    textColor: '#111827',
    headingColor: '#0b2e1e',
  },
  'crimson-charcoal': {
    label: 'Crimson & Charcoal',
    primaryColor: '#8b1538',
    headerBgColor: '#1f2937',
    secondaryColor: '#111827',
    iconColor: '#991b1b',
    accentColor: '#e11d48',
    highlightTextColor: '#fecdd3',
    pageBgColor: '#ffffff',
    sectionAltBgColor: '#f8fafc',
    textColor: '#111827',
    headingColor: '#1f2937',
  },
}

export const COLOR_FIELD_DEFAULTS: Record<string, string> = {
  primaryColor: DESIGN_COLOR_PRESETS.classic.primaryColor,
  headerBgColor: DESIGN_COLOR_PRESETS.classic.headerBgColor,
  secondaryColor: DESIGN_COLOR_PRESETS.classic.secondaryColor,
  iconColor: DESIGN_COLOR_PRESETS.classic.iconColor,
  accentColor: DESIGN_COLOR_PRESETS.classic.accentColor,
  highlightTextColor: DESIGN_COLOR_PRESETS.classic.highlightTextColor,
  pageBgColor: DESIGN_COLOR_PRESETS.classic.pageBgColor,
  sectionAltBgColor: DESIGN_COLOR_PRESETS.classic.sectionAltBgColor,
  textColor: DESIGN_COLOR_PRESETS.classic.textColor,
  headingColor: DESIGN_COLOR_PRESETS.classic.headingColor,
}

function sanitizeCssHex(val: unknown, fallback: string): string {
  if (typeof val !== 'string') return fallback
  const trimmed = val.trim()
  return /^#[0-9a-fA-F]{3,8}$/.test(trimmed) ? trimmed : fallback
}

function adjustShade(hex: string, amount: number): string {
  const clean = hex.replace('#', '')
  if (clean.length !== 6) return hex
  const num = Number.parseInt(clean, 16)
  if (Number.isNaN(num)) return hex
  const clamp = (v: number) => Math.max(0, Math.min(255, v))
  const r = clamp((num >> 16) + amount)
  const g = clamp(((num >> 8) & 0xff) + amount)
  const b = clamp((num & 0xff) + amount)
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`
}

export interface WebsiteDesignDoc {
  colorPreset?: string | null
  primaryColor?: string | null
  headerBgColor?: string | null
  secondaryColor?: string | null
  iconColor?: string | null
  accentColor?: string | null
  highlightTextColor?: string | null
  pageBgColor?: string | null
  sectionAltBgColor?: string | null
  textColor?: string | null
  headingColor?: string | null
  bodyFont?: string | null
  headingFont?: string | null
  baseFontSize?: string | null
  containerWidth?: string | null
  borderRadius?: string | null
  sectionSpacing?: string | null
  headerVariant?: string | null
  headerSticky?: boolean | null
  showHeaderAcharyas?: boolean | null
  showNewsTicker?: boolean | null
  footerTheme?: string | null
  showFooterCalendar?: boolean | null
  showSocialLinks?: boolean | null
  innerPageLayout?: string | null
  showInnerBanner?: boolean | null
  showBreadcrumbs?: boolean | null
  homeSectionOrder?: string | null
  showHeroSlider?: boolean | null
  showPortalButtons?: boolean | null
  showQuickAccess?: boolean | null
  showWelcomeSection?: boolean | null
  showHighlightBox?: boolean | null
  welcomeLayout?: string | null
  showLatestNews?: boolean | null
  showCampusShowcase?: boolean | null
  showCircularsSplit?: boolean | null
  customCss?: string | null
  pageLayoutConfig?: unknown
}

/**
 * Generates clean dynamic theme and structure CSS variables + targeted overrides for the public frontend.
 * Classic defaults produce minimal neutral overrides so the cloned college UI remains 1:1 untouched unless edited.
 */
export function buildWebsiteDesignCss(design?: WebsiteDesignDoc | null): string {
  if (!design) return ''

  const c = DESIGN_COLOR_PRESETS.classic
  const primary = sanitizeCssHex(design.primaryColor, c.primaryColor)
  const headerBg = sanitizeCssHex(design.headerBgColor, c.headerBgColor)
  const secondary = sanitizeCssHex(design.secondaryColor, c.secondaryColor)
  const iconCol = sanitizeCssHex(design.iconColor, c.iconColor)
  const accent = sanitizeCssHex(design.accentColor, c.accentColor)
  const highlight = sanitizeCssHex(design.highlightTextColor, c.highlightTextColor)
  const pageBg = sanitizeCssHex(design.pageBgColor, c.pageBgColor)
  const altBg = sanitizeCssHex(design.sectionAltBgColor, c.sectionAltBgColor)
  const textCol = sanitizeCssHex(design.textColor, c.textColor)
  const headingCol = sanitizeCssHex(design.headingColor, c.headingColor)

  const primaryHover = adjustShade(primary, 24)
  const secondaryHover = adjustShade(secondary, 16)

  const bodyFont = design.bodyFont || 'latoregular'
  const headingFont = design.headingFont || 'roboto_slabregular'
  const baseFontSize = design.baseFontSize || '16'
  const containerWidth = design.containerWidth || '1220'
  const borderRadius = design.borderRadius || '0'
  const spacing = design.sectionSpacing || 'normal'
  const headerVariant = design.headerVariant || 'classic-dual'
  const headerSticky = design.headerSticky !== false
  const footerTheme = design.footerTheme || 'classic'
  const innerLayout = design.innerPageLayout || 'sidebar-right'

  const rules: string[] = []

  rules.push(`:root {
  --site-primary: ${primary};
  --site-header-bg: ${headerBg};
  --site-secondary: ${secondary};
  --site-icon-color: ${iconCol};
  --site-accent: ${accent};
  --site-highlight: ${highlight};
  --site-bg: ${pageBg};
  --site-alt-bg: ${altBg};
  --site-text: ${textCol};
  --site-heading: ${headingCol};
}`)

  // Typography & Base Background (only override when customized away from classic default)
  if (
    pageBg.toLowerCase() !== c.pageBgColor ||
    textCol.toLowerCase() !== c.textColor ||
    bodyFont !== 'latoregular' ||
    baseFontSize !== '16'
  ) {
    const quotedBodyFont = bodyFont.includes(',') ? bodyFont : `'${bodyFont}', sans-serif`
    rules.push(
      `body { background: ${pageBg}; color: ${textCol}; font-family: ${quotedBodyFont} !important; font-size: ${baseFontSize}px; }
body :is(p, li, a, span, td, th, label, input, textarea, select, button, blockquote, small, strong, em):not(h1 *):not(h2 *):not(h3 *):not(h4 *):not(h5 *):not(h6 *) { font-family: ${quotedBodyFont} !important; }`,
    )
    rules.push(`p, .depart-l p { color: ${textCol}; }`)
  }

  if (headingCol.toLowerCase() !== c.headingColor || headingFont !== 'roboto_slabregular') {
    const quotedHeadFont = headingFont.includes(',') ? headingFont : `'${headingFont}', serif`
    rules.push(
      `h1, h2, h3, h4, .latest-news h1, .latest-news h2, .cir-lft h2, .cir-rht h2, .first-col h3 { color: ${headingCol}; font-family: ${quotedHeadFont}; }`,
    )
  }

  // Primary Color Overrides
  if (primary.toLowerCase() !== c.primaryColor) {
    rules.push(`
.top-head,
.wel-rht,
.camp-title.pink a,
.fac-list h2,
.depart-l h1:after,
.news-badge,
.ddsmoothmenu ul li ul li a:hover { background-color: ${primary}; }
.camp-title.pink a:hover { background-color: ${primaryHover}; }
.camp-title.pink a:after { border-left-color: ${primary}; }
.camp-title.pink a:hover:after { border-left-color: ${primaryHover}; }
.depart-l.admission h3,
.depart-l.admission h6,
.depart-l h6,
.facility-hm ul li:hover h3,
.first-col ul li a:hover,
.first-col.sec-col p a:hover,
#circular-news.owl-carousel .owl-item:hover h3,
#circular-news.owl-carousel .owl-item:hover h3 a { color: ${primary}; }`)
  }

  // Header Banner Background Color
  if (headerBg.toLowerCase() !== c.headerBgColor) {
    rules.push(`.logo-pad { background-color: ${headerBg}; } .hm-caption { background: ${headerBg}; }`)
  }

  // Secondary Navy & Footer Accent Overrides
  if (secondary.toLowerCase() !== c.secondaryColor) {
    rules.push(`
.ftr-btm,
.camp-title a { background-color: ${secondary}; }
.camp-title a:hover { background-color: ${secondaryHover}; }
.camp-title a:after { border-left-color: ${secondary}; }
.camp-title a:hover:after { border-left-color: ${secondaryHover}; }`)
  }

  // Accent Underline Color
  if (accent.toLowerCase() !== c.accentColor) {
    rules.push(`
.cir-lft h2:after,
.cir-rht h2:after,
.first-col h3:after,
.first-col h3:before { background-color: ${accent}; }`)
  }

  // Icon & Badge Color Overrides
  if (iconCol.toLowerCase() !== c.iconColor) {
    rules.push(`
.depart-list ul li span,
.depart-list ul li span.pink-bg { background-color: ${iconCol}; }
#latest-news.owl-carousel .owl-item .plus-ico { border-color: ${iconCol}; color: ${iconCol}; }`)
  }

  // Highlight Link Color
  if (highlight.toLowerCase() !== c.highlightTextColor) {
    rules.push(`.wel-rht a { color: ${highlight}; }`)
  }

  // Alternate Section Background
  if (altBg.toLowerCase() !== c.sectionAltBgColor) {
    rules.push(`.facility-hm, .circular { background-color: ${altBg}; }`)
  }

  // Container Width (only override when non-default)
  if (containerWidth !== '1220') {
    rules.push(`@media (min-width: 1240px) { .row, .cap-wid { width: ${containerWidth}px; max-width: 96%; } }`)
  }

  // Border Radius
  const radNum = Number.parseInt(borderRadius, 10)
  if (!Number.isNaN(radNum) && radNum > 0) {
    rules.push(`
.hm-caption,
.wel-lft,
.wel-rht,
.fac-list,
.fac-list h2,
.radio-learn,
.facility-car,
.demo5,
.owl-carousel .item img,
.camp-img img,
.depart-l table,
input,
select,
textarea,
button { border-radius: ${radNum}px; }`)
  }

  // Section Spacing
  if (spacing === 'compact') {
    rules.push(`.latest-news, .circular { padding: 28px 0; } footer { padding-top: 24px; }`)
  } else if (spacing === 'spacious') {
    rules.push(`.latest-news, .circular { padding: 72px 0; } footer { padding-top: 60px; }`)
  }

  // Header Behavior & Variant
  if (!headerSticky) {
    rules.push(`.top-head-sticky { position: static !important; }`)
  }
  if (headerVariant === 'compact-single') {
    rules.push(`.logo-pad .logo img { max-height: 60px; width: auto; } .logo-pad { padding: 4px 0; }`)
  }

  // Footer Theme
  if (footerTheme === 'full-navy') {
    rules.push(`
footer { background: ${secondary}; color: #ffffff; }
.first-col h3, .first-col ul li a, .first-col.sec-col p, .first-col.sec-col p a { color: rgba(255,255,255,0.9); }
.first-col h3:after, .first-col h3:before { background: ${accent}; }`)
  } else if (footerTheme === 'light-slate') {
    rules.push(`footer { background: #f1f5f9; }`)
  }

  // Inner Page Structure
  if (innerLayout === 'sidebar-left') {
    rules.push(`@media (min-width: 992px) { .depart-l { float: right !important; } .depart-r { float: left !important; } }`)
  } else if (innerLayout === 'full-width') {
    rules.push(`.depart-l { width: 100% !important; float: none !important; } .depart-r { display: none !important; }`)
  }

  // Welcome section reversed layout
  if (design.welcomeLayout === 'reversed') {
    rules.push(`@media (min-width: 992px) { .welcome-pad .fullwid { flex-direction: row-reverse; } }`)
  }

  // Custom user CSS
  if (design.customCss && design.customCss.trim()) {
    rules.push(design.customCss.trim())
  }

  return rules.join('\n')
}

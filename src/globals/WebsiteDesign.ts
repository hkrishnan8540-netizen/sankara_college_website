import { revalidatePath } from 'next/cache'
import type { GlobalConfig } from 'payload'
import { DESIGN_COLOR_PRESETS } from '../lib/designTheme'
import { livePageBarField } from '../lib/adminFieldHelpers'
import { validateCustomCss, validateHexColor } from '../lib/adminValidators'

function colorField(
  name: string,
  label: string,
  defaultValue: string,
  description: string,
) {
  return {
    name,
    type: 'text' as const,
    label,
    defaultValue,
    validate: validateHexColor(label),
    admin: {
      description,
      components: {
        Field: '@/components/admin/ColorPickerField#ColorPickerField',
      },
    },
  }
}

export const WebsiteDesign: GlobalConfig = {
  slug: 'website-design',
  label: 'Design, Colors & Layout',
  admin: {
    group: '4. Design & Settings',
    description:
      'Customize the entire website color palette, typography fonts, container width, card roundness, header/footer style, inner page layout, and home section structure.',
  },
  access: {
    read: () => true,
  },
  hooks: {
    beforeChange: [
      ({ data, originalDoc }) => {
        const nextPreset = typeof data?.colorPreset === 'string' ? data.colorPreset : ''
        const prevPreset = typeof originalDoc?.colorPreset === 'string' ? originalDoc.colorPreset : 'classic'
        // When user switches preset in dropdown (e.g. classic -> royal-navy), automatically apply that preset palette
        if (nextPreset && nextPreset !== 'custom' && nextPreset !== prevPreset && DESIGN_COLOR_PRESETS[nextPreset]) {
          const p = DESIGN_COLOR_PRESETS[nextPreset]
          return {
            ...data,
            primaryColor: p.primaryColor,
            headerBgColor: p.headerBgColor,
            secondaryColor: p.secondaryColor,
            iconColor: p.iconColor,
            accentColor: p.accentColor,
            highlightTextColor: p.highlightTextColor,
            pageBgColor: p.pageBgColor,
            sectionAltBgColor: p.sectionAltBgColor,
            textColor: p.textColor,
            headingColor: p.headingColor,
          }
        }
        // If user edited any individual color directly while preset stayed non-custom, auto-mark as custom
        const colorKeys = [
          'primaryColor',
          'headerBgColor',
          'secondaryColor',
          'iconColor',
          'accentColor',
          'highlightTextColor',
          'pageBgColor',
          'sectionAltBgColor',
          'textColor',
          'headingColor',
        ] as const
        const editedIndividualColor = colorKeys.some((k) => {
          const nextVal = (data as Record<string, unknown> | undefined)?.[k]
          const prevVal = (originalDoc as Record<string, unknown> | undefined)?.[k]
          return typeof nextVal === 'string' && typeof prevVal === 'string' && nextVal.toLowerCase() !== prevVal.toLowerCase()
        })
        if (editedIndividualColor && nextPreset !== 'custom' && nextPreset === prevPreset) {
          return { ...data, colorPreset: 'custom' }
        }
        return data
      },
    ],
    afterChange: [
      ({ doc }) => {
        try {
          revalidatePath('/', 'layout')
        } catch {
          // Ignore revalidation errors outside Next.js request context
        }
        return doc
      },
    ],
  },
  fields: [
    livePageBarField(),
    {
      name: 'websitePreview',
      type: 'ui',
      admin: {
        components: {
          Field: '@/components/admin/WebsiteDesignPreviewField#WebsiteDesignPreviewField',
        },
      },
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: '1. Theme & Colors',
          description:
            'Pick a ready-made color preset or customize individual colors using the swatches below.',
          fields: [
            {
              name: 'colorPreset',
              type: 'select',
              label: 'Color Theme Preset',
              defaultValue: 'classic',
              options: [
                { label: 'College Classic (Maroon #5f0030 & Navy #142c4d)', value: 'classic' },
                { label: 'Royal Navy & Gold (#102a43 & #d97706)', value: 'royal-navy' },
                { label: 'Academic Emerald & Slate (#0f5132 & #1e293b)', value: 'emerald-slate' },
                { label: 'Crimson & Charcoal (#8b1538 & #1f2937)', value: 'crimson-charcoal' },
                { label: 'Custom Colors (Use individual swatches below)', value: 'custom' },
              ],
              admin: {
                description:
                  'Changing the preset applies that theme automatically on Save; switch to Custom to fine-tune individual colors.',
              },
            },
            {
              name: 'colorChartOverview',
              type: 'ui',
              admin: {
                components: {
                  Field: '@/components/admin/ColorValuesChartField#ColorValuesChartField',
                },
              },
            },
            {
              type: 'row',
              fields: [
                {
                  ...colorField(
                    'primaryColor',
                    'Primary Brand Color (Nav Bar & Highlights)',
                    '#5f0030',
                    'Top menu bar, welcome highlight box, section underline bars & link hover accents.',
                  ),
                },
                {
                  ...colorField(
                    'headerBgColor',
                    'Header Logo Banner Background',
                    '#001f3a',
                    'Background behind the college logo banner and hero caption card.',
                  ),
                },
                {
                  ...colorField(
                    'secondaryColor',
                    'Secondary Brand Color (Footer & Campus Cards)',
                    '#142c4d',
                    'Bottom copyright bar, campus split card backdrop, and secondary accents.',
                  ),
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  ...colorField(
                    'iconColor',
                    'Icon Color & Badge Backdrop',
                    '#1e4e78',
                    'Color for website department icons, badge borders, and news plus icons.',
                  ),
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  ...colorField(
                    'accentColor',
                    'Accent Highlight Bar Color',
                    '#ec462c',
                    'Short accent bar under Circular, Announcement, and Footer section headings.',
                  ),
                },
                {
                  ...colorField(
                    'highlightTextColor',
                    'Highlight Link Color',
                    '#fccb84',
                    'Read More CTA link color inside the dark Highlight event box.',
                  ),
                },
                {
                  ...colorField(
                    'pageBgColor',
                    'Main Page Background Color',
                    '#ffffff',
                    'Primary page background color across public website pages.',
                  ),
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  ...colorField(
                    'sectionAltBgColor',
                    'Alternate Section Surface Color',
                    '#f7f7f7',
                    'Soft tinted background on Quick Access strip and Circular/Announcement area.',
                  ),
                },
                {
                  ...colorField(
                    'textColor',
                    'Body Text Color',
                    '#000000',
                    'Paragraph and general body text color.',
                  ),
                },
                {
                  ...colorField(
                    'headingColor',
                    'Headings Text Color',
                    '#000000',
                    'Main section headings (Latest News, Circulars, Inner Page H1, Footer Headings).',
                  ),
                },
              ],
            },
          ],
        },
        {
          label: '2. Typography & Spacing',
          description: 'Control fonts, text sizes, container width, card roundness, and section spacing.',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'bodyFont',
                  type: 'select',
                  label: 'Body Text Font',
                  defaultValue: 'latoregular',
                  admin: {
                    description: 'Current site body font: Lato Regular. Choose another bundled or system font.',
                  },
                  options: [
                    { label: 'Lato (Classic Default)', value: 'latoregular' },
                    { label: 'Lato Light', value: 'latolight' },
                    { label: 'Lato Medium', value: 'latomedium' },
                    { label: 'Lato Semi Bold', value: 'latosemibold' },
                    { label: 'Lato Bold', value: 'latobold' },
                    { label: 'Roboto Slab Regular', value: 'roboto_slabregular' },
                    { label: 'Roboto Slab Light', value: 'roboto_slablight' },
                    { label: 'Roboto Slab Bold', value: 'roboto_slabbold' },
                    { label: 'Lora Regular', value: 'loraregular' },
                    { label: 'Lora Bold', value: 'lorabold' },
                    { label: 'Modern System Sans-Serif', value: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif' },
                    { label: 'Arial', value: 'Arial, sans-serif' },
                    { label: 'Verdana', value: 'Verdana, sans-serif' },
                    { label: 'Trebuchet MS', value: 'Trebuchet MS, sans-serif' },
                    { label: 'Tahoma', value: 'Tahoma, sans-serif' },
                    { label: 'Classic Serif (Georgia)', value: 'Georgia, serif' },
                    { label: 'Times New Roman', value: 'Times New Roman, serif' },
                  ],
                },
                {
                  name: 'headingFont',
                  type: 'select',
                  label: 'Headings Font',
                  defaultValue: 'roboto_slabregular',
                  admin: {
                    description: 'Choose a bundled or system font for page and section headings.',
                  },
                  options: [
                    { label: 'Roboto Slab Regular (Classic Default)', value: 'roboto_slabregular' },
                    { label: 'Roboto Slab Light', value: 'roboto_slablight' },
                    { label: 'Roboto Slab Bold', value: 'roboto_slabbold' },
                    { label: 'Lora Regular', value: 'loraregular' },
                    { label: 'Lora Bold', value: 'lorabold' },
                    { label: 'Lato Regular', value: 'latoregular' },
                    { label: 'Lato Light', value: 'latolight' },
                    { label: 'Lato Medium', value: 'latomedium' },
                    { label: 'Lato Semi Bold', value: 'latosemibold' },
                    { label: 'Lato Bold', value: 'latobold' },
                    { label: 'Modern System Sans-Serif', value: 'system-ui, -apple-system, Segoe UI, sans-serif' },
                    { label: 'Arial', value: 'Arial, sans-serif' },
                    { label: 'Verdana', value: 'Verdana, sans-serif' },
                    { label: 'Trebuchet MS', value: 'Trebuchet MS, sans-serif' },
                    { label: 'Tahoma', value: 'Tahoma, sans-serif' },
                    { label: 'Classic Serif (Georgia)', value: 'Georgia, serif' },
                    { label: 'Times New Roman', value: 'Times New Roman, serif' },
                  ],
                },
              ],
            },
            // Retain retired custom-font columns in the schema while keeping them out of the admin form.
            {
              name: 'customBodyFontFamily',
              type: 'text',
              admin: { hidden: true },
            },
            {
              name: 'customBodyFontUrl',
              type: 'text',
              admin: { hidden: true },
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'baseFontSize',
                  type: 'select',
                  label: 'Base Font Size',
                  defaultValue: '16',
                  options: [
                    { label: '14px (Compact)', value: '14' },
                    { label: '15px (Slightly Compact)', value: '15' },
                    { label: '16px (Classic Default)', value: '16' },
                    { label: '17px (Comfortable Large)', value: '17' },
                    { label: '18px (Extra Readable)', value: '18' },
                  ],
                },
                {
                  name: 'containerWidth',
                  type: 'select',
                  label: 'Content Container Width',
                  defaultValue: '1220',
                  options: [
                    { label: '1140px (Compact)', value: '1140' },
                    { label: '1220px (Classic Default)', value: '1220' },
                    { label: '1320px (Wide)', value: '1320' },
                    { label: '1400px (Extra Wide)', value: '1400' },
                  ],
                },
              ],
            },
            {
              type: 'row',
              fields: [
                {
                  name: 'borderRadius',
                  type: 'select',
                  label: 'Card & Button Corner Style',
                  defaultValue: '0',
                  options: [
                    { label: '0px — Sharp Corners (Classic Default)', value: '0' },
                    { label: '4px — Subtle Rounded', value: '4' },
                    { label: '8px — Smooth Cards', value: '8' },
                    { label: '12px — Soft Modern Rounded', value: '12' },
                  ],
                },
                {
                  name: 'sectionSpacing',
                  type: 'select',
                  label: 'Vertical Section Spacing',
                  defaultValue: 'normal',
                  options: [
                    { label: 'Compact', value: 'compact' },
                    { label: 'Normal (Classic Default)', value: 'normal' },
                    { label: 'Spacious', value: 'spacious' },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: '3. Header, Footer & Page Layout',
          description: 'Control global page structure: sticky menu, ticker, footer style, and inner sidebar layout.',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'headerVariant',
                  type: 'select',
                  label: 'Header Style',
                  defaultValue: 'classic-dual',
                  options: [
                    { label: 'Classic Dual Bar (Menu + Logo Strip)', value: 'classic-dual' },
                    { label: 'Compact Logo Bar', value: 'compact-single' },
                  ],
                },
                {
                  name: 'footerTheme',
                  type: 'select',
                  label: 'Footer Color Theme',
                  defaultValue: 'classic',
                  options: [
                    { label: 'Classic White + Dark Bottom Bar', value: 'classic' },
                    { label: 'Full Dark Navy Footer', value: 'full-navy' },
                    { label: 'Soft Light Slate Footer', value: 'light-slate' },
                  ],
                },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'headerSticky', type: 'checkbox', label: 'Sticky Top Menu Bar', defaultValue: true },
                { name: 'showHeaderAcharyas', type: 'checkbox', label: 'Show Acharya Portraits in Header', defaultValue: true },
                { name: 'showNewsTicker', type: 'checkbox', label: 'Show Scrolling Latest News Ticker', defaultValue: true },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'showFooterCalendar', type: 'checkbox', label: 'Show Event Calendar in Footer', defaultValue: true },
                { name: 'showSocialLinks', type: 'checkbox', label: 'Show Social Icons in Footer Bar', defaultValue: true },
              ],
            },
            {
              name: 'innerPageLayout',
              type: 'select',
              label: 'Inner Page Column Structure',
              defaultValue: 'sidebar-right',
              options: [
                { label: '2 Columns — Content Left, Sidebar Right (Classic Default)', value: 'sidebar-right' },
                { label: '2 Columns — Sidebar Left, Content Right', value: 'sidebar-left' },
                { label: 'Full Width — Single Column (Hide Sidebar)', value: 'full-width' },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'showInnerBanner', type: 'checkbox', label: 'Show Inner Page Top Banner', defaultValue: true },
                { name: 'showBreadcrumbs', type: 'checkbox', label: 'Show Breadcrumb Trail on Inner Pages', defaultValue: true },
              ],
            },
          ],
        },
        {
          label: '4. Home Page Section Structure',
          description: 'Show, hide, or rearrange Home Page blocks without deleting your saved content.',
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'homeSectionOrder',
                  type: 'select',
                  label: 'Home Page Section Order',
                  defaultValue: 'default',
                  options: [
                    {
                      label: 'Classic Order (Hero -> Quick Links -> Welcome -> News -> Campus -> Circulars)',
                      value: 'default',
                    },
                    {
                      label: 'News & Notices First (Hero -> Quick Links -> News -> Circulars -> Welcome -> Campus)',
                      value: 'news-first',
                    },
                    {
                      label: 'Welcome First (Hero -> Welcome -> Quick Links -> News -> Campus -> Circulars)',
                      value: 'welcome-first',
                    },
                  ],
                },
                {
                  name: 'welcomeLayout',
                  type: 'select',
                  label: 'Welcome & Highlight Split Alignment',
                  defaultValue: 'split',
                  options: [
                    { label: 'Welcome Image Left + Highlight Right (Default)', value: 'split' },
                    { label: 'Highlight Box Left + Welcome Image Right', value: 'reversed' },
                  ],
                },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'showHeroSlider', type: 'checkbox', label: 'Show Hero Banner Slider', defaultValue: true },
                { name: 'showPortalButtons', type: 'checkbox', label: 'Show Floating Portal Buttons', defaultValue: true },
                { name: 'showQuickAccess', type: 'checkbox', label: 'Show 4-Card Quick Access Strip', defaultValue: true },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'showWelcomeSection', type: 'checkbox', label: 'Show Welcome & Intro Split', defaultValue: true },
                { name: 'showHighlightBox', type: 'checkbox', label: 'Show Right Highlight Card Inside Welcome Split', defaultValue: true },
                { name: 'showLatestNews', type: 'checkbox', label: 'Show Latest News Carousel', defaultValue: true },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'showCampusShowcase', type: 'checkbox', label: 'Show Campus Split Showcase', defaultValue: true },
                { name: 'showCircularsSplit', type: 'checkbox', label: 'Show Circular & Announcement Split', defaultValue: true },
              ],
            },
          ],
        },
        {
          label: '5. Custom CSS',
          description: 'Optional advanced CSS rules applied globally across the public website.',
          fields: [
            {
              name: 'customCss',
              type: 'textarea',
              label: 'Custom Stylesheet Rules (CSS)',
              validate: validateCustomCss(),
              admin: {
                description: 'Example: .logo-pad { border-bottom: 3px solid #fccb84; }',
              },
            },
          ],
        },
      ],
    },
    {
      name: 'pageLayoutConfig',
      type: 'json',
      admin: {
        hidden: true,
      },
    },
  ],
}

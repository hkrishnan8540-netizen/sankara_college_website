'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import type { Navigation, SiteSetting } from '@/payload-types'
import { isDocumentPath, isExternalHttpUrl, resolveMediaUrl, toLocalDocumentViewerUrl } from '@/lib/mediaUrl'

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

function FooterCalendar({ calendarDate }: { calendarDate: string }) {
  const today = new Date(`${calendarDate}T00:00:00Z`)
  const todayYear = today.getUTCFullYear()
  const todayMonth = today.getUTCMonth()
  const todayDay = today.getUTCDate()
  const [viewYear, setViewYear] = useState(todayYear)
  const [viewMonth, setViewMonth] = useState(todayMonth)
  const [selectedDate, setSelectedDate] = useState({
    year: todayYear,
    month: todayMonth,
    day: todayDay,
  })

  const firstDayOfWeek = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay()
  const daysInMonth = new Date(Date.UTC(viewYear, viewMonth + 1, 0)).getUTCDate()

  const cells: (number | null)[] = []
  for (let i = 0; i < firstDayOfWeek; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(d)
  while (cells.length % 7 !== 0) cells.push(null)

  const weeks: (number | null)[][] = []
  for (let i = 0; i < cells.length; i += 7) {
    weeks.push(cells.slice(i, i + 7))
  }

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11)
      setViewYear((y) => y - 1)
    } else {
      setViewMonth((m) => m - 1)
    }
  }

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0)
      setViewYear((y) => y + 1)
    } else {
      setViewMonth((m) => m + 1)
    }
  }

  return (
    <div className="calendar">
      <div className="ui-datepicker-inline ui-datepicker ui-widget ui-widget-content ui-helper-clearfix">
        <div className="ui-datepicker-header">
          <button type="button" aria-label="Previous month"
            className="ui-datepicker-prev ui-corner-all"
            title="Prev"
            onClick={prevMonth}
          >
            <span className="ui-icon ui-icon-circle-triangle-w">Prev</span>
          </button>
          <div className="ui-datepicker-title">
            <span className="ui-datepicker-month">{MONTHS[viewMonth]}</span>&nbsp;
            <span className="ui-datepicker-year">{viewYear}</span>
          </div>
          <button type="button" aria-label="Next month"
            className="ui-datepicker-next ui-corner-all"
            title="Next"
            onClick={nextMonth}
          >
            <span className="ui-icon ui-icon-circle-triangle-e">Next</span>
          </button>
        </div>
        <table className="ui-datepicker-calendar">
          <thead>
            <tr>
              <th>
                <span title="Sunday">Su</span>
              </th>
              <th>
                <span title="Monday">Mo</span>
              </th>
              <th>
                <span title="Tuesday">Tu</span>
              </th>
              <th>
                <span title="Wednesday">We</span>
              </th>
              <th>
                <span title="Thursday">Th</span>
              </th>
              <th>
                <span title="Friday">Fr</span>
              </th>
              <th>
                <span title="Saturday">Sa</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {weeks.map((week, wIdx) => (
              <tr key={wIdx}>
                {week.map((day, dIdx) => {
                  if (!day) {
                    return <td key={dIdx} className="ui-datepicker-other-month ui-state-disabled">&nbsp;</td>
                  }
                  const isToday =
                    day === todayDay &&
                    viewMonth === todayMonth &&
                    viewYear === todayYear
                  const isSelected =
                    day === selectedDate.day &&
                    viewMonth === selectedDate.month &&
                    viewYear === selectedDate.year
                  return (
                    <td
                      key={dIdx}
                      className={[
                        isToday ? 'ui-datepicker-today' : '',
                        isSelected ? 'ui-datepicker-current-day' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                    >
                      <button
                        type="button"
                        className={isSelected ? 'ui-state-default ui-state-active' : 'ui-state-default'}
                        aria-label={`${MONTHS[viewMonth]} ${day}, ${viewYear}`}
                        aria-current={isToday ? 'date' : undefined}
                        aria-pressed={isSelected}
                        onClick={() => setSelectedDate({ year: viewYear, month: viewMonth, day })}
                      >
                        {day}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function SiteFooter({
  siteSettings,
  navigation,
  calendarDate,
  showFooterCalendar = true,
  showSocialLinks = true,
}: {
  siteSettings: SiteSetting
  navigation?: Navigation | null
  calendarDate: string
  showFooterCalendar?: boolean | null
  showSocialLinks?: boolean | null
}) {
  const quickLinks = siteSettings?.quickLinks || []
  const footerOnlyNavigation = (navigation?.items || [])
    .filter((item) => item.show === false)
    .flatMap((item) => [
      ...(item.href && item.href !== '#' ? [{ label: item.label, href: item.href }] : []),
      ...(item.subItems || []).flatMap((sub) => [
        { label: sub.label, href: sub.href },
        ...(sub.nestedItems || []).map((nested) => ({ label: nested.label, href: nested.href })),
      ]),
    ])
  const socialLinks = (siteSettings?.socialLinks || []).filter((link) => isExternalHttpUrl(link.href))
  const extraFooterContacts = (siteSettings?.extraContacts || []).filter(
    (item) => item?.showInFooter !== false && Boolean(item?.label && item?.value),
  )

  const showAddress = siteSettings?.showFooterAddress !== false
  const showPhone = siteSettings?.showFooterPhone !== false
  const showFax = siteSettings?.showFooterFax !== false
  const showGeneralEmail = siteSettings?.showFooterGeneralEmail !== false
  const showPrincipalEmail = Boolean(siteSettings?.showFooterPrincipalEmail)
  const showAntiraggingEmail = Boolean(siteSettings?.showFooterAntiraggingEmail)
  const showWebsite = siteSettings?.showFooterWebsite !== false

  const renderFooterLink = (rawHref: string, label: string) => {
    const href = toLocalDocumentViewerUrl(rawHref, label)
    if (!isExternalHttpUrl(href) && isDocumentPath(href)) {
      return <a href={href} download>{label}</a>
    }
    if (isExternalHttpUrl(href)) {
      return <a href={href} target="_blank" rel="noopener noreferrer">{label}</a>
    }
    return <Link href={href}>{label}</Link>
  }

  return (
    <footer>
      <div className="footer-top">
        <div className="row">
          <div className="first-col">
            <h3>{siteSettings?.quickLinksHeading || 'Quick Links'}</h3>
            <ul id="menu-quick-links" className="nav">
              {quickLinks.map((ql, idx) => (
                <li key={idx} className="menu-item">
                  {renderFooterLink(ql.href, ql.label)}
                </li>
              ))}
              {footerOnlyNavigation.map((item, idx) => (
                <li key={`footer-nav-${idx}`} className="menu-item">
                  {renderFooterLink(item.href, item.label)}
                </li>
              ))}
            </ul>
          </div>

          <div className="first-col sec-col">
            <h3>{siteSettings?.contactHeading || 'Contact Us'}</h3>
            {showAddress && (
              <p>
                <span>{siteSettings?.addressTitle || 'Sri Sankara Arts & Science College'}</span>
                <br /> {siteSettings?.addressLine2 || '(Autonomous)'}
                <br /> {siteSettings?.addressLine3 || 'Enathur, Kancheepuram - 631561'}
              </p>
            )}
            {showPhone && (
              <p>
                <span>Phone :</span> {siteSettings?.phone || '044 - 27264066'}
              </p>
            )}
            {showFax && (
              <p>
                <span>Fax :</span> {siteSettings?.fax || '044 - 27264066'}
              </p>
            )}
            {showGeneralEmail && (
              <p>
                <span>Email :</span>{' '}
                <a href={`mailto:${siteSettings?.generalEmail || 'admin@sankaracollege.edu.in'}`}>
                  {siteSettings?.generalEmail || 'admin@sankaracollege.edu.in'}
                </a>
              </p>
            )}
            {showPrincipalEmail && siteSettings?.principalEmail && (
              <p>
                <span>Principal Email :</span>{' '}
                <a href={`mailto:${siteSettings.principalEmail}`}>{siteSettings.principalEmail}</a>
              </p>
            )}
            {showAntiraggingEmail && siteSettings?.antiraggingEmail && (
              <p>
                <span>Antiragging Email :</span>{' '}
                <a href={`mailto:${siteSettings.antiraggingEmail}`}>{siteSettings.antiraggingEmail}</a>
              </p>
            )}
            {showWebsite && (
              <p>
                <span>Website :</span>{' '}
                <Link href={siteSettings?.websiteUrl || '/'}>
                  {siteSettings?.websiteDisplay || 'sankaracollege.edu.in'}
                </Link>
              </p>
            )}
            {extraFooterContacts.map((item, idx) => {
              const val = String(item.value || '').trim()
              const isEmail = item.kind === 'email' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)
              const isPhone = item.kind === 'phone' || item.kind === 'fax'
              return (
                <p key={item.id || idx}>
                  <span>{item.label} :</span>{' '}
                  {isEmail ? (
                    <a href={`mailto:${val}`}>{val}</a>
                  ) : isPhone ? (
                    <a href={`tel:${val.replace(/[^+\d]/g, '')}`}>{val}</a>
                  ) : (
                    val
                  )}
                </p>
              )
            })}
          </div>

          {showFooterCalendar !== false && (
            <div className="first-col third-col">
              <FooterCalendar calendarDate={calendarDate} />
            </div>
          )}
        </div>
      </div>

      <div className="ftr-btm">
        <div className="row">
          {showSocialLinks !== false && (
            <div className="social-rht">
              <ul>
                {socialLinks.map((s, idx) => {
                  const iconSrc = resolveMediaUrl(s.icon)
                  const rawHref = (s.href || '').trim()
                  const isExt = rawHref.startsWith('http://') || rawHref.startsWith('https://')
                  return (
                    <li key={idx}>
                      <a
                        href={rawHref}
                        aria-label={s.platform}
                        target={isExt ? '_blank' : undefined}
                        rel={isExt ? 'noopener noreferrer' : undefined}
                      >
                        {iconSrc ? <img src={iconSrc} alt="" /> : null}
                      </a>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
          <div className="copyrights">
            <p>
              {siteSettings?.copyrightText ||
                'Copyright © Sri Sankara Arts and Science College. All Rights Reserved'}
            </p>
          </div>
        </div>
      </div>
    </footer>
  )
}

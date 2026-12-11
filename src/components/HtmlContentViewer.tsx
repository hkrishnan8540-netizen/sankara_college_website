'use client'

import React, { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { X, ChevronLeft, ChevronRight } from 'lucide-react'
import { isDocumentPath, normalizeLocalSiteUrl, toLocalDocumentViewerUrl } from '@/lib/mediaUrl'

export function HtmlContentViewer({ html }: { html: string }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const router = useRouter()
  const [lightboxList, setLightboxList] = useState<{ src: string; caption: string }[]>([])
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null)

  useEffect(() => {
    const root = containerRef.current
    if (!root) return

    // 1. Activate SMK-style accordions (.accordion-faculty)
    const accordions = Array.from(root.querySelectorAll('.accordion-faculty, .smk_accordion'))
    accordions.forEach((acc) => {
      acc.classList.add('smk_accordion')
      const items = Array.from(acc.querySelectorAll('.accordion_in'))
      items.forEach((item, idx) => {
        if (idx === 0 && !acc.querySelector('.accordion_in.acc_active')) {
          item.classList.add('acc_active')
        }
        const head = item.querySelector('.acc_head') as HTMLElement | null
        if (head && !head.querySelector('.acc_icon_expand')) {
          const icon = document.createElement('div')
          icon.className = 'acc_icon_expand'
          head.prepend(icon)
        }
      })
    })

    // 2. Wrap tables in .tabel-wrap (matches theme inline script)
    const tables = Array.from(root.querySelectorAll('table'))
    tables.forEach((tbl) => {
      if (!tbl.parentElement?.classList.contains('tabel-wrap')) {
        const wrapper = document.createElement('div')
        wrapper.className = 'tabel-wrap'
        tbl.parentNode?.insertBefore(wrapper, tbl)
        wrapper.appendChild(tbl)
      }
    })

    // 3. Hydrate #dept-car sidebar Facilities carousel
    let deptTimer: ReturnType<typeof setInterval> | null = null
    const deptCar = root.querySelector('#dept-car') as HTMLElement | null
    if (deptCar) {
      deptCar.classList.add('owl-loaded')
      const slides = Array.from(deptCar.querySelectorAll('.item')) as HTMLElement[]
      if (slides.length > 0) {
        let activeSlide = 0
        const showSlide = (idx: number) => {
          activeSlide = idx
          slides.forEach((el, i) => {
            el.style.display = i === idx ? 'block' : 'none'
          })
          dots.forEach((dot, i) => {
            dot.classList.toggle('active', i === idx)
          })
        }

        let controls = deptCar.querySelector('.owl-controls')
        if (!controls) {
          controls = document.createElement('div')
          controls.className = 'owl-controls'
          const dotsWrap = document.createElement('div')
          dotsWrap.className = 'owl-dots'
          slides.forEach((_, i) => {
            const dot = document.createElement('div')
            dot.className = `owl-dot ${i === 0 ? 'active' : ''}`
            dot.innerHTML = '<span></span>'
            dot.style.cursor = 'pointer'
            dot.addEventListener('click', () => showSlide(i))
            dotsWrap.appendChild(dot)
          })
          controls.appendChild(dotsWrap)
          deptCar.appendChild(controls)
        }
        const dots = Array.from(deptCar.querySelectorAll('.owl-dot'))
        showSlide(0)
        if (slides.length > 1) {
          deptTimer = setInterval(() => {
            showSlide((activeSlide + 1) % slides.length)
          }, 3500)
        }
      }
    }

    // 4. Hydrate .paginationTable + #pagination-container (matches News/Events/Campus pagination)
    const pagTable = root.querySelector('.paginationTable')
    const pagContainer = root.querySelector('#pagination-container')
    if (pagTable && pagContainer) {
      const items = Array.from(pagTable.querySelectorAll('.tableItem')) as HTMLElement[]
      const perPage = root.querySelector('.campus-list') ? 9 : 10
      const totalPages = Math.max(1, Math.ceil(items.length / perPage))
      let currentPage = 1

      // Clear any previous dynamic page numbers
      pagContainer.querySelectorAll('.paginacaoValor').forEach((n) => n.remove())
      const prevBtn = pagContainer.querySelector('#beforePagination') as HTMLElement | null
      const nextBtn = pagContainer.querySelector('#afterPagination') as HTMLElement | null

      const renderPage = (p: number) => {
        currentPage = Math.max(1, Math.min(totalPages, p))
        items.forEach((el, idx) => {
          const inRange = idx >= (currentPage - 1) * perPage && idx < currentPage * perPage
          el.style.display = inRange ? '' : 'none'
        })
        pagContainer.querySelectorAll('.paginacaoValor').forEach((btn) => {
          const num = Number(btn.getAttribute('data-page'))
          btn.classList.toggle('activePagination', num === currentPage)
        })
      }

      if (totalPages > 1) {
        for (let p = 1; p <= totalPages; p++) {
          const btn = document.createElement('p')
          btn.className = `paginacaoValor customPagination ${p === 1 ? 'activePagination' : ''}`
          btn.setAttribute('data-page', String(p))
          btn.textContent = String(p)
          btn.addEventListener('click', () => renderPage(p))
          if (nextBtn) {
            pagContainer.insertBefore(btn, nextBtn)
          } else {
            pagContainer.appendChild(btn)
          }
        }
        if (prevBtn) {
          prevBtn.onclick = () => renderPage(currentPage - 1)
        }
        if (nextBtn) {
          nextBtn.onclick = () => renderPage(currentPage + 1)
        }
      } else {
        ;(pagContainer as HTMLElement).style.display = 'none'
      }
      renderPage(1)
    }

    // 5. Collect fancybox gallery links
    const fancyLinks = Array.from(root.querySelectorAll('a.fancybox')) as HTMLAnchorElement[]
    const galleryItems = fancyLinks.map((a) => ({
      src: a.getAttribute('href') || '',
      caption: a.getAttribute('title') || a.textContent?.trim() || '',
    }))

    // 6. Intercept WPCF7 forms cleanly in-place without changing HTML structure
    const handleSubmit = async (e: Event) => {
      const form = (e.target as HTMLElement)?.closest('form.wpcf7-form') as HTMLFormElement | null
      if (!form) return
      e.preventDefault()

      const fd = new FormData(form)
      const respBox = form.querySelector('.wpcf7-response-output') as HTMLElement | null
      const submitBtn = form.querySelector('input[type="submit"]') as HTMLInputElement | null
      if (submitBtn) submitBtn.disabled = true

      const isFeeForm = fd.has('Registration_No') || fd.has('Student_Name')
      const payloadBody = isFeeForm
        ? {
            inquiryType: 'fee-payment',
            name: String(fd.get('Student_Name') || ''),
            subjectOrRegNo: String(fd.get('Registration_No') || ''),
            feeSummary: `Semester: ${fd.get('Semester_Fees') || 0}, Bus: ${fd.get('Bus_Fees') || 0}, Others: ${fd.get('Others') || 0}`,
            message: String(fd.get('payment_details') || ''),
          }
        : {
            inquiryType: 'contact',
            name: String(fd.get('Name') || ''),
            email: String(fd.get('EmailID') || ''),
            phone: String(fd.get('Phoneno') || ''),
            address: String(fd.get('Address') || ''),
            message: String(fd.get('Comments') || ''),
          }

      try {
        const res = await fetch('/portal-api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payloadBody),
        })
        const data = await res.json()
        if (respBox) {
          respBox.style.display = 'block'
          respBox.style.padding = '10px'
          respBox.style.marginTop = '12px'
          if (data.ok) {
            respBox.style.border = '2px solid #46b450'
            respBox.style.background = '#eef8f0'
            respBox.textContent = `Thank you! Your submission has been recorded (Ref: ${data.referenceCode}).`
            form.reset()
          } else {
            respBox.style.border = '2px solid #dc3232'
            respBox.style.background = '#fff2f2'
            respBox.textContent = data.error || 'Please fill in all required fields.'
          }
        }
      } catch {
        if (respBox) {
          respBox.style.display = 'block'
          respBox.textContent = 'Submission failed. Please try again.'
        }
      } finally {
        if (submitBtn) submitBtn.disabled = false
      }
    }

    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      const accHead = target.closest('.acc_head') as HTMLElement | null
      if (accHead) {
        const item = accHead.closest('.accordion_in')
        if (item) {
          e.preventDefault()
          const wasActive = item.classList.contains('acc_active')
          const parentAcc = item.closest('.accordion-faculty, .smk_accordion')
          if (parentAcc) {
            parentAcc.querySelectorAll('.accordion_in').forEach((el) => el.classList.remove('acc_active'))
          }
          if (!wasActive) {
            item.classList.add('acc_active')
          }
          return
        }
      }

      const anchor = target.closest('a') as HTMLAnchorElement | null
      if (!anchor) return

      if (anchor.classList.contains('fancybox')) {
        e.preventDefault()
        const idx = fancyLinks.indexOf(anchor)
        if (idx !== -1 && galleryItems.length > 0) {
          setLightboxList(galleryItems)
          setLightboxIdx(idx)
        }
        return
      }

      const rawHref = anchor.getAttribute('href') || ''
      const href = normalizeLocalSiteUrl(rawHref)
      if (!href || href === '#' || href.startsWith('javascript:')) return

      if (href.startsWith('/view-document')) {
        const downloadHref = toLocalDocumentViewerUrl(href)
        anchor.href = downloadHref
        anchor.setAttribute('download', '')
        anchor.removeAttribute('target')
        return
      }

      if (href.startsWith('/') && isDocumentPath(href)) {
        anchor.href = toLocalDocumentViewerUrl(href)
        anchor.setAttribute('download', '')
        anchor.removeAttribute('target')
        return
      }

      if (
        href.startsWith('/') &&
        !href.startsWith('/wp-uploads') &&
        !href.startsWith('/api/media') &&
        !href.startsWith('/assets')
      ) {
        e.preventDefault()
        router.push(href)
      }
    }

    root.addEventListener('click', handleClick)
    root.addEventListener('submit', handleSubmit)
    return () => {
      root.removeEventListener('click', handleClick)
      root.removeEventListener('submit', handleSubmit)
      if (deptTimer) clearInterval(deptTimer)
    }
  }, [html, router])

  const activePhoto = lightboxIdx !== null ? lightboxList[lightboxIdx] : null

  return (
    <>
      <div ref={containerRef} dangerouslySetInnerHTML={{ __html: html }} />

      {activePhoto && lightboxIdx !== null && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.88)',
            zIndex: 3000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
          }}
          onClick={() => setLightboxIdx(null)}
        >
          <div
            style={{ position: 'relative', maxWidth: '90vw', maxHeight: '88vh', textAlign: 'center' }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxIdx(null)}
              aria-label="Close image"
              style={{
                position: 'absolute',
                top: '-40px',
                right: 0,
                background: '#5f0030',
                color: '#fff',
                border: 'none',
                borderRadius: '4px',
                padding: '6px 10px',
                cursor: 'pointer',
              }}
            >
              <X size={20} />
            </button>
            <img
              src={activePhoto.src}
              alt={activePhoto.caption || ''}
              style={{ maxWidth: '100%', maxHeight: '76vh', objectFit: 'contain' }}
            />
            {activePhoto.caption && (
              <p style={{ color: '#fff', marginTop: '10px', fontSize: '15px' }}>{activePhoto.caption}</p>
            )}
            {lightboxList.length > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', marginTop: '12px' }}>
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIdx((lightboxIdx - 1 + lightboxList.length) % lightboxList.length)
                  }
                  style={{
                    background: '#fff',
                    color: '#001f3a',
                    border: 'none',
                    padding: '6px 12px',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <ChevronLeft size={16} /> Prev
                </button>
                <span style={{ color: '#ddd', alignSelf: 'center', fontSize: '14px' }}>
                  {lightboxIdx + 1} / {lightboxList.length}
                </span>
                <button
                  type="button"
                  onClick={() => setLightboxIdx((lightboxIdx + 1) % lightboxList.length)}
                  style={{
                    background: '#fff',
                    color: '#001f3a',
                    border: 'none',
                    padding: '6px 12px',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  Next <ChevronRight size={16} />
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}

import React from 'react'

export function AdminLogo() {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '10px',
        padding: '18px 24px',
        borderRadius: '8px',
        background: '#142c4d',
        color: '#ffffff',
        textAlign: 'center',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <img
          src="/api/media/file/logo.png"
          alt="Sri Sankara Arts and Science College"
          style={{
            height: '58px',
            width: 'auto',
            background: '#142c4d',
            borderRadius: '6px',
            padding: '4px 10px',
          }}
        />
        <img
          src="/api/media/file/naac-img.png"
          alt="NAAC"
          style={{ height: '42px', width: 'auto' }}
        />
      </div>
      <div style={{ fontWeight: 700, fontSize: '14px', letterSpacing: '0.4px' }}>
        SRI SANKARA ARTS AND SCIENCE COLLEGE (AUTONOMOUS)
      </div>
      <div style={{ fontSize: '11px', opacity: 0.9 }}>
        Website Content Management Portal — Enathur, Kanchipuram
      </div>
    </div>
  )
}

export function AdminIcon() {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '28px',
        height: '28px',
        borderRadius: '4px',
        background: '#142c4d',
        padding: '2px',
      }}
    >
      <img
        src="/api/media/file/logo.png"
        alt="Sankara CMS"
        style={{ width: '24px', height: '24px', objectFit: 'cover', objectPosition: 'left center', borderRadius: '50%' }}
      />
    </span>
  )
}

export function AdminNavHeader() {
  return (
    <div className="sankara-nav-brand">
      <div className="sankara-nav-brand-top">
        <img
          src="/api/media/file/logo.png"
          alt="College Crest"
          style={{ width: '100%', height: '32px', objectFit: 'contain', objectPosition: 'left center' }}
        />
      </div>
      <div className="sankara-nav-brand-actions">
        <a href="/admin">Dashboard</a>
      </div>
    </div>
  )
}

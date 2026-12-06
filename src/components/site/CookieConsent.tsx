'use client'
import Link from 'next/link'
import { useEffect, useState } from 'react'

export type Consent = { v: number; statistics: boolean; marketing: boolean; ts: string }
const KEY = 'cx_consent'
const EVT = 'cx-consent'

export function readConsent(version: number): Consent | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const c = JSON.parse(raw) as Consent
    return c.v === version ? c : null
  } catch {
    return null
  }
}

function saveConsent(c: Consent) {
  localStorage.setItem(KEY, JSON.stringify(c))
  // Nachweis-Cookie (nur Auswahl, keine Personendaten), 12 Monate
  document.cookie = `${KEY}=${c.v}.${+c.statistics}${+c.marketing}; Max-Age=${60 * 60 * 24 * 365}; Path=/; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`
  window.dispatchEvent(new CustomEvent(EVT, { detail: c }))
}

export function CookieSettingsButton() {
  return (
    <button type="button" className="linkish" onClick={() => window.dispatchEvent(new Event('cx-open-consent'))}>
      Cookie-Einstellungen
    </button>
  )
}

/**
 * Cookie-Banner nach revDSG/DSGVO: «Alle akzeptieren» und «Nur notwendige» gleichwertig,
 * Kategorien einzeln wählbar, keine vorangekreuzten Häkchen, jederzeit widerrufbar.
 */
export function CookieConsent({ version, text, hasStats, hasMarketing }: { version: number; text: string; hasStats: boolean; hasMarketing: boolean }) {
  const [open, setOpen] = useState(false)
  const [details, setDetails] = useState(false)
  const [stats, setStats] = useState(false)
  const [mkt, setMkt] = useState(false)

  useEffect(() => {
    const c = readConsent(version)
    if (c) {
      setStats(c.statistics)
      setMkt(c.marketing)
    } else if (hasStats || hasMarketing) setOpen(true)
    const reopen = () => {
      const cur = readConsent(version)
      setStats(!!cur?.statistics)
      setMkt(!!cur?.marketing)
      setDetails(true)
      setOpen(true)
    }
    addEventListener('cx-open-consent', reopen)
    return () => removeEventListener('cx-open-consent', reopen)
  }, [version, hasStats, hasMarketing])

  if (!open) return null
  const done = (statistics: boolean, marketing: boolean) => {
    saveConsent({ v: version, statistics, marketing, ts: new Date().toISOString() })
    setOpen(false)
  }

  return (
    <div className="cc" role="dialog" aria-modal="false" aria-labelledby="cc-t" aria-describedby="cc-d">
      <div className="cc-box brackets">
        <h2 id="cc-t">Cookies & Privatsphäre</h2>
        <p id="cc-d">
          {text} <Link href="/datenschutz">Datenschutzerklärung</Link> · <Link href="/cookies">Cookie-Richtlinie</Link>
        </p>
        {details && (
          <div className="cc-cats">
            <label className="cc-cat">
              <input type="checkbox" checked disabled /> <span><strong>Notwendig</strong> Betrieb der Seite, Speicherung deiner Cookie-Wahl. Immer aktiv.</span>
            </label>
            <label className="cc-cat">
              <input type="checkbox" checked={stats} onChange={(e) => setStats(e.target.checked)} disabled={!hasStats} />{' '}
              <span><strong>Statistik</strong> Google Analytics 4: anonymisierte Nutzungsstatistik, damit wir die Seite verbessern können.{!hasStats && ' (derzeit nicht im Einsatz)'}</span>
            </label>
            <label className="cc-cat">
              <input type="checkbox" checked={mkt} onChange={(e) => setMkt(e.target.checked)} disabled={!hasMarketing} />{' '}
              <span><strong>Marketing</strong> Meta- und TikTok-Pixel: Messung von Ticketkampagnen und passende Werbung auf Social Media.{!hasMarketing && ' (derzeit nicht im Einsatz)'}</span>
            </label>
          </div>
        )}
        <div className="cc-actions">
          <button type="button" className="btn" onClick={() => done(false, false)}>Nur notwendige</button>
          {details ? (
            <button type="button" className="btn" onClick={() => done(stats, mkt)}>Auswahl speichern</button>
          ) : (
            <button type="button" className="btn" onClick={() => setDetails(true)}>Einstellungen</button>
          )}
          <button type="button" className="btn btn-ink" onClick={() => done(true, true)}>Alle akzeptieren</button>
        </div>
      </div>
    </div>
  )
}

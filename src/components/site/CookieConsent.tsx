'use client'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { CONSENT_TEXT } from '../../lib/cookieText'
import { afterPreloader } from '../../lib/preloader'

/**
 * Gespeicherte Wahl. `exp` (ISO, neu) = Ablauf der Einwilligung nach 12 Monaten.
 * Ältere Einträge ohne `exp` laufen 12 Monate nach `ts` ab.
 */
export type Consent = { v: number; statistics: boolean; marketing: boolean; ts: string; exp?: string }
const KEY = 'cx_consent'
const EVT = 'cx-consent'
const YEAR = 365 * 24 * 3600 * 1000

/** Gültige Einwilligung oder null (keine, andere Version oder abgelaufen). Schnittstelle zu Tracking.tsx. */
export function readConsent(version: number): Consent | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const c = JSON.parse(raw) as Consent
    if (c.v !== version) return null
    // Gleiche Regel wie Tracking.tsx: höchstens 12 Monate ab Zeitpunkt der Wahl (und nie über `exp` hinaus)
    const ts = Date.parse(c.ts)
    const exp = Math.min(ts + YEAR, c.exp ? Date.parse(c.exp) : Infinity)
    if (!Number.isFinite(ts) || !Number.isFinite(exp) || exp < Date.now()) return null
    return c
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

/** Der eine Einstieg zum Ändern/Widerrufen (Footer und Seite /cookies). */
export function CookieSettingsButton({ className = 'linkish', children = 'Cookie-Einstellungen' }: { className?: string; children?: React.ReactNode }) {
  return (
    <button type="button" className={className} aria-haspopup="dialog" onClick={(e) => window.dispatchEvent(new CustomEvent('cx-open-consent', { detail: e.currentTarget }))}>
      {children}
    </button>
  )
}

type Props = { version: number; text: string; hasStats: boolean; hasMarketing: boolean; marketingTools?: string[] }

/**
 * Cookie-Banner nach revDSG/FMG und DSGVO: drei gleichwertige Knöpfe, keine Vorauswahl, Kategorien einzeln,
 * Wahl gilt 12 Monate. Erscheint nur, wenn Tracking eingerichtet ist.
 * Escape: Das erste Banner ist nicht modal und entscheidet nie per Escape (Ablehnen bewusst per Knopf; sonst würde
 * Escape im Menü oder Flyer-Dialog still «Nur notwendige» speichern). Das wieder geöffnete Fenster schliesst Escape,
 * die bestehende Wahl bleibt, aber nur wenn der Fokus im Fenster liegt.
 */
export function CookieConsent({ version, text, hasStats, hasMarketing, marketingTools }: Props) {
  const [open, setOpen] = useState(false)
  const [mounted, setMounted] = useState(false) // bleibt für den Abgang noch im DOM
  const [details, setDetails] = useState(false)
  const [reopened, setReopened] = useState(false)
  const [stats, setStats] = useState(false)
  const [mkt, setMkt] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLElement | null>(null)
  const active = hasStats || hasMarketing

  useEffect(() => {
    const c = readConsent(version)
    let wait = () => {}
    if (c) { setStats(c.statistics); setMkt(c.marketing) }
    // Erst nach dem Preloader (erster Besuch, rund 1 s): sonst läge das Banner unsichtbar darunter
    else if (active) wait = afterPreloader(() => { setMounted(true); setOpen(true) })
    const reopen = (e: Event) => {
      trigger.current = ((e as CustomEvent).detail as HTMLElement) || (document.activeElement as HTMLElement)
      const cur = readConsent(version)
      setStats(!!cur?.statistics)
      setMkt(!!cur?.marketing)
      setDetails(true)
      setReopened(!!cur)
      setMounted(true)
      setOpen(true)
    }
    addEventListener('cx-open-consent', reopen)
    return () => { wait(); removeEventListener('cx-open-consent', reopen) }
  }, [version, active])

  const close = useCallback(() => {
    setOpen(false)
    const t = trigger.current
    trigger.current = null
    if (t && document.contains(t)) t.focus()
  }, [])

  const done = useCallback((statistics: boolean, marketing: boolean) => {
    const now = Date.now()
    saveConsent({ v: version, statistics, marketing, ts: new Date(now).toISOString(), exp: new Date(now + YEAR).toISOString() })
    close()
  }, [version, close])

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('cc-open', open)
    if (!open) return
    // Fokus ins Banner (Tastatur, Screenreader), ohne die Seite zu verschieben
    requestAnimationFrame(() => box.current?.querySelector<HTMLElement>(details ? 'input:not([disabled]), button' : '#cc-t')?.focus({ preventScroll: true }))
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !reopened || e.defaultPrevented) return
      const a = document.activeElement
      if (a && a !== document.body && !box.current?.contains(a)) return // Escape gehört einem Menü oder Dialog
      close() // bestehende Wahl bleibt
    }
    addEventListener('keydown', key)
    return () => { removeEventListener('keydown', key); root.classList.remove('cc-open') }
  }, [open, details, reopened, close])

  if (!open && !mounted) return null
  const mk = marketingTools?.length ? marketingTools.join(', ') : 'Meta-Pixel, TikTok-Pixel'

  return (
    <div className={`cc${open ? ' on' : ''}`} role="dialog" aria-modal="false" aria-labelledby="cc-t" aria-describedby="cc-d">
      <div className="cc-box" ref={box} onTransitionEnd={(e) => { if (e.target === e.currentTarget && e.propertyName === 'opacity' && !open) setMounted(false) }}>
        <h2 id="cc-t" tabIndex={-1}>Cookies & Privatsphäre</h2>
        <p id="cc-d">
          {text || CONSENT_TEXT}{' '}
          <span className="cc-links"><Link href="/cookies">Cookie-Richtlinie</Link> <Link href="/datenschutz">Datenschutzerklärung</Link></span>
        </p>
        {details && (
          <div className="cc-cats">
            <label className="cc-cat">
              <input type="checkbox" checked disabled />
              <span><strong>Notwendig</strong> Damit die Seite funktioniert und deine Cookie-Wahl gespeichert bleibt. Kein Tracking. Immer aktiv.</span>
            </label>
            <label className="cc-cat">
              <input type="checkbox" checked={stats} onChange={(e) => setStats(e.target.checked)} disabled={!hasStats} />
              <span><strong>Statistik</strong> Google Analytics 4: Wir sehen, welche Seiten und Events gefragt sind und wie oft Ticket-Buttons geklickt werden. Google erhält dafür eine pseudonyme Kennung deines Browsers; Daten können in die USA gehen.{!hasStats && ' (derzeit nicht im Einsatz)'}</span>
            </label>
            <label className="cc-cat">
              <input type="checkbox" checked={mkt} onChange={(e) => setMkt(e.target.checked)} disabled={!hasMarketing} />
              <span><strong>Marketing</strong> {mk}: Wir messen, ob unsere Werbung zu Ticketklicks führt, und können dir auf diesen Plattformen Werbung für unsere Events zeigen. Dabei können Daten an Meta und Google in die USA und bei TikTok auch nach China gehen.{!hasMarketing && ' (derzeit nicht im Einsatz)'}</span>
            </label>
          </div>
        )}
        {/* Drei gleichwertige Knöpfe: gleiche Grösse, gleiche Optik (keine Lenkung zu «Alle akzeptieren») */}
        <div className="cc-actions">
          <button type="button" className="btn" onClick={() => done(false, false)}>Nur notwendige</button>
          {details ? (
            <button type="button" className="btn" onClick={() => done(stats, mkt)}>Auswahl speichern</button>
          ) : (
            <button type="button" className="btn" onClick={() => setDetails(true)}>Einstellungen</button>
          )}
          <button type="button" className="btn" onClick={() => done(true, true)}>Alle akzeptieren</button>
        </div>
      </div>
    </div>
  )
}

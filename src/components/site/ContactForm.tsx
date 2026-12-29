'use client'
import Link from 'next/link'
import { useRef, useState } from 'react'

const TYPES = [
  ['production', 'Eventproduktion'],
  ['brand', 'Brand Experience'],
  ['booking', 'Artist Booking'],
  ['venue', 'Venue / Location'],
  ['press', 'Presse'],
  ['jobs', 'Job / Crew'],
  ['other', 'Anderes'],
]

export function ContactForm() {
  const [state, setState] = useState<'idle' | 'busy' | 'ok' | 'err'>('idle')
  const [msg, setMsg] = useState('')
  const okRef = useRef<HTMLParagraphElement>(null)
  const errRef = useRef<HTMLParagraphElement>(null)
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (state === 'busy') return
    setState('busy')
    const fd = new FormData(e.currentTarget)
    const body = Object.fromEntries(fd.entries())
    try {
      const r = await fetch('/forms/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(j.error || 'Fehler')
      setState('ok')
      window.dispatchEvent(new CustomEvent('cx-track', { detail: { name: 'contact_request', type: String(body.type || '') } }))
      setMsg(j.message)
      // Das lange Formular ist weg, die Seite kürzer: Bestätigung ins Bild holen und fokussieren (Screenreader, Tastatur)
      requestAnimationFrame(() => { okRef.current?.focus({ preventScroll: true }); okRef.current?.scrollIntoView({ block: 'center' }) })
    } catch (err) {
      setState('err')
      const m = (err as Error).message
      setMsg(m && m !== 'Failed to fetch' ? m : 'Keine Verbindung. Bitte prüfe dein Internet und versuch es nochmals.')
      requestAnimationFrame(() => errRef.current?.scrollIntoView({ block: 'nearest' }))
    }
  }
  if (state === 'ok') return <p className="form-ok big-ok" role="status" tabIndex={-1} ref={okRef}>{msg}</p>
  return (
    <form className="cf" method="post" action="/forms/contact" onSubmit={submit}>
      <fieldset className="cf-types">
        <legend>Worum geht es?</legend>
        {TYPES.map(([v, l], i) => (
          <label key={v} className="chip">
            <input type="radio" name="type" value={v} defaultChecked={i === 0} /> <span>{l}</span>
          </label>
        ))}
      </fieldset>
      <div className="cf-grid">
        <label>Name*<input name="name" required autoComplete="name" /></label>
        <label>Firma<input name="company" autoComplete="organization" /></label>
        <label>E-Mail*<input name="email" type="email" required autoComplete="email" /></label>
        <label>Telefon<input name="phone" type="tel" autoComplete="tel" /></label>
        <label>Datum<input name="eventDate" placeholder="z. B. 14.03.2027" /></label>
        <label>Gäste<input name="guests" inputMode="numeric" placeholder="z. B. 800" /></label>
        <label>Budget<input name="budget" placeholder="z. B. CHF 20–30k" /></label>
      </div>
      <label className="cf-msg">Nachricht*<textarea name="message" required minLength={10} rows={6} placeholder="Erzähl uns von deinem Vorhaben: Ort, Idee, Publikum." /></label>
      <input className="hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <button className="btn btn-ink btn-lg cf-send" type="submit" aria-disabled={state === 'busy' || undefined} data-busy={state === 'busy' || undefined}><span className="btn-l">Anfrage senden</span></button>
      {/* unter dem Knopf, damit er beim Fehler nicht wegrutscht */}
      {state === 'err' && <p className="form-err" role="alert" ref={errRef}>{msg}</p>}
      <p className="cf-note">Wir verwenden deine Angaben, um deine Anfrage zu beantworten. Mehr dazu in der <Link href="/datenschutz">Datenschutzerklärung</Link>.</p>
    </form>
  )
}

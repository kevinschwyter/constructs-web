'use client'
import Link from 'next/link'
import { useState } from 'react'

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
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setState('busy')
    const fd = new FormData(e.currentTarget)
    const body = Object.fromEntries(fd.entries())
    try {
      const r = await fetch('/forms/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const j = await r.json()
      if (!r.ok) throw new Error(j.error || 'Fehler')
      setState('ok')
      window.dispatchEvent(new CustomEvent('cx-track', { detail: { name: 'contact_request', type: String(body.type || '') } }))
      setMsg(j.message)
    } catch (err) {
      setState('err')
      setMsg((err as Error).message)
    }
  }
  if (state === 'ok') return <p className="form-ok big-ok" role="status">{msg}</p>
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
      {state === 'err' && <p className="form-err" role="alert">{msg}</p>}
      <button className="btn btn-ink btn-lg cf-send" type="submit" disabled={state === 'busy'}>{state === 'busy' ? 'Sende …' : 'Anfrage senden'}</button>
      <p className="cf-note">Wir verwenden deine Angaben, um deine Anfrage zu beantworten. Mehr dazu in der <Link href="/datenschutz">Datenschutzerklärung</Link>.</p>
    </form>
  )
}

'use client'
import Link from 'next/link'
import { useId, useRef, useState } from 'react'
import { CONSENT_PARTS } from '../../lib/newsletter/consent'

type State = 'idle' | 'busy' | 'ok' | 'err'

/**
 * Anmeldung zum (einzigen) CONSTRUCTS Newsletter, Single-Opt-in: Häkchen setzen + Absenden = angemeldet.
 * Funktioniert auch ohne JavaScript (klassischer POST mit Weiterleitung auf /newsletter/angemeldet bzw. /newsletter/fehler).
 * Zustände für das Styling: form[data-state="idle|busy|err"], .form-ok (Erfolg), .form-err (Fehler).
 */
export function NewsletterForm({ source }: { source: string }) {
  const uid = useId()
  const [state, setState] = useState<State>('idle')
  const [msg, setMsg] = useState('')
  const [h, setH] = useState(0) // Höhe des Formulars: Die Bestätigung belegt denselben Platz, der Footer springt nicht
  const okRef = useRef<HTMLDivElement>(null)
  const mailRef = useRef<HTMLInputElement>(null)
  const errRef = useRef<HTMLParagraphElement>(null)
  const id = (k: string) => `nl-${k}-${uid.replace(/[^a-zA-Z0-9_-]/g, '')}`

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (state === 'busy') return
    const form = e.currentTarget
    const fd = new FormData(form)
    setState('busy')
    setMsg('')
    try {
      const r = await fetch('/forms/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: fd.get('email'),
          firstName: fd.get('firstName'),
          consent: fd.get('consent') === 'on',
          website: fd.get('website'),
          source,
          // Zeit seit dem Laden der Seite (ms): Bots, die sofort absenden, werden still verworfen (route.ts)
          elapsed: Math.round(performance.now()),
        }),
      })
      const j = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(j.error || 'Die Anmeldung hat nicht geklappt. Bitte versuch es nochmals.')
      setH(form.offsetHeight)
      setMsg(j.message)
      setState('ok')
      // Für Analytics (nur nach Cookie-Zustimmung, siehe Tracking.tsx); keine Personendaten
      window.dispatchEvent(new CustomEvent('cx-track', { detail: { name: 'newsletter_signup', source } }))
      requestAnimationFrame(() => okRef.current?.focus())
    } catch (err) {
      const m = (err as Error).message
      setMsg(m && m !== 'Failed to fetch' ? m : 'Keine Verbindung. Bitte prüfe dein Internet und versuch es nochmals.')
      setState('err')
      // Die Meldung steht unter dem Häkchen und kann knapp unter dem Bildrand liegen
      requestAnimationFrame(() => { mailRef.current?.focus(); errRef.current?.scrollIntoView({ block: 'nearest' }) })
    }
  }

  if (state === 'ok')
    return (
      <div className="nl-done" style={{ minHeight: h }}>
        <div className="form-ok" role="status" tabIndex={-1} ref={okRef}>
          {msg}
        </div>
      </div>
    )

  const busy = state === 'busy'
  return (
    <form className="nl" action="/forms/newsletter" method="post" onSubmit={submit} data-state={state} aria-busy={busy} aria-label="Newsletter-Anmeldung">
      <input type="hidden" name="source" value={source} />
      <div className="nl-row">
        <label className="sr" htmlFor={id('mail')}>E-Mail-Adresse</label>
        <input
          ref={mailRef}
          id={id('mail')}
          name="email"
          type="email"
          required
          maxLength={200}
          placeholder="deine@email.ch"
          autoComplete="email"
          inputMode="email"
          enterKeyHint="send"
          spellCheck={false}
          aria-invalid={state === 'err' || undefined}
          aria-describedby={state === 'err' ? id('err') : undefined}
        />
        <label className="sr" htmlFor={id('name')}>Vorname (optional)</label>
        <input id={id('name')} name="firstName" type="text" maxLength={60} placeholder="Vorname (optional)" autoComplete="given-name" />
        <button className="btn btn-ink" type="submit" aria-disabled={busy || undefined} data-busy={busy || undefined}><span className="btn-l">Anmelden</span></button>
      </div>
      <div className="hp" aria-hidden="true">
        <label htmlFor={id('web')}>Bitte leer lassen</label>
        <input id={id('web')} name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <label className="consent" htmlFor={id('consent')}>
        <input id={id('consent')} type="checkbox" name="consent" required />{' '}
        <span>
          {CONSENT_PARTS.before}
          <Link href="/datenschutz" target="_blank">{CONSENT_PARTS.link}</Link>
          {CONSENT_PARTS.after}
        </span>
      </label>
      <p className="form-err" ref={errRef} id={id('err')} role="alert" aria-live="assertive" hidden={state !== 'err'}>{state === 'err' ? msg : ''}</p>
    </form>
  )
}

'use client'
import Link from 'next/link'
import { useState } from 'react'

export function NewsletterForm({ labels, source }: { labels: { id: number | string; name: string }[]; source: string }) {
  const [state, setState] = useState<'idle' | 'busy' | 'ok' | 'err'>('idle')
  const [msg, setMsg] = useState('')
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setState('busy')
    const fd = new FormData(e.currentTarget)
    const body = {
      email: fd.get('email'),
      firstName: fd.get('firstName'),
      interests: fd.getAll('interests'),
      consent: fd.get('consent') === 'on',
      website: fd.get('website'),
      source,
    }
    try {
      const r = await fetch('/forms/newsletter', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      const j = await r.json()
      if (!r.ok) throw new Error(j.error || 'Fehler')
      setState('ok')
      setMsg(j.message)
    } catch (err) {
      setState('err')
      setMsg((err as Error).message || 'Anmeldung fehlgeschlagen. Versuch es nochmals.')
    }
  }
  if (state === 'ok') return <p className="form-ok" role="status">{msg}</p>
  return (
    <form className="nl" onSubmit={submit} noValidate={false}>
      <div className="nl-row">
        <label className="sr" htmlFor={`nl-mail-${source}`}>E-Mail</label>
        <input id={`nl-mail-${source}`} name="email" type="email" required placeholder="deine@email.ch" autoComplete="email" />
        <label className="sr" htmlFor={`nl-name-${source}`}>Vorname</label>
        <input id={`nl-name-${source}`} name="firstName" type="text" placeholder="Vorname (optional)" autoComplete="given-name" />
        <button className="btn btn-ink" type="submit" disabled={state === 'busy'}>{state === 'busy' ? 'Sende …' : 'Anmelden'}</button>
      </div>
      {labels.length > 0 && (
        <fieldset className="nl-int">
          <legend>Was interessiert dich?</legend>
          {labels.map((l) => (
            <label key={l.id} className="chip">
              <input type="checkbox" name="interests" value={String(l.id)} /> <span>{l.name}</span>
            </label>
          ))}
        </fieldset>
      )}
      <input className="hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <label className="consent">
        <input type="checkbox" name="consent" required />{' '}
        <span>Ich möchte Event-News per E-Mail erhalten und habe die <Link href="/datenschutz">Datenschutzerklärung</Link> gelesen. Abmeldung jederzeit per Link im Mail.</span>
      </label>
      {state === 'err' && <p className="form-err" role="alert">{msg}</p>}
    </form>
  )
}

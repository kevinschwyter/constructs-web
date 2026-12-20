'use client'
import { useAllFormFields, useAuth, useDocumentInfo, useFormModified } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'

type Counts = { queued: number; sending: number; sent: number; failed: number; skipped: number; total: number }
type Versand = {
  status: 'draft' | 'sending' | 'paused' | 'sent' | 'partial' | 'failed'
  running: boolean
  interrupted: boolean
  startedAt?: string | null
  finishedAt?: string | null
  lastError?: string | null
  sentBy?: string | null
  counts: Counts
  failures: { email: string; error: string }[]
  smtp: boolean
  active: number
}
type Info = { smtp: boolean; active: number; me: string; canSend?: boolean }

const API = '/api/newsletters'
const fmt = (d?: string | null) =>
  d ? new Date(d).toLocaleString('de-CH', { timeZone: 'Europe/Zurich', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''
const n = (x: number) => x.toLocaleString('de-CH')

const STATUS: Record<Versand['status'], { label: string; tone: 'neutral' | 'busy' | 'ok' | 'warn' | 'err' }> = {
  draft: { label: 'Entwurf', tone: 'neutral' },
  sending: { label: 'Wird gesendet', tone: 'busy' },
  paused: { label: 'Pausiert', tone: 'warn' },
  sent: { label: 'Gesendet', tone: 'ok' },
  partial: { label: 'Gesendet, mit Fehlern', tone: 'warn' },
  failed: { label: 'Fehlgeschlagen', tone: 'err' },
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const r = await fetch(url, { credentials: 'include', ...init, headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) } })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(j.error || j.errors?.[0]?.message || `Fehler ${r.status}`)
  return j as T
}

export function NewsletterPanel() {
  const { id } = useDocumentInfo()
  const [fields] = useAllFormFields()
  const modified = useFormModified()
  const router = useRouter()
  // Versand an alle, Anhalten und Fortsetzen nur für Admins (der Server prüft das ebenfalls)
  const { user } = useAuth<{ role?: string }>()
  const isAdmin = user?.role === 'admin'

  const data = useMemo(() => {
    const v = (k: string) => fields?.[k]?.value
    const ev = v('events')
    return {
      id: id ?? null,
      subject: (v('subject') as string) || '',
      preheader: (v('preheader') as string) || '',
      intro: (v('intro') as string) || '',
      textTitle: (v('textTitle') as string) || '',
      text: (v('text') as string) || '',
      ctaLabel: (v('ctaLabel') as string) || '',
      ctaUrl: (v('ctaUrl') as string) || '',
      events: Array.isArray(ev) ? ev.map((e) => (e && typeof e === 'object' ? ((e as { value?: unknown; id?: unknown }).value ?? (e as { id?: unknown }).id) : e)) : [],
    }
  }, [fields, id])
  const dataKey = JSON.stringify(data)

  const [info, setInfo] = useState<Info | null>(null)
  const [versand, setVersand] = useState<Versand | null>(null)
  const [html, setHtml] = useState('')
  const [warnings, setWarnings] = useState<string[]>([])
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop')
  const [big, setBig] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState<'' | 'test' | 'send' | 'stop'>('')
  const [msg, setMsg] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null)

  // Infos (SMTP, Anzahl Abonnenten)
  useEffect(() => {
    call<Info>(`${API}/info`).then(setInfo).catch(() => setInfo(null))
  }, [])

  // Versandstatus laden und während des Versands regelmässig aktualisieren
  const loadVersand = useCallback(async () => {
    if (!id) return
    try {
      setVersand(await call<Versand>(`${API}/${id}/versand`))
    } catch {
      /* still */
    }
  }, [id])
  useEffect(() => {
    loadVersand()
  }, [loadVersand, modified])
  const live = versand?.status === 'sending' && !versand.interrupted
  const wasLive = useRef(false)
  useEffect(() => {
    if (!live) {
      if (wasLive.current) {
        setMsg(null) // «Versand läuft …» ist erledigt, der Status zeigt das Ergebnis
        router.refresh()
      }
      wasLive.current = false
      return
    }
    wasLive.current = true
    const t = setInterval(loadVersand, 2000)
    return () => clearInterval(t)
  }, [live, loadVersand, router])

  // Live-Vorschau (verzögert, damit nicht jeder Tastendruck rendert)
  useEffect(() => {
    const ctrl = new AbortController()
    const t = setTimeout(async () => {
      try {
        const r = await call<{ html: string; warnings: string[] }>(`${API}/vorschau`, { method: 'POST', body: dataKey, signal: ctrl.signal })
        setHtml(r.html)
        setWarnings(r.warnings || [])
      } catch {
        /* Vorschau bleibt beim letzten Stand */
      }
    }, 450)
    return () => {
      clearTimeout(t)
      ctrl.abort()
    }
  }, [dataKey])

  const smtp = versand?.smtp ?? info?.smtp ?? true
  const active = versand?.active ?? info?.active ?? 0
  const status = versand?.status || 'draft'
  const canStart = status === 'draft' || status === 'paused' || (status === 'sending' && versand?.interrupted) || status === 'failed'
  const resume = status !== 'draft' && !!versand?.startedAt
  const empty = !data.subject.trim() || !(data.events.length || data.intro.trim() || data.text.trim())

  async function sendTest() {
    if (!id) return
    setBusy('test')
    setMsg(null)
    try {
      const r = await call<{ message: string }>(`${API}/${id}/testmail`, { method: 'POST', body: dataKey })
      setMsg({ tone: 'ok', text: r.message })
    } catch (e) {
      setMsg({ tone: 'err', text: (e as Error).message })
    } finally {
      setBusy('')
    }
  }
  async function sendAll() {
    if (!id) return
    setBusy('send')
    setMsg(null)
    try {
      const r = await call<{ recipients: number }>(`${API}/${id}/senden`, { method: 'POST', body: '{}' })
      setMsg({ tone: 'ok', text: `Versand an ${n(r.recipients)} Empfänger läuft. Du kannst das Fenster schliessen, der Server sendet weiter.` })
      setConfirm(false)
      await loadVersand()
      router.refresh()
    } catch (e) {
      setMsg({ tone: 'err', text: (e as Error).message })
      setConfirm(false)
    } finally {
      setBusy('')
    }
  }
  async function stop() {
    if (!id) return
    setBusy('stop')
    try {
      await call(`${API}/${id}/anhalten`, { method: 'POST', body: '{}' })
      await loadVersand()
    } catch (e) {
      setMsg({ tone: 'err', text: (e as Error).message })
    } finally {
      setBusy('')
    }
  }

  const c = versand?.counts
  const done = c ? c.sent + c.failed + c.skipped : 0
  const pct = c && c.total ? Math.round((done / c.total) * 100) : 0
  const st = STATUS[status]
  const label = status === 'sending' && versand?.interrupted ? 'Unterbrochen' : st.label
  const tone = status === 'sending' && versand?.interrupted ? 'warn' : st.tone

  return (
    <div className="nlp">
      <style>{CSS}</style>

      <div className="nlp-head">
        <span className="nlp-h">Versand</span>
        <span className={`nlp-pill nlp-${tone}`}>{label}</span>
      </div>

      {!smtp && (
        <div className="nlp-box nlp-box-warn" role="status">
          <strong>Mailversand ist noch nicht eingerichtet.</strong>
          <p>Du kannst Ausgaben vorbereiten und die Vorschau ansehen. Senden geht erst, wenn der Mailserver (SMTP) hinterlegt ist. Das richtet die Technik einmalig ein.</p>
        </div>
      )}

      {!id && <p className="nlp-muted">Speichere die Ausgabe einmal, dann kannst du eine Testmail schicken und versenden.</p>}

      {id && status === 'draft' && (
        <>
          <p className="nlp-muted">
            {n(active)} bestätigte{active === 1 ? 'r' : ''} Abonnent{active === 1 ? '' : 'en'}
            {info?.me ? <> · Testmail geht an {info.me}</> : null}
          </p>
          <div className="nlp-actions">
            <button type="button" className="nlp-btn" onClick={sendTest} disabled={!smtp || !!busy || empty}>
              {busy === 'test' ? 'Sende …' : 'Testmail an mich senden'}
            </button>
            <button type="button" className="nlp-btn nlp-btn-primary" onClick={() => { setMsg(null); setConfirm(true) }} disabled={!isAdmin || !smtp || !!busy || modified || empty || active === 0} aria-describedby={isAdmin ? undefined : 'nlp-admin-only'}>
              An alle senden
            </button>
          </div>
          {!isAdmin && <p className="nlp-hint" id="nlp-admin-only">Nur Admins können an alle senden. Testmail und Entwürfe gehen auch mit deinem Zugang.</p>}
          {modified && <p className="nlp-hint">Ungespeicherte Änderungen: Zum Senden an alle zuerst speichern. Die Testmail nimmt den aktuellen Stand.</p>}
          {!modified && empty && <p className="nlp-hint">Betreff und mindestens ein Event oder eine Einleitung fehlen noch.</p>}
          {!modified && !empty && active === 0 && smtp && <p className="nlp-hint">Noch keine bestätigten Abonnenten.</p>}
        </>
      )}

      {id && status !== 'draft' && c && (
        <div className="nlp-progress">
          <div className="nlp-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Fortschritt">
            <span style={{ width: `${pct}%` }} />
          </div>
          <dl className="nlp-stats">
            <div><dt>Zugestellt</dt><dd>{n(c.sent)}</dd></div>
            <div><dt>Offen</dt><dd>{n(c.queued + c.sending)}</dd></div>
            <div><dt>Fehler</dt><dd>{n(c.failed)}</dd></div>
            {c.skipped > 0 && <div><dt>Abgemeldet</dt><dd>{n(c.skipped)}</dd></div>}
          </dl>
          <p className="nlp-muted">
            {status === 'sending' && !versand?.interrupted && <>Läuft im Hintergrund, auch wenn du das Fenster schliesst. Gestartet {fmt(versand?.startedAt)}.</>}
            {status === 'sending' && versand?.interrupted && <>Der Versand wurde unterbrochen (z. B. Server-Neustart). Bereits Gesendetes geht nicht doppelt raus.</>}
            {status === 'paused' && <>Angehalten. Bereits Gesendetes geht beim Fortsetzen nicht doppelt raus.</>}
            {(status === 'sent' || status === 'partial') && <>Verschickt am {fmt(versand?.finishedAt)}{versand?.sentBy ? ` von ${versand.sentBy}` : ''}.</>}
            {status === 'failed' && <>Keine Mail konnte zugestellt werden.</>}
          </p>
          {versand?.lastError && status !== 'sent' && <p className="nlp-err">{versand.lastError}</p>}
          <div className="nlp-actions">
            {live && isAdmin && (
              <button type="button" className="nlp-btn" onClick={stop} disabled={!!busy}>
                {busy === 'stop' ? 'Halte an …' : 'Versand anhalten'}
              </button>
            )}
            {canStart && isAdmin && (
              <button type="button" className="nlp-btn nlp-btn-primary" onClick={sendAll} disabled={!smtp || !!busy}>
                {busy === 'send' ? 'Starte …' : status === 'failed' ? 'Erneut versuchen' : 'Versand fortsetzen'}
              </button>
            )}
          </div>
          {!isAdmin && (live || canStart) && <p className="nlp-hint">Nur Admins können den Versand anhalten oder fortsetzen.</p>}
          {!isAdmin && c.failed > 0 && <p className="nlp-hint">Die Adressen mit Fehler sehen nur Admins.</p>}
          {versand?.failures?.length ? (
            <details className="nlp-fail">
              <summary>{n(c.failed)} Adresse{c.failed === 1 ? '' : 'n'} mit Fehler</summary>
              <ul>
                {versand.failures.map((f) => (
                  <li key={f.email}><strong>{f.email}</strong><span>{f.error}</span></li>
                ))}
              </ul>
            </details>
          ) : null}
          <p className="nlp-hint">Der Inhalt ist gesperrt, weil die Ausgabe verschickt wird oder wurde. Für eine neue Ausgabe im Menü ⋮ oben rechts «Duplizieren» wählen.</p>
        </div>
      )}

      {msg && <p className={msg.tone === 'ok' ? 'nlp-ok' : 'nlp-err'} role={msg.tone === 'ok' ? 'status' : 'alert'}>{msg.text}</p>}

      <div className="nlp-head nlp-head-preview">
        <span className="nlp-h">Vorschau</span>
        <div className="nlp-seg" role="group" aria-label="Breite">
          <button type="button" aria-pressed={device === 'desktop'} onClick={() => setDevice('desktop')}>Desktop</button>
          <button type="button" aria-pressed={device === 'mobile'} onClick={() => setDevice('mobile')}>Handy</button>
        </div>
      </div>
      {warnings.map((w) => <p key={w} className="nlp-hint">{w}</p>)}
      <Preview html={html} width={device === 'desktop' ? 600 : 375} />
      <button type="button" className="nlp-link" onClick={() => setBig(true)} disabled={!html}>Gross anzeigen</button>

      {big && (
        <Overlay onClose={() => setBig(false)} label="Vorschau">
          <div className="nlp-big-head">
            <div className="nlp-seg" role="group" aria-label="Breite">
              <button type="button" aria-pressed={device === 'desktop'} onClick={() => setDevice('desktop')}>Desktop</button>
              <button type="button" aria-pressed={device === 'mobile'} onClick={() => setDevice('mobile')}>Handy</button>
            </div>
            <button type="button" className="nlp-btn" onClick={() => setBig(false)}>Schliessen</button>
          </div>
          <div className="nlp-big-body">
            <div className="nlp-inbox">
              <strong>{data.subject || 'Betreff'}</strong>
              <span>{data.preheader || 'Vorschautext'}</span>
            </div>
            <Preview html={html} width={device === 'desktop' ? 600 : 375} fixed />
          </div>
        </Overlay>
      )}

      {confirm && (
        <Overlay onClose={() => busy !== 'send' && setConfirm(false)} label="Versand bestätigen" small>
          <h2 className="nlp-dlg-title">An {n(active)} Abonnent{active === 1 ? '' : 'en'} senden?</h2>
          <p className="nlp-dlg-text">
            «{data.subject}» geht an alle {n(active)} bestätigten Adressen. Eine verschickte Mail lässt sich nicht zurückholen. Hast du die Testmail geprüft?
          </p>
          <div className="nlp-actions nlp-actions-end">
            <button type="button" className="nlp-btn" onClick={() => setConfirm(false)} disabled={busy === 'send'} autoFocus>Abbrechen</button>
            <button type="button" className="nlp-btn nlp-btn-primary" onClick={sendAll} disabled={busy === 'send'}>
              {busy === 'send' ? 'Starte …' : `Ja, an ${n(active)} senden`}
            </button>
          </div>
        </Overlay>
      )}
    </div>
  )
}

function Preview({ html, width, fixed }: { html: string; width: number; fixed?: boolean }) {
  const wrap = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLIFrameElement>(null)
  const [w, setW] = useState(0)
  const [h, setH] = useState(600)
  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const ro = new ResizeObserver(() => setW(el.clientWidth))
    ro.observe(el)
    setW(el.clientWidth)
    return () => ro.disconnect()
  }, [])
  const measure = useCallback(() => {
    const doc = frame.current?.contentDocument
    if (doc?.body) setH(Math.max(200, Math.ceil(doc.body.getBoundingClientRect().height)))
  }, [])
  const scale = fixed ? 1 : w ? Math.min(1, w / width) : 1
  return (
    <div ref={wrap} className="nlp-preview" style={{ height: html ? h * scale : 240 }}>
      {html ? (
        <iframe
          ref={frame}
          title="Vorschau der Mail"
          srcDoc={html}
          // keine Skripte; same-origin nur, um die Höhe zu messen
          sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
          onLoad={() => {
            measure()
            const imgs = frame.current?.contentDocument?.images
            if (imgs) Array.from(imgs).forEach((i) => i.addEventListener('load', measure))
          }}
          style={{ width, height: h, transform: `scale(${scale})`, transformOrigin: fixed ? 'top center' : 'top left', left: fixed ? `calc(50% - ${width / 2}px)` : 0 }}
        />
      ) : (
        <div className="nlp-empty">Vorschau wird geladen …</div>
      )}
    </div>
  )
}

function Overlay({ children, onClose, label, small }: { children: React.ReactNode; onClose: () => void; label: string; small?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', k)
    const o = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', k)
      document.body.style.overflow = o
    }
  }, [onClose])
  return (
    <div className="nlp-overlay" role="dialog" aria-modal="true" aria-label={label} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={small ? 'nlp-dlg' : 'nlp-sheet'}>{children}</div>
    </div>
  )
}

const CSS = `
.nlp{display:grid;gap:14px;margin-bottom:28px}
.nlp-head{display:flex;align-items:center;justify-content:space-between;gap:12px}
.nlp-head-preview{margin-top:14px;padding-top:20px;border-top:1px solid var(--theme-elevation-150)}
.nlp-h{font-size:13px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--theme-elevation-800)}
.nlp-pill{font-size:12px;font-weight:600;padding:4px 10px;border-radius:999px;background:var(--theme-elevation-100);color:var(--theme-text);white-space:nowrap}
.nlp-busy{background:var(--theme-text);color:var(--theme-bg)}
.nlp-ok{color:var(--theme-success-750,#1b7f3b)}
.nlp-pill.nlp-ok{background:var(--theme-success-100,#dff5e6);color:var(--theme-success-800,#14532d)}
.nlp-pill.nlp-warn{background:var(--theme-warning-100,#fff3cd);color:var(--theme-warning-800,#7a5300)}
.nlp-pill.nlp-err{background:var(--theme-error-100,#fde2e1);color:var(--theme-error-800,#8a1c13)}
.nlp-muted{margin:0;color:var(--theme-elevation-600);font-size:13px;line-height:1.5}
.nlp-hint{margin:0;font-size:13px;line-height:1.5;color:var(--theme-elevation-700);background:var(--theme-elevation-50);border:1px solid var(--theme-elevation-150);border-radius:8px;padding:8px 10px}
p.nlp-ok,p.nlp-err{margin:0;font-size:13px;line-height:1.5;padding:8px 10px;border-radius:8px}
p.nlp-ok{background:var(--theme-success-50,#effaf2)}
p.nlp-err{color:var(--theme-error-750,#a3261b);background:var(--theme-error-50,#fdf0ef)}
.nlp-box{border-radius:10px;padding:12px 14px;font-size:13px;line-height:1.5}
.nlp-box p{margin:6px 0 0}
.nlp-box-warn{background:var(--theme-warning-50,#fffaeb);border:1px solid var(--theme-warning-200,#f5d47a)}
.nlp-actions{display:flex;flex-wrap:wrap;gap:8px}
.nlp-actions-end{justify-content:flex-end}
.nlp-btn{appearance:none;border:1px solid var(--theme-elevation-250);background:var(--theme-elevation-0);color:var(--theme-text);border-radius:999px;padding:9px 16px;font:inherit;font-size:13px;font-weight:600;cursor:pointer;line-height:1.2;transition:background .15s,border-color .15s,opacity .15s}
.nlp-btn:hover:not(:disabled){border-color:var(--theme-text)}
.nlp-btn:focus-visible,.nlp-seg button:focus-visible,.nlp-link:focus-visible{outline:2px solid var(--theme-text);outline-offset:2px}
.nlp-btn:disabled{opacity:.45;cursor:not-allowed}
.nlp-btn-primary{background:var(--theme-text);color:var(--theme-bg);border-color:var(--theme-text)}
.nlp-btn-primary:hover:not(:disabled){opacity:.88}
.nlp-progress{display:grid;gap:10px}
.nlp-bar{height:6px;border-radius:99px;background:var(--theme-elevation-100);overflow:hidden}
.nlp-bar span{display:block;height:100%;background:var(--theme-text);transition:width .6s ease}
.nlp-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(70px,1fr));gap:8px;margin:0}
.nlp-stats div{background:var(--theme-elevation-50);border-radius:8px;padding:8px 10px}
.nlp-stats dt{font-size:11px;color:var(--theme-elevation-600);text-transform:uppercase;letter-spacing:.06em}
.nlp-stats dd{margin:2px 0 0;font-size:20px;font-weight:700;font-variant-numeric:tabular-nums}
.nlp-fail{font-size:13px}
.nlp-fail summary{cursor:pointer;font-weight:600}
.nlp-fail ul{list-style:none;padding:0;margin:8px 0 0;display:grid;gap:6px}
.nlp-fail li{display:grid;gap:2px;padding:6px 0;border-top:1px solid var(--theme-elevation-100);word-break:break-word}
.nlp-fail li span{color:var(--theme-elevation-600)}
.nlp-seg{display:inline-flex;background:var(--theme-elevation-100);border-radius:999px;padding:3px}
.nlp-seg button{appearance:none;border:0;background:transparent;color:var(--theme-elevation-700);font:inherit;font-size:12px;font-weight:600;padding:5px 12px;border-radius:999px;cursor:pointer}
.nlp-seg button[aria-pressed=true]{background:var(--theme-elevation-0);color:var(--theme-text);box-shadow:0 1px 3px rgba(0,0,0,.18)}
.nlp-preview{position:relative;overflow:hidden;border-radius:10px;background:#000;border:1px solid var(--theme-elevation-150)}
.nlp-preview iframe{position:absolute;top:0;border:0;background:#000;display:block}
.nlp-empty{display:grid;place-items:center;height:100%;color:#888;font-size:13px}
.nlp-link{appearance:none;border:0;background:none;padding:0;font:inherit;font-size:13px;text-decoration:underline;color:var(--theme-text);cursor:pointer;justify-self:start}
.nlp-overlay{position:fixed;inset:0;z-index:10000;background:rgba(0,0,0,.6);backdrop-filter:blur(4px);display:grid;place-items:center;padding:16px}
.nlp-sheet{background:var(--theme-bg);border-radius:16px;width:min(760px,100%);height:min(94vh,100%);display:flex;flex-direction:column;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.4)}
.nlp-big-head{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 16px;border-bottom:1px solid var(--theme-elevation-150)}
.nlp-big-body{overflow:auto;padding:16px;background:var(--theme-elevation-50);flex:1}
.nlp-big-body .nlp-preview{max-width:100%;overflow:visible;border:0;background:transparent}
.nlp-inbox{display:grid;gap:2px;max-width:600px;margin:0 auto 14px;padding:12px 14px;border-radius:10px;background:var(--theme-elevation-0);border:1px solid var(--theme-elevation-150);font-size:14px}
.nlp-inbox span{color:var(--theme-elevation-600);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nlp-dlg{background:var(--theme-bg);border-radius:16px;width:min(460px,100%);padding:24px;box-shadow:0 30px 80px rgba(0,0,0,.4)}
.nlp-dlg-title{font-size:22px;line-height:1.25;margin:0 0 10px}
.nlp-dlg-text{margin:0 0 20px;color:var(--theme-elevation-700);line-height:1.55}
`

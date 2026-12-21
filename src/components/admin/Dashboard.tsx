import type { Payload, TypedUser } from 'payload'
import React from 'react'
import { TICKET_STATUS } from '../../collections/Events'
import { upcomingWhere } from '../../lib/eventTime'

type Props = { payload: Payload; user?: TypedUser | null }

const klicks = (n: number) => `${n} ${n === 1 ? 'Klick' : 'Klicks'}`

const fmt = (d: string) =>
  new Date(d).toLocaleDateString('de-CH', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Zurich' })

const greeting = () => {
  // formatToParts: format() liefert in de-CH «05 Uhr» (Number() wäre NaN, dann hiess es immer «Guten Abend»)
  const h = Number(new Intl.DateTimeFormat('de-CH', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Europe/Zurich' }).formatToParts(new Date()).find((x) => x.type === 'hour')?.value)
  return h < 11 ? 'Guten Morgen' : h < 18 ? 'Hallo' : 'Guten Abend'
}

const statusTone: Record<string, string> = { onsale: 'green', few: 'amber', soldout: 'red', soon: 'blue', door: 'grey', free: 'green', postponed: 'amber', cancelled: 'red' }

/** Startseite des OS: was ansteht, was fehlt, was neu ist. */
export async function Dashboard({ payload, user }: Props) {
  const isAdminUser = user?.role === 'admin'
  const draft = { _status: { equals: 'draft' } } as const
  const [settings, upcoming, newInq, subs, links, draftEvents, draftPages, draftProjects] = await Promise.all([
    payload.findGlobal({ slug: 'settings', depth: 0 }),
    payload.find({ collection: 'events', where: upcomingWhere(), sort: 'startDate', limit: 6, depth: 0, draft: true }),
    payload.find({ collection: 'inquiries', where: { status: { equals: 'new' } }, sort: '-createdAt', limit: 3, depth: 0 }),
    payload.count({ collection: 'subscribers' }),
    payload.find({ collection: 'links', sort: '-clicks', limit: 3, depth: 0 }),
    payload.count({ collection: 'events', where: draft }),
    payload.count({ collection: 'pages', where: draft }),
    payload.count({ collection: 'projects', where: draft }),
  ])
  const drafts = draftEvents.totalDocs + draftPages.totalDocs + draftProjects.totalDocs
  const clicksOf = (e: (typeof upcoming.docs)[number]) => (e.ticketLinks || []).reduce((a, t) => a + (t.clicks || 0), 0)
  const ticketClicks = upcoming.docs.reduce((s, e) => s + clicksOf(e), 0)
  const firstName = String(user?.name || '').split(' ')[0]

  return (
    <div className="cx-dash">
      <header className="cx-dash__head">
        <h2>
          {greeting()}
          {firstName ? `, ${firstName}` : ''}
        </h2>
        <p className="cx-muted">Alles, was du im OS speicherst und veröffentlichst, ist nach wenigen Sekunden auf constructs.ch sichtbar.</p>
      </header>

      {isAdminUser && !settings.legalReviewed && (
        <a href="/os/globals/settings" className="cx-card cx-card--warn">
          <strong>Rechtstexte noch nicht geprüft.</strong> Impressum, Datenschutz, AGB und Cookie-Richtlinie sind Entwürfe. Nach der Prüfung durch eine Fachperson unter Einstellungen → Rechtliches abhaken.
        </a>
      )}

      <nav className="cx-dash__actions" aria-label="Schnellaktionen">
        <a href="/os/collections/events/create" className="cx-card cx-card--primary">
          <strong>+ Neues Event</strong>
          <span>Titel, Datum, Ticketlink, fertig</span>
        </a>
        <a href="/os/collections/inquiries?where[status][equals]=new" className="cx-card">
          <span className="cx-num">{newInq.totalDocs}</span>
          <span>{newInq.totalDocs === 1 ? 'neue Anfrage' : 'neue Anfragen'}</span>
        </a>
        {/* Abonnentenliste nur für Admins (Personendaten); Redaktion sieht nur die Zahl */}
        {isAdminUser ? (
          <a href="/os/collections/subscribers" className="cx-card">
            <span className="cx-num">{subs.totalDocs}</span>
            <span>{subs.totalDocs === 1 ? 'Newsletter-Abonnent' : 'Newsletter-Abonnenten'}</span>
          </a>
        ) : (
          <div className="cx-card">
            <span className="cx-num">{subs.totalDocs}</span>
            <span>{subs.totalDocs === 1 ? 'Newsletter-Abonnent' : 'Newsletter-Abonnenten'}</span>
          </div>
        )}
        <a href="/os/collections/newsletters/create" className="cx-card">
          <strong>+ Newsletter schreiben</strong>
          <span>Events wählen, Testmail, senden</span>
        </a>
        <div className="cx-card">
          <span className="cx-num">{ticketClicks}</span>
          <span>Ticket-Klicks, kommende Events</span>
        </div>
        {drafts > 0 && (
          <a href={`/os/collections/${draftEvents.totalDocs ? 'events' : draftPages.totalDocs ? 'pages' : 'projects'}?where[_status][equals]=draft`} className="cx-card">
            <span className="cx-num">{drafts}</span>
            <span>{drafts === 1 ? 'Entwurf, noch nicht veröffentlicht' : 'Entwürfe, noch nicht veröffentlicht'}</span>
          </a>
        )}
      </nav>

      <div className="cx-dash__grid">
        <section className="cx-card">
          <div className="cx-card__title">
            <strong>Nächste Events</strong>
            <a href="/os/collections/events">Alle Events</a>
          </div>
          {upcoming.docs.length === 0 && <p className="cx-muted">Keine kommenden Events. Leg das nächste an.</p>}
          <ul className="cx-list">
            {upcoming.docs.map((e) => {
              const warn = [
                e._status === 'draft' && 'Entwurf',
                !e.flyer && 'kein Flyer',
                !(e.ticketLinks || []).length && !['free', 'door', 'cancelled', 'soon'].includes(String(e.ticketStatus)) && 'kein Ticketlink',
              ].filter(Boolean)
              const status = TICKET_STATUS.find((s) => s.value === e.ticketStatus)
              return (
                <li key={e.id}>
                  <a href={`/os/collections/events/${e.id}`}>
                    <span className="cx-list__main">
                      <span className="cx-muted">{fmt(e.startDate)}</span> {e.title}
                    </span>
                    <span className="cx-list__meta">
                      {status && <span className={`cx-pill cx-pill--${statusTone[status.value] || 'grey'}`}>{status.label}</span>}
                      {warn.map((w) => (
                        <span key={String(w)} className="cx-pill cx-pill--amber">
                          {w}
                        </span>
                      ))}
                      <span className="cx-muted">{klicks(clicksOf(e))}</span>
                    </span>
                  </a>
                </li>
              )
            })}
          </ul>
        </section>

        <section className="cx-card">
          <div className="cx-card__title">
            <strong>Neue Anfragen</strong>
            <a href="/os/collections/inquiries">Alle Anfragen</a>
          </div>
          {newInq.docs.length === 0 && <p className="cx-muted">Keine neuen Anfragen. Alles erledigt.</p>}
          <ul className="cx-list">
            {newInq.docs.map((q) => (
              <li key={q.id}>
                <a href={`/os/collections/inquiries/${q.id}`}>
                  <span className="cx-list__main">
                    {q.name}
                    {q.company ? ` · ${q.company}` : ''}
                  </span>
                  <span className="cx-list__meta cx-muted">{fmt(q.createdAt)}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section className="cx-card">
          <div className="cx-card__title">
            <strong>Smart Links</strong>
            <a href="/os/collections/links/create">+ Neuer Link</a>
          </div>
          <ul className="cx-list">
            {links.docs.map((l) => (
              <li key={l.id}>
                <a href={`/os/collections/links/${l.id}`}>
                  <span className="cx-list__main">/go/{l.slug}</span>
                  <span className="cx-list__meta cx-muted">{klicks(l.clicks || 0)}</span>
                </a>
              </li>
            ))}
          </ul>
          <p className="cx-muted cx-small">
            Exporte (Excel/CSV): {isAdminUser && <><a href="/api/export/subscribers">Newsletter-Abonnenten</a> · </>}
            <a href="/api/export/inquiries">Anfragen</a>
          </p>
        </section>
      </div>
    </div>
  )
}

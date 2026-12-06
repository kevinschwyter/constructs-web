import type { Payload } from 'payload'
import React from 'react'

type Props = { payload: Payload }

const card: React.CSSProperties = {
  border: '1px solid var(--theme-elevation-150)',
  borderRadius: 14,
  padding: '18px 20px',
  background: 'var(--theme-elevation-50)',
  textDecoration: 'none',
  color: 'inherit',
  display: 'block',
}

export async function Dashboard({ payload }: Props) {
  const now = new Date().toISOString()
  const settings = await payload.findGlobal({ slug: 'settings', depth: 0 })
  const [upcoming, newInq, subs, links] = await Promise.all([
    payload.find({ collection: 'events', where: { startDate: { greater_than: now } }, sort: 'startDate', limit: 5, depth: 1, draft: true }),
    payload.count({ collection: 'inquiries', where: { status: { equals: 'new' } } }),
    payload.count({ collection: 'subscribers', where: { confirmed: { equals: true } } }),
    payload.find({ collection: 'links', sort: '-clicks', limit: 3, depth: 0 }),
  ])
  const ticketClicks = upcoming.docs.reduce(
    (s, e) => s + (e.ticketLinks || []).reduce((a, t) => a + (t.clicks || 0), 0),
    0,
  )
  const fmt = (d: string) => new Date(d).toLocaleDateString('de-CH', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Zurich' })

  return (
    <div style={{ marginBottom: 36 }}>
      <h2 style={{ margin: '0 0 6px', fontSize: 30, letterSpacing: '-.02em' }}>Willkommen im CONSTRUCTS OS</h2>
      <p style={{ margin: '0 0 22px', opacity: 0.7 }}>Hier pflegst du Events, Labels, Seiten, Bilder und alle Anfragen. Änderungen sind sofort live.</p>
      {!settings.legalReviewed && (
        <a href="/os/globals/settings" style={{ ...card, borderColor: '#d9a400', marginBottom: 14 }}>
          <strong>⚠ Rechtstexte noch nicht juristisch geprüft.</strong> Impressum, Datenschutz, AGB und Cookie-Richtlinie sind Entwürfe. Nach der Prüfung unter Einstellungen → Rechtliches abhaken.
        </a>
      )}
      {!settings.ga4Id && !settings.googleSiteVerification && (
        <a href="/os/globals/settings" style={{ ...card, marginBottom: 14 }}>
          <strong>Google noch nicht verbunden.</strong> GA4-ID, Search-Console-Code und Pixel-IDs unter Einstellungen eintragen, dann ist alles automatisch aktiv (mit Cookie-Einwilligung).
        </a>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 14, marginBottom: 22 }}>
        <a href="/os/collections/events/create" style={{ ...card, background: 'var(--theme-text)', color: 'var(--theme-bg)' }}>
          <strong style={{ fontSize: 18 }}>+ Neues Event</strong>
          <div style={{ opacity: 0.7, marginTop: 6 }}>mit Tickets, Line-up, Flyer</div>
        </a>
        <a href="/os/collections/inquiries?where[status][equals]=new" style={card}>
          <div style={{ fontSize: 34, fontWeight: 700 }}>{newInq.totalDocs}</div>
          <div style={{ opacity: 0.7 }}>neue Anfragen</div>
        </a>
        <a href="/os/collections/subscribers" style={card}>
          <div style={{ fontSize: 34, fontWeight: 700 }}>{subs.totalDocs}</div>
          <div style={{ opacity: 0.7 }}>Newsletter-Kontakte (bestätigt)</div>
        </a>
        <div style={card}>
          <div style={{ fontSize: 34, fontWeight: 700 }}>{ticketClicks}</div>
          <div style={{ opacity: 0.7 }}>Ticket-Klicks (kommende Events)</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))', gap: 14 }}>
        <div style={card}>
          <strong>Nächste Events</strong>
          {upcoming.docs.length === 0 && <p style={{ opacity: 0.7 }}>Keine kommenden Events. Leg das nächste an.</p>}
          <ul style={{ listStyle: 'none', padding: 0, margin: '10px 0 0' }}>
            {upcoming.docs.map((e) => (
              <li key={e.id} style={{ padding: '8px 0', borderTop: '1px solid var(--theme-elevation-100)', display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                <a href={`/os/collections/events/${e.id}`} style={{ color: 'inherit' }}>{fmt(e.startDate)} · {e.title}</a>
                <span style={{ opacity: 0.6, whiteSpace: 'nowrap' }}>{e._status === 'draft' ? 'Entwurf' : (e.ticketLinks?.length ? 'Tickets ✓' : 'kein Ticketlink')}</span>
              </li>
            ))}
          </ul>
        </div>
        <div style={card}>
          <strong>Top Smart Links</strong>
          <ul style={{ listStyle: 'none', padding: 0, margin: '10px 0 0' }}>
            {links.docs.map((l) => (
              <li key={l.id} style={{ padding: '8px 0', borderTop: '1px solid var(--theme-elevation-100)', display: 'flex', justifyContent: 'space-between' }}>
                <span>/go/{l.slug}</span><span style={{ opacity: 0.7 }}>{l.clicks || 0} Klicks</span>
              </li>
            ))}
          </ul>
          <p style={{ margin: '12px 0 0', opacity: 0.7, fontSize: 13 }}>
            Exporte: <a href="/api/export/subscribers">Newsletter (CSV)</a> · <a href="/api/export/inquiries">Anfragen (CSV)</a>
          </p>
        </div>
      </div>
    </div>
  )
}

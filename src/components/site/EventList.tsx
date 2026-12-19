import Link from 'next/link'
import type { Event, Label } from '../../payload-types'
import { fmtDayMonth, fmtTime, fmtWeekday, fmtYear, isVenue, mediaUrl } from '../../lib/format'
import { FlyerArt } from './FlyerArt'
import { Img } from './Img'
import { TicketButton } from './TicketButton'

const DAY = 864e5

/** «in 7 Tagen», «morgen», «heute» – nur für Events in den nächsten 30 Tagen. */
export function daysUntil(iso: string) {
  const zurich = (d: Date) => new Date(d.toLocaleString('en-US', { timeZone: 'Europe/Zurich' }))
  const a = zurich(new Date()); a.setHours(0, 0, 0, 0)
  const b = zurich(new Date(iso)); b.setHours(0, 0, 0, 0)
  return Math.round((b.getTime() - a.getTime()) / DAY)
}
export function soonLabel(iso: string) {
  const d = daysUntil(iso)
  if (d < 0 || d > 30) return null
  return d === 0 ? 'Heute' : d === 1 ? 'Morgen' : `In ${d} Tagen`
}

/**
 * Event-Karten nach dem untzig-Muster: Datumsblock · Flyer (oder gestaltetes Plakat) · Details mit Ticket-Button.
 * Die ganze Karte ist über den Titel-Link klickbar; der Ticket-Button liegt darüber und bleibt eigenständig.
 */
export function EventList({ events, empty, priority, highlight }: { events: Event[]; empty?: string; priority?: boolean; highlight?: boolean }) {
  if (!events.length) return <p className="empty">{empty || 'Neue Daten folgen bald. Trag dich für den Newsletter ein, dann erfährst du es zuerst.'}</p>
  return (
    <ol className="evs">
      {events.map((e, i) => {
        const label = typeof e.label === 'object' ? (e.label as Label) : null
        const v = isVenue(e.venue) ? e.venue : null
        const flyer = mediaUrl(e.flyer)
        const soon = soonLabel(e.startDate)
        const extra = (e.lineup || []).map((a) => a.name).join(' / ') || e.subtitle
        return (
          <li className="evc" key={e.id}>
            <time className="evc-date" dateTime={e.startDate}>
              <span className="evc-dm">{fmtDayMonth(e.startDate)}</span>
              <span className="evc-wd">{fmtWeekday(e.startDate)} {fmtYear(e.startDate)}</span>
              {soon && <span className="evc-soon">{soon}</span>}
            </time>
            <div className="evc-media">
              {flyer ? <Img media={e.flyer} className="evc-img" sizes="(max-width:700px) 120px, 240px" priority={priority && i === 0} /> : <FlyerArt word={label?.name || e.title} date={fmtDayMonth(e.startDate)} />}
            </div>
            <div className="evc-body">
              {(label || (highlight && e.featured)) && (
                <p className="evc-k">
                  {highlight && e.featured && <span className="evc-hl">Highlight</span>}
                  {label && <>{label.name}{label.genre ? <span> / {label.genre}</span> : null}</>}
                </p>
              )}
              <h3 className="evc-t"><Link href={`/events/${e.slug}`} className="evc-link">{e.title}</Link></h3>
              {extra && <p className="evc-x">{extra}</p>}
              <p className="evc-meta">
                {v && <span>{v.name}{v.secretLocation ? ', Location folgt' : v.city ? `, ${v.city}` : ''}</span>}
                <span>{fmtTime(e.startDate)}{e.endDate ? `–${fmtTime(e.endDate)}` : ''}{e.ageLimit ? ` · ${e.ageLimit}` : ''}</span>
              </p>
              <div className="evc-cta"><TicketButton event={e} /></div>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

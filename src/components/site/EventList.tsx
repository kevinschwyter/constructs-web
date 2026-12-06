import Link from 'next/link'
import type { Event, Label } from '../../payload-types'
import { fmtDayMonth, fmtTime, fmtWeekday, fmtYear, mediaUrl, venueLine } from '../../lib/format'
import { FlyerHover } from './FlyerHover'
import { TicketButton } from './TicketButton'

/** Event-Liste im Rave-Flyer-Stil: Datum gross, Name, Line-up, Venue, Ticket-Button. */
export function EventList({ events, empty }: { events: Event[]; empty?: string }) {
  if (!events.length) return <p className="empty">{empty || 'Neue Daten folgen bald. Melde dich für den Newsletter an, dann erfährst du es zuerst.'}</p>
  return (
    <FlyerHover>
      <ol className="list" aria-label="Events">
        {events.map((e) => {
          const label = typeof e.label === 'object' ? (e.label as Label) : null
          const flyer = mediaUrl(e.flyer, 'card')
          return (
            <li className="ev" key={e.id} data-flyer={flyer || undefined}>
              <time className="d" dateTime={e.startDate}>
                {fmtDayMonth(e.startDate)}<span className="y">{fmtYear(e.startDate).slice(2)}</span>
              </time>
              <div className="ev-main">
                <Link href={`/events/${e.slug}`} className="n">
                  {e.title}
                </Link>
                <span className="x">
                  {(e.lineup || []).map((a) => a.name).join(' / ') || e.subtitle}
                </span>
                <span className="v">
                  {fmtWeekday(e.startDate)} {fmtTime(e.startDate)}{e.endDate ? `–${fmtTime(e.endDate)}` : ''} · {venueLine(e.venue)}
                  {label ? ` · ${label.name}` : ''}
                </span>
              </div>
              <div className="ev-cta">
                <TicketButton event={e} />
              </div>
            </li>
          )
        })}
      </ol>
    </FlyerHover>
  )
}

import Link from 'next/link'
import type { Event } from '../../payload-types'
import { fmtDayMonth, venueLine } from '../../lib/format'

/** Laufband mit den nächsten Events (wie ein Club-Display). */
export function Ticker({ events }: { events: Event[] }) {
  if (!events.length) return null
  const items = events.slice(0, 4)
  const row = (k: string) => (
    <div className="tk-row" aria-hidden={k !== 'a'} key={k}>
      {items.map((e) => (
        <Link key={`${k}${e.id}`} href={`/events/${e.slug}`} tabIndex={k === 'a' ? 0 : -1}>
          <b>{fmtDayMonth(e.startDate)}</b> {e.title} <i>{venueLine(e.venue)}</i> <span className="tk-star">✱</span>
        </Link>
      ))}
    </div>
  )
  return (
    <div className="ticker" role="region" aria-label="Nächste Events">
      <div className="tk-track">{['a', 'b', 'c'].map(row)}</div>
    </div>
  )
}

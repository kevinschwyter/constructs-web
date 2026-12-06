import Link from 'next/link'
import { EventList } from '../../../components/site/EventList'
import { JsonLd } from '../../../components/site/JsonLd'
import { fmtDate, venueLine } from '../../../lib/format'
import { buildMetadata } from '../../../lib/meta'
import { getPastEvents, getUpcomingEvents } from '../../../lib/payload'
import { breadcrumbSchema, eventSchema } from '../../../lib/schema'

export const generateMetadata = () =>
  buildMetadata({ title: 'Events & Tickets – Techno, Trance & Studi-Partys in Zürich', description: 'Alle kommenden Events von CONSTRUCTS: Impact Rave, Mode17, Sidequest und Students.zh. Datum, Line-up, Location und Tickets auf einen Blick.', path: '/events' })

export default async function EventsPage() {
  const [up, past] = await Promise.all([getUpcomingEvents(50), getPastEvents(40)])
  return (
    <section className="page wrap band">
      <div className="in">
        <h1>Events</h1>
        <EventList events={up} />
        {past.length > 0 && (
          <div className="archive">
            <h2 className="h-l">Archiv</h2>
            <ul className="arch">
              {past.map((e) => (
                <li key={e.id}>
                  <Link href={`/events/${e.slug}`}>
                    <span className="yr">{fmtDate(e.startDate)}</span>
                    <span className="arch-n">{e.title}</span>
                    <span className="muted">{venueLine(e.venue)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      {up.map((e) => <JsonLd key={e.id} data={eventSchema(e)} />)}
      <JsonLd data={breadcrumbSchema([{ name: 'Start', path: '/' }, { name: 'Events', path: '/events' }])} />
    </section>
  )
}

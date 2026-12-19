import Link from 'next/link'
import { EventList } from '../../../components/site/EventList'
import { JsonLd } from '../../../components/site/JsonLd'
import { fmtDate, venueLine } from '../../../lib/format'
import { buildMetadata } from '../../../lib/meta'
import { getPastEvents, getSettings, getUpcomingEvents } from '../../../lib/payload'
import { breadcrumbSchema, eventListSchema, eventSchema } from '../../../lib/schema'

export const generateMetadata = () =>
  buildMetadata({
    title: 'Events & Tickets – Hard Techno & Trance Zürich',
    description: 'Alle kommenden Raves von CONSTRUCTS in Zürich: Hard Techno mit Impact Rave, Trance und Bounce mit Mode17. Datum, Line-up, Location und Tickets.',
    path: '/events',
  })

export default async function EventsPage() {
  const [up, past] = await Promise.all([getUpcomingEvents(50), getPastEvents(40)])
  const s = await getSettings() // für JSON-LD (gecacht)
  return (
    <section className="page wrap band">
      <div className="in">
        <h1>Events</h1>
        <h2 className="sec-t">Demnächst</h2>
        <EventList events={up} priority />
        {past.length > 0 && (
          <div className="archive">
            <h2 className="sec-t">Archiv</h2>
            <ul className="arch">
              {past.map((e) => (
                <li key={e.id}>
                  <Link href={`/events/${e.slug}`}>
                    <time dateTime={e.startDate} className="yr">{fmtDate(e.startDate)}</time>
                    <span className="arch-n">{e.title}</span>
                    <span className="muted">{venueLine(e.venue)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      {up.map((e) => <JsonLd key={e.id} data={eventSchema(e, s)} />)}
      {up.length > 0 && <JsonLd data={eventListSchema(up, 'Kommende Events')} />}
      <JsonLd data={breadcrumbSchema([{ name: 'Start', path: '/' }, { name: 'Events', path: '/events' }])} />
    </section>
  )
}

import { draftMode } from 'next/headers'
import Link from 'next/link'
import { Blocks } from '../../components/site/Blocks'
import { EventList } from '../../components/site/EventList'
import { Logo3D } from '../../components/site/Logo3D'
import { Ticker } from '../../components/site/Ticker'
import { FitSide } from '../../components/site/FitSide'
import { JsonLd } from '../../components/site/JsonLd'
import { buildMetadata } from '../../lib/meta'
import { eventListSchema } from '../../lib/schema'
import { getHome, getLabels, getSettings, getUpcomingEvents } from '../../lib/payload'
import { LivePreviewListener } from '../../components/site/LivePreviewListener'

export async function generateMetadata() {
  const s = await getSettings()
  return buildMetadata({ title: `${s.siteName || 'CONSTRUCTS'} – Eventagentur & Techno-Raves in Zürich`, description: s.description, path: '/', absoluteTitle: true })
}

export default async function HomePage() {
  const [home, events, labels] = await Promise.all([getHome(), getUpcomingEvents(8), getLabels()])
  const { isEnabled: draft } = await draftMode()
  return (
    <>
      {draft && <LivePreviewListener />}
      <section className="hero wrap">
        <Logo3D />
        <div className="hero-copy">
          <p className="kicker">{home.kicker}</p>
          <h1 className="hero-h">{home.headline}</h1>
        </div>
      </section>

      <Ticker events={events} />

      <section className="wrap band" aria-labelledby="up-h">
        <div className="in up">
          <FitSide id="up-h" text="Upcoming" />
          <div data-fit-target>
            <EventList events={events.slice(0, 6)} />
            {events.length > 0 && <p className="more"><Link href="/events" className="ulink">Alle Events & Archiv</Link></p>}
          </div>
        </div>
      </section>

      <section className="wrap band pt0" aria-labelledby="lab-h">
        <div className="in">
          <div className="sec-h">
            <h2 id="lab-h">{home.labelsTitle}</h2>
            <p>{home.labelsText}</p>
          </div>
          <div className="labels">
            {labels.map((l, i) => (
              <Link key={l.id} href={`/labels/${l.slug}`} className="lab">
                <span className="lab-i">{String(i + 1).padStart(2, '0')}</span>
                <h3>{l.name}</h3>
                <p>{l.tagline}</p>
                <span className="lab-g">{l.genre}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {home.services && home.services.length > 0 && (
        <section className="wrap band pt0" aria-labelledby="svc-h">
          <div className="in">
            <div className="sec-h">
              <h2 id="svc-h">Für Brands & Venues</h2>
              <p>Wir bauen die ganze Nacht: Konzept, Artists, Bühne, Licht, Bar und Crew. Oder genau den Teil, den du brauchst.</p>
            </div>
            <div className="rows">
              {home.services.map((s) => (
                <div className="row" key={s.id}><h3>{s.title}</h3><p>{s.text}</p></div>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="wrap band pt0">
        <div className="in big">
          <Link href="/ueber-uns#team">Unser Team</Link>
          <Link href="/projekte">Projekte</Link>
          <Link href="/kontakt">Kontakt</Link>
        </div>
      </section>

      <Blocks blocks={home.extraBlocks} />
      {events.length > 0 && <JsonLd data={eventListSchema(events, 'Kommende Events von CONSTRUCTS')} />}
    </>
  )
}

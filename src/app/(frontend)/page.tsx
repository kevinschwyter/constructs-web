import { isDraft } from '../../lib/draft'
import Link from 'next/link'
import { Blocks } from '../../components/site/Blocks'
import { EventList } from '../../components/site/EventList'
import { Img } from '../../components/site/Img'
import { Logo3D } from '../../components/site/Logo3D'
import { PreloaderHero } from '../../components/site/Preloader'
import { JsonLd } from '../../components/site/JsonLd'
import { buildMetadata } from '../../lib/meta'
import { activeSince, eventListSchema } from '../../lib/schema'
import { fmtDayMonth, fmtYear, isVenue, mediaUrl } from '../../lib/format'
import { getHome, getLabels, getProjects, getSettings, getTeam, getUpcomingEvents } from '../../lib/payload'
import { LivePreviewListener } from '../../components/site/LivePreviewListener'

export async function generateMetadata() {
  const s = await getSettings()
  return buildMetadata({ title: `${s.siteName || 'CONSTRUCTS'} – Eventagentur & Techno-Raves in Zürich`, description: s.description, path: '/', absoluteTitle: true })
}

export default async function HomePage() {
  const [home, events, labels, projects, team, s] = await Promise.all([getHome(), getUpcomingEvents(12), getLabels(), getProjects(), getTeam(), getSettings()])
  const group = team.find((t) => Boolean(t.isGroupPhoto) || t.role === 'Gruppenbild')
  const draft = await isDraft()
  const since = activeSince(labels) || s.company?.foundingYear
  const labelNames = labels.map((l) => l.name)
  return (
    <>
      {draft && <LivePreviewListener />}
      <section className="hero wrap" aria-labelledby="hero-h">
        <div className="hero-pin">
        <Logo3D />
        <div className="hero-copy">
          {home.kicker && <p className="kicker">{home.kicker}</p>}
          <h1 className="hero-h" id="hero-h">{home.headline}</h1>
          <p className="hero-sub">
            CONSTRUCTS ist eine Eventagentur aus Zürich. {since ? `Seit ${since} veranstalten wir` : 'Wir veranstalten'} Hard-Techno-, Trance- und Bounce-Raves mit unseren Labels {labelNames.join(' und ')} und produzieren Events für Venues und Brands.
          </p>
        </div>
        </div>
      </section>
      <PreloaderHero />

      <section className="wrap band" aria-labelledby="up-h">
        <div className="in">
          <div className="sec-h">
            <h2 id="up-h">Nächste Events</h2>
            {events.length > 0 && <Link href="/events" className="ulink">Alle Events & Archiv</Link>}
          </div>
          {/* Hervorgehobenes Event (OS-Häkchen «Hervorheben») steht zuoberst, der Rest chronologisch */}
          <EventList events={[...events.filter((e) => e.featured), ...events.filter((e) => !e.featured)].slice(0, 4)} highlight />
        </div>
      </section>

      {labels.length > 0 && (
        <section className="wrap band pt0" aria-labelledby="lab-h">
          <div className="in">
            <div className="sec-h">
              <h2 id="lab-h">{home.labelsTitle || 'Unsere Labels'}</h2>
              {home.labelsText && <p>{home.labelsText}</p>}
            </div>
            <ul className="labs">
              {labels.map((l) => {
                const next = events.find((e) => (typeof e.label === 'object' ? e.label?.id : e.label) === l.id)
                const v = next && isVenue(next.venue) ? next.venue : null
                return (
                  <li key={l.id} className="lab">
                    <div className="lab-clip" aria-hidden="true">
                      {mediaUrl(l.heroImage) && <Img media={l.heroImage} className="lab-bg" sizes="(max-width:760px) 100vw, 50vw" />}
                      <span className="lab-word">{l.name}</span>
                    </div>
                    <div className="lab-body">
                      {l.genre && <p className="lab-g">{l.genre}</p>}
                      <h3><Link href={`/labels/${l.slug}`} className="lab-link">{l.name}</Link></h3>
                      {l.tagline && <p className="lab-t">{l.tagline}</p>}
                      <p className="lab-next">
                        {next ? <>Nächstes Datum: <strong>{fmtDayMonth(next.startDate)}{fmtYear(next.startDate)}</strong>{v ? `, ${v.name}` : ''}</> : 'Neue Daten folgen bald'}
                      </p>
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        </section>
      )}

      <section className="wrap band pt0" aria-labelledby="ag-h">
        <div className="in agency">
          <div>
            <h2 id="ag-h" className="h-l">Für Brands & Venues</h2>
            <p className="lead">Von der Idee bis zum letzten Track: Wir produzieren Events für Venues und Brands, komplett oder genau den Teil, den du brauchst.</p>
            <p className="agency-cta">
              <Link href="/kontakt" className="btn btn-ink btn-lg">Projekt anfragen</Link>
              <Link href="/ueber-uns#leistungen" className="btn btn-lg">Unsere Leistungen</Link>
            </p>
          </div>
          {projects.length > 0 && (
            <div>
              <h3 className="mini-h">Zuletzt produziert</h3>
              <ul className="proj-mini">
                {projects.slice(0, 4).map((p) => (
                  <li key={p.id}>
                    <Link href={`/projekte/${p.slug}`}>
                      <span className="pm-y">{p.dateLabel || (p.date ? fmtYear(p.date) : '')}</span>
                      <span className="pm-t">{p.title}</span>
                      <span className="pm-l">{p.location}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <p><Link href="/projekte" className="ulink">Alle Projekte</Link></p>
            </div>
          )}
        </div>
      </section>

      {group?.photo && mediaUrl(group.photo) && (
        <section className="crew" aria-labelledby="crew-h">
          <div className="crew-img"><Img media={group.photo} sizes="100vw" /></div>
          <div className="crew-copy wrap">
            <div className="in">
              <h2 id="crew-h" className="h-xl">Die Crew</h2>
              <p className="lead">Wir planen, buchen, bauen und betreiben alles selbst. {since ? `Seit ${since}, aus Zürich.` : 'Aus Zürich.'}</p>
              <Link href="/ueber-uns#team" className="btn">Team kennenlernen</Link>
            </div>
          </div>
        </section>
      )}

      <Blocks blocks={home.extraBlocks} />
      {events.length > 0 && <JsonLd data={eventListSchema(events, 'Kommende Events von CONSTRUCTS')} />}
    </>
  )
}

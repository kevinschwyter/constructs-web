import { Img } from '../../../components/site/Img'
import { buildMetadata } from '../../../lib/meta'
import { getHome, getLabels, getPartners, getSettings, getTeam } from '../../../lib/payload'
import { mediaUrl } from '../../../lib/format'
import { JsonLd } from '../../../components/site/JsonLd'
import { aboutPageSchema, activeSince, breadcrumbSchema } from '../../../lib/schema'
import Link from 'next/link'
import { isGroupPhoto } from '../../../lib/team'

export const generateMetadata = () =>
  buildMetadata({
    title: 'Über uns – Eventagentur in Zürich',
    description: 'CONSTRUCTS ist eine Zürcher Eventagentur für Raves, Clubnächte und Brand Experiences: Konzept, Artists, Bühne, Licht, Bar und Crew aus einer Hand.',
    path: '/ueber-uns',
  })

export default async function AboutPage() {
  const [home, team, partners, s, labels] = await Promise.all([getHome(), getTeam(), getPartners(), getSettings(), getLabels()])
  const since = activeSince(labels)
  const group = team.find(isGroupPhoto)
  const people = team.filter((t) => !isGroupPhoto(t) && (t.name || t.photo))
  return (
    <>
      <section className="page wrap band"><div className="in">
        <h1>Über uns</h1>
        <div className="two">
          <p className="lead">CONSTRUCTS ist eine Zürcher Agentur für Raves, Clubnächte und Brand Experiences. Wir bauen die ganze Nacht: Konzept, Artists, Bühne, Licht, Bar und Crew.</p>
          <div className="prose">
            <p>Was {since ? `${since} ` : ''}mit Hardtechno-Nächten in Zürich begann, ist heute eine Crew mit eigenen Labels, die Events für Venues und Brands produziert. Off-Locations, Club-Takeovers, eigene Lichtkonstruktionen und Brand Activations: Wir planen, buchen, bauen und betreiben alles inhouse.</p>
            <p>Du arbeitest für eine Brand oder ein Venue? Wir übernehmen die ganze Produktion oder genau die Teile, die du brauchst. <Link href="/kontakt" className="ulink">Projekt anfragen</Link></p>
          </div>
        </div>
        {home.services && home.services.length > 0 && (
          <section className="mt" id="leistungen" aria-labelledby="svc-h">
            <h2 id="svc-h" className="sec-t">Leistungen</h2>
            <ul className="svc">
              {home.services.map((x) => <li key={x.id}><h3>{x.title}</h3><p>{x.text}</p></li>)}
            </ul>
          </section>
        )}
      </div></section>

      <section className="wrap band pt0" id="team"><div className="in">
        <h2 className="sec-t">Team</h2>
        {group?.photo && <Img media={group.photo} className="grp" sizes="(max-width:1240px) 100vw, 1240px" />}
        <div className="people">
          {people.map((p) => (
            <figure key={p.id}>
              {mediaUrl(p.photo) && <Img media={p.photo} sizes="(max-width:640px) 50vw, 240px" />}
              {(p.name || p.role) && <figcaption><strong>{p.name}</strong>{p.role && <span>{p.role}</span>}</figcaption>}
            </figure>
          ))}
        </div>
      </div></section>

      <JsonLd data={aboutPageSchema(s, team)} />
      <JsonLd data={breadcrumbSchema([{ name: 'Start', path: '/' }, { name: 'Über uns', path: '/ueber-uns' }])} />
      <section className="wrap band pt0" id="partner"><div className="in">
        <h2 className="sec-t">Partner</h2>
        <p className="muted sec-p">Venues und Brands, mit denen wir Nächte gebaut haben.</p>
        <ul className="wall">
          {partners.map((p) => <li key={p.id}>{p.url ? <a href={p.url} target="_blank" rel="noopener noreferrer">{p.name}</a> : p.name}</li>)}
        </ul>
      </div></section>
    </>
  )
}

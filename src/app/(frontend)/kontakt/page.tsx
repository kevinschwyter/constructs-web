import { ContactForm } from '../../../components/site/ContactForm'
import { buildMetadata } from '../../../lib/meta'
import { getSettings } from '../../../lib/payload'
import { JsonLd } from '../../../components/site/JsonLd'
import { breadcrumbSchema, contactPageSchema } from '../../../lib/schema'

export const generateMetadata = () =>
  buildMetadata({
    title: 'Kontakt – Eventagentur Zürich anfragen',
    description: 'Eventproduktion, Brand Experience, Artist Booking oder Presse: Schreib CONSTRUCTS in Zürich an info@constructs.ch. Antwort innert einer Arbeitswoche.',
    path: '/kontakt',
  })

export default async function ContactPage() {
  const s = await getSettings()
  const c = s.company || {}
  return (
    <section className="page wrap band"><div className="in">
      <h1>Kontakt</h1>
      <div className="two">
        <div>
          <p className="lead">Bookings, Brand-Kollaborationen, Venues, Presse: ein Postfach, Antwort innert einer Arbeitswoche.</p>
          {c.email && <p className="mail-big"><a href={`mailto:${c.email}`}>{c.email}</a></p>}
          <address className="addr">{c.legalName}<br />{c.street}<br />{c.zip} {c.city}<br />Schweiz</address>
          <p className="muted">Wir arbeiten in Zürich und der ganzen Deutschschweiz. Artist- und Agenturanfragen: bitte Datum, Venue und Gagenrahmen angeben.</p>
          {s.googleBusinessUrl && <p><a className="ulink" href={s.googleBusinessUrl} target="_blank" rel="noopener noreferrer">Auf Google Maps ansehen</a>{s.googleReviewUrl && <> · <a className="ulink" href={s.googleReviewUrl} target="_blank" rel="noopener noreferrer">Bewertung abgeben</a></>}</p>}
        </div>
        <ContactForm />
      </div>
      <JsonLd data={contactPageSchema(s)} />
      <JsonLd data={breadcrumbSchema([{ name: 'Start', path: '/' }, { name: 'Kontakt', path: '/kontakt' }])} />
    </div></section>
  )
}

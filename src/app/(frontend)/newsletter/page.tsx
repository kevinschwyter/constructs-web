import { NewsletterForm } from '../../../components/site/NewsletterForm'
import { JsonLd } from '../../../components/site/JsonLd'
import { buildMetadata } from '../../../lib/meta'
import { breadcrumbSchema } from '../../../lib/schema'

export const generateMetadata = () =>
  buildMetadata({
    title: 'Newsletter – Raves in Zürich zuerst erfahren',
    description: 'Der CONSTRUCTS Newsletter: Line-ups, Vorverkauf und Off-Locations von Impact Rave und Mode17 zuerst im Postfach. Kostenlos, jederzeit abmeldbar.',
    path: '/newsletter',
  })

/** Eigene Seite für den Newsletter (z. B. für den Link in der Instagram-Bio). */
export default function NewsletterPage() {
  return (
    <>
      <section className="page wrap band">
        <div className="in">
          <p className="kicker">Newsletter</p>
          <h1>Nie wieder einen Rave verpassen.</h1>
          <p className="lead">Line-ups, Vorverkauf und Off-Locations von Impact Rave und Mode17 zuerst im Postfach. Kein Spam, jederzeit abmeldbar.</p>
        </div>
      </section>
      <section className="wrap band-s">
        <div className="in two">
          <div>
            <h2 className="h-m">So funktioniert’s</h2>
            <p className="muted">Adresse eintragen, Häkchen setzen, dann bekommst du ein Mail mit einem Bestätigungslink. Erst nach dem Klick darauf bist du angemeldet. In jedem Mail kannst du dich mit einem Klick wieder abmelden.</p>
          </div>
          <NewsletterForm source="newsletter-seite" />
        </div>
      </section>
      <JsonLd data={breadcrumbSchema([{ name: 'Start', path: '/' }, { name: 'Newsletter', path: '/newsletter' }])} />
    </>
  )
}

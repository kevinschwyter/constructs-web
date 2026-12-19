import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { EventList } from '../../../../components/site/EventList'
import { NewsletterForm } from '../../../../components/site/NewsletterForm'
import { CONFIRM_DAYS } from '../../../../lib/newsletter/consent'
import { getUpcomingEvents } from '../../../../lib/payload'

type Status = 'pruefen' | 'bestaetigen' | 'abmelden' | 'bestaetigt' | 'abgemeldet' | 'abgelaufen' | 'fehler'
type Props = { params: Promise<{ status: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }

const PAGES: Record<Status, { kicker: string; title: string; lead: string; note?: string; form?: string; events?: boolean }> = {
  pruefen: {
    kicker: 'Newsletter',
    title: 'Fast geschafft.',
    lead: 'Wir haben dir ein Mail geschickt. Bestätige deine Anmeldung über den Link darin.',
    note: `Kein Mail da? Schau im Spam- oder Werbe-Ordner nach. Der Link ist ${CONFIRM_DAYS} Tage gültig.`,
  },
  bestaetigen: {
    kicker: 'Newsletter',
    title: 'Ein Klick noch.',
    lead: 'Bestätige hier deine Anmeldung für die Event-News von CONSTRUCTS.',
  },
  abmelden: {
    kicker: 'Newsletter',
    title: 'Abmelden?',
    lead: 'Mit einem Klick meldest du dich von den Event-News ab. Wir löschen deine Adresse sofort.',
  },
  bestaetigt: {
    kicker: 'Newsletter',
    title: 'Du bist dabei.',
    lead: 'Deine Anmeldung ist bestätigt. Du erfährst als Erstes von neuen Daten, Line-ups und dem Vorverkauf.',
    note: 'In jeder Mail findest du unten einen Link, mit dem du dich jederzeit wieder abmelden kannst.',
    events: true,
  },
  abgemeldet: {
    kicker: 'Newsletter',
    title: 'Abgemeldet.',
    lead: 'Du bist abgemeldet und wir haben deine Adresse gelöscht.',
    form: 'Versehentlich abgemeldet? Hier kannst du dich wieder anmelden.',
  },
  abgelaufen: {
    kicker: 'Newsletter',
    title: 'Link abgelaufen.',
    lead: `Dieser Bestätigungslink ist nicht mehr gültig. Er gilt ${CONFIRM_DAYS} Tage, und nur der neuste Link zählt. Melde dich einfach nochmals an.`,
    form: 'Nochmals anmelden',
  },
  fehler: {
    kicker: 'Newsletter',
    title: 'Das hat nicht geklappt.',
    lead: 'Die Anmeldung konnte nicht abgeschlossen werden.',
    form: 'Nochmals versuchen',
  },
}

const REASONS: Record<string, string> = {
  email: 'Bitte gib eine gültige E-Mail-Adresse ein.',
  einwilligung: 'Bitte setze das Häkchen bei der Einwilligung, sonst dürfen wir dir keinen Newsletter schicken.',
  limit: 'Zu viele Versuche in kurzer Zeit. Bitte versuch es in ein paar Minuten nochmals.',
  mail: 'Die Bestätigungsmail konnte gerade nicht verschickt werden. Bitte versuch es später nochmals.',
  technik: 'Die Anmeldung ist gerade nicht möglich. Bitte versuch es später nochmals.',
}

export const dynamicParams = false
export const generateStaticParams = () => Object.keys(PAGES).map((status) => ({ status }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = PAGES[(await params).status as Status]
  return p ? { title: `${p.title.replace(/\.$/, '')} – Newsletter`, robots: { index: false, follow: false }, referrer: 'no-referrer' } : {}
}

export default async function NewsletterStatusPage({ params, searchParams }: Props) {
  const status = (await params).status as Status
  const p = PAGES[status]
  if (!p) notFound()
  let lead = p.lead
  if (status === 'fehler') {
    const g = (await searchParams).grund
    lead = REASONS[typeof g === 'string' ? g : ''] || p.lead
  }
  const events = p.events ? await getUpcomingEvents(4) : []
  const withToken = status === 'bestaetigen' || status === 'abmelden'
  const tRaw = withToken ? (await searchParams).t : undefined
  const token = typeof tRaw === 'string' && /^[A-Za-z0-9_-]{20,64}$/.test(tRaw) ? tRaw : null
  if (status === 'bestaetigen' && !token) redirect('/newsletter/abgelaufen')
  if (status === 'abmelden' && !token) redirect('/newsletter/abgemeldet')
  return (
    <>
      <section className="page wrap band">
        <div className="in">
          <p className="kicker">{p.kicker}</p>
          <h1>{p.title}</h1>
          <p className="lead" role="status">{lead}</p>
          {p.note && <p className="muted">{p.note}</p>}
          {token && (
            // Bestätigung per Button (POST): Mail-Scanner, die Links automatisch öffnen, bestätigen so nicht ungefragt
            <form action={status === 'abmelden' ? '/forms/newsletter/abmelden' : '/forms/newsletter/bestaetigen'} method="post" className="nl nl-action">
              <input type="hidden" name="t" value={token} />
              <div>
                <button className="btn btn-ink btn-lg" type="submit">{status === 'abmelden' ? 'Jetzt abmelden' : 'Anmeldung bestätigen'}</button>
              </div>
            </form>
          )}
          {status === 'fehler' && (
            <p className="muted">Klappt es weiterhin nicht? Schreib uns an <a href="mailto:info@constructs.ch">info@constructs.ch</a>.</p>
          )}
        </div>
      </section>
      {p.form && (
        <section className="wrap band-s">
          <div className="in two">
            <div><h2 className="h-m">{p.form}</h2></div>
            <NewsletterForm source={`newsletter-${status}`} />
          </div>
        </section>
      )}
      {p.events && events.length > 0 && (
        <section className="wrap band-s">
          <div className="in">
            <h2 className="h-l">Nächste Events</h2>
            <EventList events={events} />
            <p><Link className="btn" href="/events">Alle Events</Link></p>
          </div>
        </section>
      )}
    </>
  )
}

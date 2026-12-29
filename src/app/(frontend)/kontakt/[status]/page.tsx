import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

/** Rückmeldung für das Kontaktformular ohne JavaScript (klassischer Formular-POST, siehe /forms/contact). */
const PAGES = {
  danke: { title: 'Danke für deine Anfrage.', lead: 'Deine Anfrage ist bei uns. Wir melden uns innert einer Arbeitswoche.' },
  fehler: { title: 'Das hat nicht geklappt.', lead: 'Bitte gib Name, eine gültige E-Mail-Adresse und eine Nachricht mit mindestens 10 Zeichen an.' },
} as const
type Props = { params: Promise<{ status: string }> }

export const dynamicParams = false
export const generateStaticParams = () => Object.keys(PAGES).map((status) => ({ status }))
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = PAGES[(await params).status as keyof typeof PAGES]
  return p ? { title: `${p.title.replace(/\.$/, '')} – Kontakt`, robots: { index: false, follow: false } } : {}
}

export default async function KontaktStatus({ params }: Props) {
  const status = (await params).status as keyof typeof PAGES
  const p = PAGES[status]
  if (!p) notFound()
  return (
    <section className="page wrap band">
      <div className="in">
        <p className="kicker">Kontakt</p>
        <h1>{p.title}</h1>
        <p className="lead" role="status">{p.lead}</p>
        {status === 'fehler' && <p className="muted">Oder schreib uns direkt an <a href="mailto:info@constructs.ch">info@constructs.ch</a>.</p>}
        <p><Link className="btn btn-lg" href={status === 'fehler' ? '/kontakt' : '/'}>{status === 'fehler' ? 'Zurück zum Formular' : 'Zur Startseite'}</Link></p>
      </div>
    </section>
  )
}

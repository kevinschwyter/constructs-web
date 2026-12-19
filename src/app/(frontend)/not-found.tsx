import Link from 'next/link'
export default function NotFound() {
  return (
    <section className="page wrap band nf"><div className="in">
      <p className="nf-code" aria-hidden="true">404</p>
      <h1 className="h-xl">Seite nicht gefunden</h1>
      <p className="lead">Diese Seite gibt es nicht (mehr). Vielleicht war der Rave schon?</p>
      <p className="nf-cta"><Link href="/events" className="btn btn-ink btn-lg">Zu den Events</Link> <Link href="/" className="btn btn-lg">Zur Startseite</Link></p>
    </div></section>
  )
}

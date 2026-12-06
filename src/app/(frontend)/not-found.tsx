import Link from 'next/link'
export default function NotFound() {
  return (
    <section className="page wrap band"><div className="in">
      <h1>404</h1>
      <p className="lead">Diese Seite gibt es nicht (mehr). Vielleicht war der Rave schon?</p>
      <p><Link href="/events" className="btn btn-ink btn-lg">Zu den Events</Link> <Link href="/" className="btn btn-lg">Startseite</Link></p>
    </div></section>
  )
}

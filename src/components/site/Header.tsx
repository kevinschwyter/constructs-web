import Link from 'next/link'
import { ticketCta } from '../../lib/tickets'
import { getNavigation, getUpcomingEvents } from '../../lib/payload'
import { Mark } from './Mark'
import { MobileMenu } from './MobileMenu'
import { NavLinks } from './NavLinks'

export type NavItem = { label: string; href: string; children: { label: string; href: string }[] }

export async function Header() {
  const [nav, upcoming] = await Promise.all([getNavigation(), getUpcomingEvents(6)])
  const items: NavItem[] = (nav.main || []).map((i) => ({ label: i.label, href: i.href, children: (i.children || []).map((c) => ({ label: c.label, href: c.href })) }))
  // Kein doppeltes Ziel: Zeigt der CTA auf eine Seite, die schon in der Navigation steht (z. B. /events),
  // führt «Tickets» direkt zum nächsten Event mit Vorverkauf.
  let cta: { label: string; href: string } | null = nav.ctaHref ? { label: nav.ctaLabel || 'Tickets', href: nav.ctaHref } : null
  if (cta && items.some((i) => i.href === cta!.href)) {
    // Hervorgehobenes Event (OS: «Hervorheben») zuerst, sonst das nächste mit laufendem Vorverkauf
    const next = upcoming.find((e) => e.featured && ticketCta(e).state === 'buy') || upcoming.find((e) => ticketCta(e).state === 'buy')
    cta = next ? { label: cta.label, href: `/events/${next.slug}` } : null
  }
  return (
    <header className="site-header wrap">
      <div className="in hdr">
        <Link className="mark" href="/" aria-label="CONSTRUCTS Startseite">
          <Mark />
        </Link>
        <nav className="pill" aria-label="Hauptnavigation">
          <NavLinks items={items} />
          {cta && <Link href={cta.href} className="pill-cta">{cta.label}</Link>}
        </nav>
        <MobileMenu items={items} cta={cta} />
      </div>
    </header>
  )
}

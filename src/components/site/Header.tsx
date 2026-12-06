import Link from 'next/link'
import { getNavigation } from '../../lib/payload'
import { Mark } from './Mark'
import { MobileMenu } from './MobileMenu'
import { NavLinks } from './NavLinks'
import { SmartLink } from './SmartLink'

export async function Header() {
  const nav = await getNavigation()
  const items = (nav.main || []).map((i) => ({ label: i.label, href: i.href, children: (i.children || []).map((c) => ({ label: c.label, href: c.href })) }))
  return (
    <header className="site-header wrap">
      <div className="in hdr">
        <Link className="mark" href="/" aria-label="CONSTRUCTS Startseite">
          <Mark />
        </Link>
        <nav className="pill" aria-label="Hauptnavigation">
          <NavLinks items={items} />
          {nav.ctaHref && (
            <SmartLink href={nav.ctaHref} className="pill-cta">{nav.ctaLabel || 'Tickets'}</SmartLink>
          )}
        </nav>
        <MobileMenu items={items} cta={nav.ctaHref ? { label: nav.ctaLabel || 'Tickets', href: nav.ctaHref } : null} />
      </div>
    </header>
  )
}

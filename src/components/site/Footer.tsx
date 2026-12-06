import Link from 'next/link'
import { getFooterPages, getLabels, getSettings } from '../../lib/payload'
import { CookieSettingsButton } from './CookieConsent'
import { NewsletterForm } from './NewsletterForm'
import { SmartLink } from './SmartLink'

export async function Footer() {
  const [s, pages, labels] = await Promise.all([getSettings(), getFooterPages(), getLabels()])
  const c = s.company || {}
  return (
    <footer className="site-footer wrap band">
      <div className="in">
        <div className="foot-news">
          <div>
            <h2>Nie wieder einen Rave verpassen.</h2>
            <p>Line-ups, Vorverkauf und Off-Locations zuerst. Ein Mail pro Event, kein Spam.</p>
          </div>
          <NewsletterForm labels={labels.map((l) => ({ id: l.id, name: l.name }))} source="footer" />
        </div>
        <div className="foot">
          <div>
            <small>Entdecken</small>
            <nav aria-label="Footer">
              <Link href="/events">Events</Link>
              <Link href="/projekte">Projekte</Link>
              <Link href="/ueber-uns">Über uns</Link>
              <Link href="/kontakt">Kontakt</Link>
            </nav>
          </div>
          <div>
            <small>Labels</small>
            <nav aria-label="Labels">
              {labels.map((l) => (
                <Link key={l.id} href={`/labels/${l.slug}`}>{l.name}</Link>
              ))}
            </nav>
          </div>
          <div>
            <small>Kontakt</small>
            {c.email && <p><a href={`mailto:${c.email}`}>{c.email}</a></p>}
            {c.phone && <p><a href={`tel:${c.phone.replace(/\s/g, '')}`}>{c.phone}</a></p>}
            <address>
              {c.legalName}<br />{c.street}<br />{c.zip} {c.city}
            </address>
            <div className="soc">
              {(s.socials || []).map((x) => (
                <SmartLink key={x.url} href={x.url}>{x.label}</SmartLink>
              ))}
              {s.whatsappCommunity && <SmartLink href={s.whatsappCommunity}>WhatsApp Community</SmartLink>}
              {s.googleBusinessUrl && <SmartLink href={s.googleBusinessUrl}>Google</SmartLink>}
            </div>
          </div>
        </div>
        <div className="copy">
          <span>© {new Date().getFullYear()} {c.legalName || 'CONSTRUCTS GmbH'}</span>
          <nav aria-label="Rechtliches" className="legal-links">
            {pages.map((p) => (
              <Link key={p.id} href={`/${p.slug}`}>{p.title}</Link>
            ))}
            <CookieSettingsButton />
          </nav>
        </div>
      </div>
    </footer>
  )
}

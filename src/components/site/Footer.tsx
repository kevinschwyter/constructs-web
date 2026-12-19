import Link from 'next/link'
import { getFooterPages, getLabels, getSettings } from '../../lib/payload'
import { CookieSettingsButton } from './CookieConsent'
import { Mark } from './Mark'
import { NewsletterForm } from './NewsletterForm'
import { SmartLink } from './SmartLink'

const PLATFORM: Record<string, string> = { instagram: 'Instagram', tiktok: 'TikTok', facebook: 'Facebook', youtube: 'YouTube', soundcloud: 'SoundCloud', spotify: 'Spotify', whatsapp: 'WhatsApp' }
const norm = (u: string) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '').toLowerCase()

/**
 * Schlanker Footer, jede Information genau einmal: Newsletter (der einzige auf der Seite), Firma/Adresse,
 * Labels mit ihren Kanälen, übrige Kanäle, Rechtliches. Die Hauptnavigation steht nur im Header.
 */
export async function Footer() {
  const [s, pages, labels] = await Promise.all([getSettings(), getFooterPages(), getLabels()])
  const c = s.company || {}
  const tracking = Boolean(s.ga4Id || s.gtmId || s.metaPixelId || s.tiktokPixelId || s.googleAdsId)
  // Kanäle, die schon bei einem Label stehen, nicht nochmals zeigen
  const labelUrls = new Set(labels.flatMap((l) => (l.socials || []).map((x) => norm(x.url))))
  const other = (s.socials || []).filter((x) => !labelUrls.has(norm(x.url)))
  // Rechte Spalte «Folgen»: zuerst die Kanäle der Labels, dann übrige Kanäle. Jeder Link genau einmal.
  const channels = [
    ...labels.flatMap((l) => (l.socials || []).map((x) => ({ label: PLATFORM[x.platform || ''] || x.platform || 'Link', sub: l.name, href: x.url }))),
    ...other.map((x) => ({ label: x.label, sub: '', href: x.url })),
    ...(s.whatsappCommunity ? [{ label: 'WhatsApp', sub: 'Community', href: s.whatsappCommunity }] : []),
    ...(s.googleBusinessUrl ? [{ label: 'Google Maps', sub: c.legalName || 'CONSTRUCTS', href: s.googleBusinessUrl }] : []),
  ]
  // Ein einziger Cookie-Eintrag: mit Tracking der Knopf (öffnet die Einstellungen, die auf die Richtlinie verlinken),
  // ohne Tracking der Link auf die Cookie-Seite.
  const legal = pages.filter((p) => !(tracking && p.slug === 'cookies'))

  return (
    <footer className="site-footer wrap">
      <div className="in">
        <section className="news" aria-labelledby="news-h">
          <div className="news-copy">
            <h2 id="news-h">Nie wieder einen Rave verpassen.</h2>
            <p>Line-ups, Vorverkauf und Off-Locations zuerst. Kein Spam, jederzeit abmeldbar.</p>
          </div>
          <NewsletterForm source="footer" />
        </section>

        <div className="foot">
          <div className="foot-co">
            <Mark className="foot-mark" />
            <address>
              {c.legalName || 'CONSTRUCTS GmbH'}<br />{c.street}<br />{c.zip} {c.city}
            </address>
            {c.email && <p><a className="ulink" href={`mailto:${c.email}`}>{c.email}</a></p>}
            {c.phone && <p><a href={`tel:${c.phone.replace(/\s/g, '')}`}>{c.phone}</a></p>}
          </div>
          <div className="foot-col">
            <h2 className="foot-h">Labels</h2>
            <ul className="foot-list foot-labels">
              {labels.map((l) => (
                <li key={l.id}>
                  <Link href={`/labels/${l.slug}`} data-scramble>{l.name}</Link>
                  {l.genre && <span className="foot-g">{l.genre}</span>}
                </li>
              ))}
            </ul>
          </div>
          {channels.length > 0 && (
            <div className="foot-col">
              <h2 className="foot-h">Folgen</h2>
              <ul className="foot-list foot-ch">
                {channels.map((x) => (
                  <li key={x.href}>
                    <SmartLink href={x.href}>{x.label}{x.sub && <span className="foot-g"> {x.sub}</span>}</SmartLink>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="copy">
          <span>© {new Date().getFullYear()} {c.legalName || 'CONSTRUCTS GmbH'}</span>
          <nav aria-label="Rechtliches" className="legal-links">
            {legal.map((p) => (
              <Link key={p.id} href={`/${p.slug}`}>{p.title}</Link>
            ))}
            {tracking && <CookieSettingsButton />}
          </nav>
        </div>
      </div>
    </footer>
  )
}

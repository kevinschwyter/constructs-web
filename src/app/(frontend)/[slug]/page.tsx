import { draftMode } from 'next/headers'
import { notFound } from 'next/navigation'
import { Blocks } from '../../../components/site/Blocks'
import { JsonLd } from '../../../components/site/JsonLd'
import { fmtDate } from '../../../lib/format'
import { buildMetadata } from '../../../lib/meta'
import { getPage, getSettings } from '../../../lib/payload'
import { CookieSettingsButton } from '../../../components/site/CookieConsent'
import { breadcrumbSchema } from '../../../lib/schema'
import { LivePreviewListener } from '../../../components/site/LivePreviewListener'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props) {
  const p = await getPage((await params).slug)
  if (!p) return {}
  return buildMetadata({
    title: p.title,
    description: p.intro || `${p.title} der CONSTRUCTS GmbH, Eventagentur aus Zürich für Raves, Clubnächte und Brand Experiences.`,
    path: `/${p.slug}`,
    seo: p.seo,
  })
}

export default async function FreePage({ params }: Props) {
  const { slug } = await params
  const { isEnabled } = await draftMode()
  const p = await getPage(slug, isEnabled)
  if (!p) notFound()
  const settings = p.legalNotice || p.slug === 'cookies' ? await getSettings() : null
  const s = p.slug === 'cookies' ? settings : null
  const tracking = Boolean(s && (s.ga4Id || s.gtmId || s.metaPixelId || s.tiktokPixelId || s.googleAdsId))
  // Rechtstexte sind Entwürfe, bis im OS «Rechtstexte geprüft» angehakt ist
  const draftLegal = Boolean(p.legalNotice && settings && !settings.legalReviewed)
  return (
    <>
      {isEnabled && <LivePreviewListener />}
      <section className={`page wrap band ${p.legalNotice ? 'legal' : ''}`}><div className="in">
        {draftLegal && <p className="legal-draft" role="note">Entwurf: Dieser Text wird noch von einer Fachperson geprüft.</p>}
        <h1 className={p.legalNotice ? 'h-xl' : undefined}>{p.title}</h1>
        {p.intro && <p className="lead">{p.intro}</p>}
        {/* festes Datum aus dem OS (Feld «Stand»), nicht das Speicherdatum: ändert sich nicht bei jedem Deploy */}
        {p.legalNotice && p.legalDate && <p className="muted">Stand: {fmtDate(p.legalDate)}</p>}
        {s && (
          <div className="cc-note">
            {tracking ? (
              <><p>Du entscheidest, welche Kategorien aktiv sind. Deine Wahl kannst du hier jederzeit ändern oder widerrufen.</p><CookieSettingsButton className="btn btn-ink">Cookie-Einstellungen ändern</CookieSettingsButton></>
            ) : (
              <p>Auf dieser Seite sind zurzeit nur notwendige Speicher aktiv. Es läuft kein Tracking, deshalb gibt es nichts einzustellen.</p>
            )}
          </div>
        )}
      </div></section>
      <Blocks blocks={p.layout} />
      <JsonLd data={breadcrumbSchema([{ name: 'Start', path: '/' }, { name: p.title, path: `/${p.slug}` }])} />
    </>
  )
}

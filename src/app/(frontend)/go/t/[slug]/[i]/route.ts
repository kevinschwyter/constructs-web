import { NextResponse } from 'next/server'
import { payloadClient } from '../../../../../../lib/payload'
import { clientIp, keyLimited } from '../../../../../../lib/rate'
import { withUtm } from '../../../../../../lib/tickets'
import { findEventSlugByPrefix } from '../../../../../../lib/eventSlug'

export const dynamic = 'force-dynamic'

/** Ticket-Link eines Events: zählt Klicks pro Anbieter und hängt UTM-Parameter an. */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string; i: string }> }) {
  const { slug, i } = await params
  const p = await payloadClient()
  const { docs } = await p.find({ collection: 'events', where: { and: [{ slug: { equals: slug } }, { _status: { equals: 'published' } }] }, limit: 1, depth: 0 })
  const e = docs[0]
  if (!e) {
    // Alte Adresse ohne Datum → Ticket-Link des aktuellen Events mit diesem Slug-Anfang
    const alt = await findEventSlugByPrefix(slug)
    if (alt) return NextResponse.redirect(new URL(`/go/t/${encodeURIComponent(alt)}/${encodeURIComponent(i)}`, req.url), 307)
  }
  const idx = /^\d{1,2}$/.test(i) ? Number(i) : 0
  const t = e?.ticketLinks?.[idx]
  if (!e || !t?.url) return NextResponse.redirect(new URL(e ? `/events/${encodeURIComponent(e.slug || '')}` : '/events', req.url), 302)
  if (!/^https?:\/\//i.test(t.url)) return NextResponse.redirect(new URL(`/events/${encodeURIComponent(e.slug || '')}`, req.url), 302)
  // Höchstens ein gezählter Klick pro Person, Ticket-Link und 10 Minuten
  if (keyLimited(`t:${e.id}:${idx}:${clientIp(req)}`, 1, 10 * 60_000)) {
    return NextResponse.redirect(withUtm(t.url, { source: 'constructs.ch', medium: 'website', campaign: e.slug, content: t.provider || 'ticket' }), 302)
  }
  const ticketLinks = (e.ticketLinks || []).map((x, n) => (n === idx ? { ...x, clicks: (x.clicks || 0) + 1 } : x))
  // direkt in die DB (ohne neue Version / ohne Cache-Neuaufbau)
  try {
    await p.db.updateOne({ collection: 'events', id: e.id, data: { ticketLinks } })
    // auch die neueste Version aktualisieren, damit das OS die Klicks anzeigt
    const v = await p.db.findVersions({ collection: 'events', where: { and: [{ parent: { equals: e.id } }, { latest: { equals: true } }] }, limit: 1, sort: '-updatedAt' })
    const latest = v.docs[0]
    if (latest) {
      const vLinks = (latest.version.ticketLinks || []).map((x: { clicks?: number | null }, n: number) => (n === idx ? { ...x, clicks: (x.clicks || 0) + 1 } : x))
      await p.db.updateVersion({ collection: 'events', id: latest.id, versionData: { ...latest, version: { ...latest.version, ticketLinks: vLinks } } as never })
    }
  } catch (err) {
    p.logger.warn({ err }, 'Ticket-Klick nicht gezählt')
  }
  return NextResponse.redirect(withUtm(t.url, { source: 'constructs.ch', medium: 'website', campaign: e.slug, content: t.provider || 'ticket' }), 302)
}

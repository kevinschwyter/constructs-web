import { redirectExternal, redirectTo } from '../../../../../../lib/redirect'
import { payloadClient } from '../../../../../../lib/payload'
import { clientIp, keyLimited } from '../../../../../../lib/rate'
import { countTicketClick } from '../../../../../../lib/ticketClicks'
import { withUtm } from '../../../../../../lib/tickets'
import { findCurrentEventSlug } from '../../../../../../lib/eventSlug'

export const dynamic = 'force-dynamic'

/** Ticket-Link eines Events: zählt Klicks pro Anbieter und hängt UTM-Parameter an. */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string; i: string }> }) {
  const { slug, i } = await params
  const p = await payloadClient()
  const { docs } = await p.find({ collection: 'events', where: { and: [{ slug: { equals: slug } }, { _status: { equals: 'published' } }] }, limit: 1, depth: 0 })
  const e = docs[0]
  if (!e) {
    // Alte Adresse (ohne oder mit altem Datum) → Ticket-Link des aktuellen Events
    const alt = await findCurrentEventSlug(slug)
    if (alt) return redirectTo(`/go/t/${encodeURIComponent(alt)}/${encodeURIComponent(i)}`, 307)
  }
  const idx = /^\d{1,2}$/.test(i) ? Number(i) : 0
  const t = e?.ticketLinks?.[idx]
  if (!e || !t?.url) return redirectTo(e ? `/events/${encodeURIComponent(e.slug || '')}` : '/events', 302)
  if (!/^https?:\/\//i.test(t.url)) return redirectTo(`/events/${encodeURIComponent(e.slug || '')}`, 302)
  // Höchstens ein gezählter Klick pro Person, Ticket-Link und 10 Minuten
  if (keyLimited(`t:${e.id}:${idx}:${clientIp(req)}`, 1, 10 * 60_000)) {
    return redirectExternal(withUtm(t.url, { source: 'constructs.ch', medium: 'website', campaign: e.slug, content: t.provider || 'ticket' }), 302)
  }
  try {
    await countTicketClick(p, t.id)
  } catch (err) {
    p.logger.warn({ err }, 'Ticket-Klick nicht gezählt')
  }
  return redirectExternal(withUtm(t.url, { source: 'constructs.ch', medium: 'website', campaign: e.slug, content: t.provider || 'ticket' }), 302)
}

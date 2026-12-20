import { redirectExternal, redirectTo } from '../../../../lib/redirect'
import { payloadClient } from '../../../../lib/payload'
import { clientIp, keyLimited } from '../../../../lib/rate'
import { withUtm } from '../../../../lib/tickets'

export const dynamic = 'force-dynamic'

const home = (_req: Request) => redirectTo('/', 302)

/** Smart Link: /go/<slug> → Ziel (mit UTM), Klick wird gezählt. */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return home(req)
  const p = await payloadClient()
  const { docs } = await p.find({ collection: 'links', where: { slug: { equals: slug } }, limit: 1, depth: 1 })
  const link = docs[0]
  if (!link || !link.active) return home(req)
  let target = link.destination
  // Ticket-Link eines Events nur, wenn das Event veröffentlicht ist (Entwürfe bleiben intern)
  const ev = link.event && typeof link.event === 'object' ? link.event : null
  if (ev && ev._status === 'published' && ev.ticketLinks?.[0]?.url) target = ev.ticketLinks[0].url
  // Höchstens ein gezählter Klick pro Person, Link und 10 Minuten (Zahlen nicht künstlich aufblähbar)
  if (!keyLimited(`go:${slug}:${clientIp(req)}`, 1, 10 * 60_000)) {
    await p.db.updateOne({ collection: 'links', id: link.id, data: { clicks: (link.clicks || 0) + 1 } }).catch((err) => p.logger.warn(err))
  }
  const base = new URL(req.url)
  if (target.startsWith('/')) {
    // Interner Pfad: nach dem Auflösen muss es dieselbe Domain bleiben (kein //evil.com, /\evil.com, Tab-Tricks)
    let u: URL
    try {
      u = new URL(target, base)
    } catch {
      return home(req)
    }
    if (u.origin !== base.origin) return home(req)
    return redirectTo(u.pathname + u.search + u.hash, 302)
  }
  if (!/^https?:\/\//i.test(target)) return home(req)
  return redirectExternal(withUtm(target, { source: link.utm?.source, medium: link.utm?.medium, campaign: link.utm?.campaign || link.slug }), 302)
}

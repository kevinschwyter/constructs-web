import { NextResponse } from 'next/server'
import { payloadClient } from '../../../../lib/payload'
import { withUtm } from '../../../../lib/tickets'

export const dynamic = 'force-dynamic'

/** Smart Link: /go/<slug> → Ziel (mit UTM), Klick wird gezählt. */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const p = await payloadClient()
  const { docs } = await p.find({ collection: 'links', where: { slug: { equals: slug } }, limit: 1, depth: 1 })
  const link = docs[0]
  if (!link || !link.active) return NextResponse.redirect(new URL('/', req.url), 302)
  let target = link.destination
  if (link.event && typeof link.event === 'object' && link.event.ticketLinks?.[0]?.url) target = link.event.ticketLinks[0].url
  await p.db.updateOne({ collection: 'links', id: link.id, data: { clicks: (link.clicks || 0) + 1 } }).catch((err) => p.logger.warn(err))
  const internal = target.startsWith('/') && !target.startsWith('//') && !target.startsWith('/\\')
  if (!internal && !/^https?:\/\//i.test(target)) return NextResponse.redirect(new URL('/', req.url), 302)
  const url = internal ? new URL(target, req.url).toString() : withUtm(target, { source: link.utm?.source, medium: link.utm?.medium, campaign: link.utm?.campaign || link.slug })
  return NextResponse.redirect(url, 302)
}

import { NextResponse } from 'next/server'
import { payloadClient } from '../../../../../lib/payload'

export const dynamic = 'force-dynamic'
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const { docs } = await (await payloadClient()).find({ collection: 'events', where: { and: [{ slug: { equals: slug } }, { _status: { equals: 'published' } }] }, limit: 1, depth: 0 })
  const url = docs[0]?.waitlistUrl
  return NextResponse.redirect(url && /^https?:\/\//i.test(url) ? url : new URL(`/events/${encodeURIComponent(slug)}`, req.url), 302)
}

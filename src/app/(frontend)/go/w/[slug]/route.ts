import { NextResponse } from 'next/server'
import { payloadClient } from '../../../../../lib/payload'

export const dynamic = 'force-dynamic'
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const { docs } = await (await payloadClient()).find({ collection: 'events', where: { slug: { equals: slug } }, limit: 1, depth: 0 })
  const url = docs[0]?.waitlistUrl
  return NextResponse.redirect(url || new URL(`/events/${slug}`, req.url), 302)
}

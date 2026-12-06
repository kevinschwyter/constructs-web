import { NextResponse } from 'next/server'
import { payloadClient } from '../../../../../lib/payload'

export const dynamic = 'force-dynamic'
/** Abmelde-Link für Newsletter-Mails: /forms/newsletter/abmelden?t=<token> */
export async function GET(req: Request) {
  const t = new URL(req.url).searchParams.get('t') || ''
  if (/^[a-f0-9]{48}$/.test(t)) {
    const p = await payloadClient()
    const { docs } = await p.find({ collection: 'subscribers', where: { token: { equals: `u_${t}` } }, limit: 1, depth: 0, overrideAccess: true })
    if (docs[0]) await p.delete({ collection: 'subscribers', id: docs[0].id, overrideAccess: true })
  }
  return NextResponse.redirect(new URL('/newsletter-abgemeldet', req.url))
}

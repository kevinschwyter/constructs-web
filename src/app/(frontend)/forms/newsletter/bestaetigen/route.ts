import { NextResponse } from 'next/server'
import { payloadClient } from '../../../../../lib/payload'

export const dynamic = 'force-dynamic'
export async function GET(req: Request) {
  const t = new URL(req.url).searchParams.get('t') || ''
  if (!/^[a-f0-9]{48}$/.test(t)) return NextResponse.redirect(new URL('/', req.url))
  const p = await payloadClient()
  const { docs } = await p.find({ collection: 'subscribers', where: { token: { equals: t } }, limit: 1, depth: 0, overrideAccess: true })
  if (docs[0]) {
    await p.update({ collection: 'subscribers', id: docs[0].id, data: { confirmed: true, confirmedAt: new Date().toISOString(), token: `u_${t}` }, overrideAccess: true })
  }
  return NextResponse.redirect(new URL('/newsletter-bestaetigt', req.url))
}

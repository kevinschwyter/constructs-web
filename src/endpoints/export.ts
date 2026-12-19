import type { Endpoint } from 'payload'

const ALLOWED: Record<string, string[]> = {
  subscribers: ['email', 'firstName', 'confirmed', 'confirmedAt', 'source', 'createdAt'],
  inquiries: ['createdAt', 'status', 'type', 'name', 'company', 'email', 'phone', 'eventDate', 'guests', 'budget', 'message'],
}

const cell = (v: unknown) => {
  let s = v == null ? '' : String(v)
  if (/^[=+\-@\t\r\n|]/.test(s)) s = `'${s}` // Schutz vor CSV-Formel-Injection in Excel
  return `"${s.replace(/"/g, '""')}"`
}

/** CSV-Export für eingeloggte Benutzer: /api/export/subscribers bzw. /api/export/inquiries */
export const exportEndpoint: Endpoint = {
  path: '/export/:collection',
  method: 'get',
  handler: async (req) => {
    if (!req.user) return Response.json({ error: 'Nicht eingeloggt' }, { status: 401 })
    const collection = String(req.routeParams?.collection || '')
    const cols = ALLOWED[collection]
    if (!cols) return Response.json({ error: 'Unbekannt' }, { status: 404 })
    // overrideAccess: false = Zugriffsregeln der Collection gelten auch hier; pagination: false = wirklich alle Einträge
    const { docs } = await req.payload.find({ collection: collection as 'subscribers', pagination: false, depth: 0, req, overrideAccess: false })
    const rows = [cols.join(';'), ...docs.map((d) => cols.map((c) => cell((d as unknown as Record<string, unknown>)[c])).join(';'))]
    return new Response('﻿' + rows.join('\n'), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="constructs-${collection}-${new Date().toISOString().slice(0, 10)}.csv"`,
        // Personendaten: nie in Browser- oder Proxy-Caches ablegen
        'Cache-Control': 'no-store, private',
        'X-Robots-Tag': 'noindex, nofollow',
      },
    })
  },
}

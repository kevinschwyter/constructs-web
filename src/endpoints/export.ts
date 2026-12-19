import type { Endpoint, Where } from 'payload'
import { INQUIRY_STATUS, INQUIRY_TYPES } from '../collections/Inquiries'

type Row = Record<string, unknown>
type Column = { key: string; header: string; format?: (v: unknown) => unknown }

const date = (v: unknown) =>
  v ? new Date(String(v)).toLocaleString('de-CH', { timeZone: 'Europe/Zurich', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''
const option = (opts: { label: string; value: string }[]) => (v: unknown) => opts.find((o) => o.value === v)?.label ?? v

type ExportDef = { columns: Column[]; where?: Where; filter?: (d: Row) => boolean; adminOnly?: boolean; file: string }

const EXPORTS: Record<string, ExportDef> = {
  /**
   * Newsletter: nur aktive (per Mail bestätigte) Adressen (Double-Opt-in, UWG Art. 3 Abs. 1 lit. o).
   * Abgemeldete sind gelöscht. Keine Tokens, keine unbestätigten Anmeldungen. Nur für Admins.
   */
  subscribers: {
    file: 'newsletter-aktiv',
    adminOnly: true,
    where: { status: { equals: 'active' } },
    columns: [
      { key: 'email', header: 'E-Mail' },
      { key: 'firstName', header: 'Vorname' },
      { key: 'requestedAt', header: 'Angemeldet am', format: date },
      { key: 'confirmedAt', header: 'Bestätigt am', format: date },
      { key: 'source', header: 'Angemeldet über' },
      { key: 'consentVersion', header: 'Version Einwilligungstext' },
    ],
  },
  inquiries: {
    file: 'anfragen',
    columns: [
      { key: 'createdAt', header: 'Eingang', format: date },
      { key: 'status', header: 'Status', format: option(INQUIRY_STATUS) },
      { key: 'type', header: 'Art', format: option(INQUIRY_TYPES) },
      { key: 'name', header: 'Name' },
      { key: 'company', header: 'Firma' },
      { key: 'email', header: 'E-Mail' },
      { key: 'phone', header: 'Telefon' },
      { key: 'eventDate', header: 'Wunschdatum' },
      { key: 'guests', header: 'Gäste' },
      { key: 'budget', header: 'Budget' },
      { key: 'message', header: 'Nachricht' },
      { key: 'lastContact', header: 'Letzter Kontakt', format: date },
    ],
  },
}

const cell = (v: unknown) => {
  let s = v == null ? '' : String(v)
  if (/^[=+\-@\t\r\n|]/.test(s)) s = `'${s}` // Schutz vor CSV-Formel-Injection in Excel
  return `"${s.replace(/"/g, '""')}"`
}

/** CSV-Export (Excel-tauglich, Semikolon, UTF-8): /api/export/subscribers bzw. /api/export/inquiries */
export const exportEndpoint: Endpoint = {
  path: '/export/:collection',
  method: 'get',
  handler: async (req) => {
    if (!req.user) return Response.json({ error: 'Nicht eingeloggt' }, { status: 401 })
    const collection = String(req.routeParams?.collection || '')
    const def = EXPORTS[collection]
    if (!def) return Response.json({ error: 'Unbekannt' }, { status: 404 })
    if (def.adminOnly && req.user.role !== 'admin') return Response.json({ error: 'Nur für Admins' }, { status: 403 })
    // overrideAccess: false = Zugriffsregeln der Collection gelten auch hier; pagination: false = wirklich alle Einträge
    const { docs } = await req.payload.find({ collection: collection as 'subscribers', where: def.where, pagination: false, depth: 0, req, overrideAccess: false })
    const rows = (docs as unknown as Row[]).filter(def.filter || (() => true))
    const lines = [
      def.columns.map((c) => cell(c.header)).join(';'),
      ...rows.map((d) => def.columns.map((c) => cell(c.format ? c.format(d[c.key]) : d[c.key])).join(';')),
    ]
    return new Response('\uFEFF' + lines.join('\r\n'), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="constructs-${def.file}-${new Date().toISOString().slice(0, 10)}.csv"`,
        // Personendaten: nie in Browser- oder Proxy-Caches ablegen
        'Cache-Control': 'no-store, private',
        'X-Robots-Tag': 'noindex, nofollow',
      },
    })
  },
}

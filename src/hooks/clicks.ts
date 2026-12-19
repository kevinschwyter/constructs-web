import type { CollectionBeforeChangeHook } from 'payload'

/**
 * Klickzähler gehören der Webseite, nicht dem Formular.
 * Die Zählung läuft über /go/… direkt in die Datenbank. Speichert jemand im OS (oder stellt eine
 * alte Version wieder her), schickt das Formular den Stand von beim Öffnen mit. Diese Hooks
 * übernehmen deshalb immer den aktuellen Wert aus der Datenbank; neue Einträge und Duplikate starten bei 0.
 */
type Row = { id?: string | null; clicks?: number | null }

export const keepTicketClicks: CollectionBeforeChangeHook = ({ data, originalDoc, operation }) => {
  if (!Array.isArray(data?.ticketLinks)) return data
  const before = new Map<string, number>()
  if (operation === 'update') for (const r of (originalDoc?.ticketLinks || []) as Row[]) if (r?.id) before.set(r.id, r.clicks || 0)
  data.ticketLinks = (data.ticketLinks as Row[]).map((r) => ({ ...r, clicks: (r?.id && before.get(r.id)) || 0 }))
  return data
}

export const keepLinkClicks: CollectionBeforeChangeHook = ({ data, originalDoc, operation }) => {
  if (data) data.clicks = operation === 'update' ? (originalDoc?.clicks as number) || 0 : 0
  return data
}

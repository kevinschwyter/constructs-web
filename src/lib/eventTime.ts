import type { Where } from 'payload'

/**
 * Wann ist ein Event vorbei? Die eine Regel für Ticket-Button, Listen, Archiv, Startseite, Sitemap und OS:
 * nach seinem Ende (`endDate`), ohne Ende 6 Stunden nach Beginn.
 * Rechnet mit absoluten Zeitpunkten (UTC), deshalb auch über den Sommerzeitwechsel richtig.
 */
export const DEFAULT_DURATION_MS = 6 * 3600e3

type Times = { startDate: string; endDate?: string | null }

/** Ende in ms: `endDate`, sonst Beginn + 6 h. */
export function eventEndMs(e: Times): number {
  const end = e.endDate ? Date.parse(e.endDate) : NaN
  return Number.isFinite(end) ? end : Date.parse(e.startDate) + DEFAULT_DURATION_MS
}

export const isPastEvent = (e: Times, now = Date.now()) => eventEndMs(e) <= now

/** Payload-Filter: Event läuft noch oder kommt (Ende in der Zukunft). */
export function upcomingWhere(now = Date.now()): Where {
  return {
    or: [
      { endDate: { greater_than: new Date(now).toISOString() } },
      { and: [{ endDate: { exists: false } }, { startDate: { greater_than: new Date(now - DEFAULT_DURATION_MS).toISOString() } }] },
    ],
  }
}

/** Payload-Filter: Event ist vorbei (Gegenstück zu `upcomingWhere`). */
export function pastWhere(now = Date.now()): Where {
  return {
    or: [
      { endDate: { less_than_equal: new Date(now).toISOString() } },
      { and: [{ endDate: { exists: false } }, { startDate: { less_than_equal: new Date(now - DEFAULT_DURATION_MS).toISOString() } }] },
    ],
  }
}

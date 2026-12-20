import type { Payload, PayloadRequest } from 'payload'

/**
 * Aufbewahrung der Anfragen (Datenschutzerklärung Ziffer 2.2):
 * «Anfragen, aus denen kein Auftrag entsteht, löschen wir spätestens 24 Monate nach dem letzten Kontakt.»
 *
 * Umsetzung ohne externen Cron: Beim Anlegen einer neuen Anfrage und beim Öffnen der Anfragen-Liste im OS
 * werden Anfragen gelöscht, deren letzter Kontakt (Feld «Letzter Kontakt», sonst letzte Änderung)
 * mehr als 24 Monate zurückliegt und die NICHT den Status «Auftrag erhalten» haben.
 * Läuft höchstens einmal pro Stunde und Serverprozess.
 */
export const INQUIRY_RETENTION_MONTHS = 24
let lastRun = 0

export async function purgeOldInquiries(payload: Payload, req?: PayloadRequest) {
  if (Date.now() - lastRun < 60 * 60_000) return
  lastRun = Date.now()
  const cutoff = new Date()
  cutoff.setMonth(cutoff.getMonth() - INQUIRY_RETENTION_MONTHS)
  const iso = cutoff.toISOString()
  try {
    const res = await payload.delete({
      collection: 'inquiries',
      where: {
        and: [
          { status: { not_equals: 'won' } },
          { or: [{ lastContact: { less_than: iso } }, { and: [{ lastContact: { exists: false } }, { updatedAt: { less_than: iso } }] }] },
        ],
      },
      overrideAccess: true,
      req,
    })
    const n = res.docs?.length || 0
    if (n) payload.logger.info(`Datenschutz: ${n} Anfrage(n) älter als ${INQUIRY_RETENTION_MONTHS} Monate gelöscht.`)
  } catch (err) {
    lastRun = 0
    payload.logger.warn({ err }, 'Alte Anfragen konnten nicht gelöscht werden')
  }
}

/**
 * Täglicher Löschlauf im Serverprozess (ohne externen Cron):
 * unbestätigte Newsletter-Anmeldungen nach 30 Tagen, Anfragen nach 24 Monaten.
 * Startet beim Initialisieren von Payload (`onInit`), erster Lauf eine Minute danach, dann alle 24 Stunden.
 * Payload startet beim ersten Aufruf, der die Datenbank braucht (OS, Formulare, /go-Links, Neuaufbau einer
 * Seite alle 5 Minuten bei Besuchen). Timer mit `unref()`: halten den Prozess (Build, Seed) nicht am Leben.
 * Mehrere Instanzen sind unkritisch (Löschen ist idempotent).
 */
const DAY = 24 * 60 * 60_000
const g = globalThis as typeof globalThis & { __constructsRetention?: boolean }

export function scheduleRetention(payload: Payload, firstDelayMs = 60_000) {
  if (g.__constructsRetention) return
  if (process.env.NEXT_PHASE === 'phase-production-build') return // kein Lauf während `next build`
  g.__constructsRetention = true
  const run = async () => {
    try {
      const { purgePending } = await import('../lib/newsletter/subscribe')
      await purgePending(payload)
      lastRun = 0 // stündliche Bremse für den Tageslauf aufheben
      await purgeOldInquiries(payload)
      payload.logger.info('Datenschutz: täglicher Löschlauf erledigt.')
    } catch (err) {
      payload.logger.error({ err }, 'Datenschutz: täglicher Löschlauf fehlgeschlagen')
    }
  }
  setTimeout(run, firstDelayMs).unref()
  setInterval(run, DAY).unref()
}

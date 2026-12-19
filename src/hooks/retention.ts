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

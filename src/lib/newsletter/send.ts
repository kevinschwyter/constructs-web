import type { Payload } from 'payload'
import type { Newsletter, Subscriber } from '../../payload-types'
import { abs } from '../format'
import { fromAddress, replyTo, sendConfig, smtpReady } from './config'
import { buildCampaign } from './content'
import { personalize, renderCampaign } from './template'

/**
 * Versand-Motor für Newsletter-Ausgaben.
 *
 * - Beim Start wird für jeden aktiven Abonnenten eine Zeile im Versandprotokoll angelegt
 *   (Momentaufnahme der Empfänger). Ein eindeutiger Index (Ausgabe + Empfänger) verhindert Doppelversand.
 * - Jede Zeile läuft queued → sending → sent | failed | skipped. Nur «queued» wird verschickt.
 *   Bricht der Server mitten in einer Mail ab, bleibt die Zeile «sending» und wird beim Fortsetzen
 *   als «unklar» markiert statt nochmals gesendet (lieber einmal zu wenig als doppelt).
 * - Pakete mit Pause (Drosselung), läuft im Server weiter, auch wenn das OS geschlossen ist.
 * - Temporäre Fehler (Limit, Verbindung, Login) pausieren den Versand automatisch,
 *   dauerhafte Fehler einer Adresse (z. B. 550 «gibt es nicht») markieren nur diese Zeile.
 */

const CTX = { newsletterInternal: true }
type Running = Map<string, { stop: boolean }>
const g = globalThis as unknown as { __nlRunning?: Running }
const running: Running = (g.__nlRunning ??= new Map())

export const isRunning = (id: number | string) => running.has(String(id))

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Abmeldelink für Fusszeile und Header. GET zeigt die Seite mit «Jetzt abmelden», POST (RFC 8058) meldet direkt ab. */
export function unsubscribeUrl(token: string) {
  return abs(`/forms/newsletter/abmelden?t=${encodeURIComponent(token)}`)
}

/** Mail-Header für Newsletter: Abmelden mit einem Klick (RFC 2369 / RFC 8058). */
export function listHeaders(unsubUrl: string) {
  const mail = replyTo()
  return {
    'List-Unsubscribe': `<${unsubUrl}>, <mailto:${mail}?subject=Newsletter%20abmelden>`,
    'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    'List-Id': 'CONSTRUCTS Newsletter <newsletter.constructs.ch>',
  }
}

type SmtpError = Error & { code?: string; responseCode?: number; command?: string; rejected?: string[] }

/** Liegt der Fehler bei dieser einen Adresse (dauerhaft) oder am Server/Limit (temporär → pausieren)? */
export function classify(err: unknown): 'recipient' | 'temporary' {
  const e = err as SmtpError
  const code = Number(e?.responseCode || 0)
  if (e?.code === 'EENVELOPE' && (e.rejected?.length || /RCPT/i.test(e.command || ''))) return code >= 500 || !code ? 'recipient' : 'temporary'
  if (code >= 550 && code <= 553 && /RCPT/i.test(e?.command || '')) return 'recipient'
  return 'temporary'
}

const errText = (err: unknown) => {
  const e = err as SmtpError
  return [e?.responseCode, e?.message].filter(Boolean).join(' ').slice(0, 300) || 'Unbekannter Fehler'
}

async function setNl(payload: Payload, id: number, data: Partial<Newsletter>) {
  return payload.update({ collection: 'newsletters', id, data: data as never, overrideAccess: true, context: CTX, depth: 0 })
}

export async function counts(payload: Payload, id: number) {
  const c = async (status: string) =>
    (await payload.count({ collection: 'newsletter-deliveries', where: { and: [{ newsletterId: { equals: id } }, { status: { equals: status } }] }, overrideAccess: true })).totalDocs
  const [queued, sending, sent, failed, skipped] = await Promise.all(['queued', 'sending', 'sent', 'failed', 'skipped'].map(c))
  return { queued, sending, sent, failed, skipped, total: queued + sending + sent + failed + skipped }
}

export const activeCount = async (payload: Payload) =>
  (await payload.count({ collection: 'subscribers', where: { status: { equals: 'active' } }, overrideAccess: true })).totalDocs

export type StartResult = { ok: true; recipients: number } | { ok: false; error: string; status: number }

/** Versand starten oder fortsetzen. Gibt sofort zurück; der Versand läuft im Hintergrund. */
export async function startSending(payload: Payload, id: number, user: { email?: string | null }): Promise<StartResult> {
  if (!smtpReady()) return { ok: false, status: 409, error: 'Mailversand ist noch nicht eingerichtet (SMTP fehlt). Senden ist gesperrt.' }
  if (running.has(String(id))) return { ok: false, status: 409, error: 'Diese Ausgabe wird bereits gesendet.' }
  // Sperre sofort setzen (synchron), damit ein Doppelklick keinen zweiten Lauf startet
  running.set(String(id), { stop: false })
  try {
    const doc = (await payload.findByID({ collection: 'newsletters', id, depth: 0, overrideAccess: true })) as Newsletter
    if (doc.status === 'sent' || doc.status === 'partial') {
      running.delete(String(id))
      return { ok: false, status: 409, error: 'Diese Ausgabe wurde bereits verschickt. Für eine neue Ausgabe «Duplizieren» verwenden.' }
    }
    const firstStart = !doc.startedAt
    if (firstStart) {
      const n = await activeCount(payload)
      if (n === 0) {
        running.delete(String(id))
        return { ok: false, status: 409, error: 'Es gibt noch keine bestätigten Abonnenten.' }
      }
      if (!(doc.events?.length || doc.intro || doc.text)) {
        running.delete(String(id))
        return { ok: false, status: 400, error: 'Die Ausgabe ist leer. Füge mindestens eine Einleitung, ein Event oder einen Text hinzu.' }
      }
      // Inhalt einfrieren: alle Empfänger bekommen exakt dieselbe Mail, auch wenn sich Events später ändern
      const { content, shell } = await buildCampaign(payload, doc)
      const r = renderCampaign(content, shell)
      await setNl(payload, id, {
        status: 'sending',
        startedAt: new Date().toISOString(),
        heartbeatAt: new Date().toISOString(),
        sentBy: user.email || null,
        snapshotSubject: content.subject,
        snapshotHtml: r.html,
        snapshotText: r.text,
        lastError: null,
        stopRequested: false,
      })
    } else {
      if (doc.status === 'failed') {
        // «Erneut versuchen»: fehlgeschlagene Empfänger nochmals in die Warteschlange
        await payload.update({
          collection: 'newsletter-deliveries',
          where: { and: [{ newsletterId: { equals: id } }, { status: { equals: 'failed' } }] },
          data: { status: 'queued' },
          overrideAccess: true,
          context: CTX,
        })
      }
      await setNl(payload, id, { status: 'sending', heartbeatAt: new Date().toISOString(), lastError: null, stopRequested: false })
    }
    void run(payload, id, firstStart).catch(async (err) => {
      payload.logger.error({ err }, `Newsletter ${id}: Versand abgebrochen`)
      running.delete(String(id))
      await setNl(payload, id, { status: 'paused', lastError: `Interner Fehler: ${errText(err)}` }).catch(() => {})
    })
    const c = await counts(payload, id)
    return { ok: true, recipients: firstStart ? await activeCount(payload) : c.queued }
  } catch (err) {
    running.delete(String(id))
    throw err
  }
}

/** Versand anhalten (nach der aktuellen Mail). */
export async function stopSending(payload: Payload, id: number) {
  const r = running.get(String(id))
  if (r) r.stop = true
  await setNl(payload, id, { stopRequested: true })
  if (!r) {
    // Kein laufender Prozess (z. B. nach Neustart): direkt auf «pausiert»
    const doc = await payload.findByID({ collection: 'newsletters', id, depth: 0, overrideAccess: true })
    if (doc.status === 'sending') await setNl(payload, id, { status: 'paused' })
  }
}

async function queueRecipients(payload: Payload, id: number) {
  const existing = new Set<number>()
  let page = 1
  for (;;) {
    const r = await payload.find({ collection: 'newsletter-deliveries', where: { newsletterId: { equals: id } }, limit: 1000, page, depth: 0, overrideAccess: true, select: { subscriberId: true } })
    r.docs.forEach((d) => existing.add(d.subscriberId))
    if (!r.hasNextPage) break
    page++
  }
  page = 1
  for (;;) {
    const r = await payload.find({ collection: 'subscribers', where: { status: { equals: 'active' } }, sort: 'id', limit: 500, page, depth: 0, overrideAccess: true, select: { email: true } })
    for (const s of r.docs) {
      if (existing.has(s.id)) continue
      try {
        await payload.create({ collection: 'newsletter-deliveries', data: { newsletterId: id, subscriberId: s.id, email: s.email, status: 'queued' }, overrideAccess: true, context: CTX, depth: 0 })
      } catch {
        /* eindeutiger Index: Zeile existiert schon */
      }
    }
    if (!r.hasNextPage) break
    page++
  }
}

async function run(payload: Payload, id: number, firstStart: boolean) {
  const flag = running.get(String(id))!
  const cfg = sendConfig()
  try {
    if (firstStart) await queueRecipients(payload, id)
    // Zeilen, die bei einem früheren Abbruch mitten im Senden hängen blieben: Zustellung unklar, nicht nochmals senden
    await payload.update({
      collection: 'newsletter-deliveries',
      where: { and: [{ newsletterId: { equals: id } }, { status: { equals: 'sending' } }] },
      data: { status: 'failed', error: 'Abbruch während des Versands, Zustellung unklar (nicht erneut gesendet)' },
      overrideAccess: true,
      context: CTX,
    })
    const nl = (await payload.findByID({ collection: 'newsletters', id, depth: 0, overrideAccess: true })) as Newsletter
    const snap = { html: nl.snapshotHtml || '', text: nl.snapshotText || '' }
    const subject = nl.snapshotSubject || nl.subject
    let tempFailures = 0

    for (;;) {
      const batch = await payload.find({
        collection: 'newsletter-deliveries',
        where: { and: [{ newsletterId: { equals: id } }, { status: { equals: 'queued' } }] },
        sort: 'id',
        limit: cfg.batchSize,
        depth: 0,
        overrideAccess: true,
      })
      if (!batch.docs.length) break
      let paused = false
      for (const row of batch.docs) {
        if (flag.stop || (await stopFlag(payload, id))) {
          paused = true
          break
        }
        await payload.update({ collection: 'newsletter-deliveries', id: row.id, data: { status: 'sending' }, overrideAccess: true, context: CTX, depth: 0 })
        const sub = (await payload
          .find({ collection: 'subscribers', where: { id: { equals: row.subscriberId } }, limit: 1, depth: 0, overrideAccess: true })
          .then((r) => r.docs[0] as Subscriber | undefined)) || null
        if (!sub || sub.status !== 'active' || !sub.unsubToken) {
          await payload.update({ collection: 'newsletter-deliveries', id: row.id, data: { status: 'skipped', error: 'Inzwischen abgemeldet' }, overrideAccess: true, context: CTX, depth: 0 })
          continue
        }
        const unsub = unsubscribeUrl(sub.unsubToken)
        const mail = personalize(snap, { unsubscribeUrl: unsub, firstName: sub.firstName })
        try {
          await payload.sendEmail({
            from: fromAddress(),
            replyTo: replyTo(),
            to: sub.email,
            subject,
            html: mail.html,
            text: mail.text,
            headers: listHeaders(unsub),
          })
          tempFailures = 0
          await payload.update({ collection: 'newsletter-deliveries', id: row.id, data: { status: 'sent', sentAt: new Date().toISOString(), error: null }, overrideAccess: true, context: CTX, depth: 0 })
        } catch (err) {
          if (classify(err) === 'recipient') {
            await payload.update({ collection: 'newsletter-deliveries', id: row.id, data: { status: 'failed', error: errText(err) }, overrideAccess: true, context: CTX, depth: 0 })
          } else {
            // zurück in die Warteschlange, später erneut versuchen
            await payload.update({ collection: 'newsletter-deliveries', id: row.id, data: { status: 'queued', error: errText(err) }, overrideAccess: true, context: CTX, depth: 0 })
            tempFailures++
            payload.logger.warn({ err }, `Newsletter ${id}: temporärer Fehler (${tempFailures})`)
            if (tempFailures >= 3) {
              const c = await counts(payload, id)
              await setNl(payload, id, {
                status: 'paused',
                lastError: `Der Mailserver nimmt gerade keine Mails an: ${errText(err)}. Versand pausiert, später «Versand fortsetzen» klicken.`,
                ...countFields(c),
              })
              return
            }
            // kurz warten (z. B. Limit des Mailservers), dann weiter
            await interruptibleSleep(payload, id, flag, tempFailures * cfg.retryMs)
          }
        }
        if (cfg.mailGapMs) await sleep(cfg.mailGapMs)
      }
      const c = await counts(payload, id)
      await setNl(payload, id, { heartbeatAt: new Date().toISOString(), ...countFields(c) })
      if (paused) {
        await setNl(payload, id, { status: 'paused', stopRequested: false })
        return
      }
      if (c.queued === 0) break
      await interruptibleSleep(payload, id, flag, cfg.batchPauseMs)
    }

    const c = await counts(payload, id)
    await setNl(payload, id, {
      status: c.sent === 0 && c.failed > 0 ? 'failed' : c.failed > 0 ? 'partial' : 'sent',
      finishedAt: new Date().toISOString(),
      heartbeatAt: new Date().toISOString(),
      stopRequested: false,
      ...countFields(c),
    })
    payload.logger.info(`Newsletter ${id}: fertig (${c.sent} gesendet, ${c.failed} Fehler, ${c.skipped} übersprungen)`)
  } finally {
    running.delete(String(id))
  }
}

const countFields = (c: Awaited<ReturnType<typeof counts>>) => ({ recipients: c.total, sentCount: c.sent, failedCount: c.failed, skippedCount: c.skipped })

async function stopFlag(payload: Payload, id: number) {
  const d = await payload.find({ collection: 'newsletters', where: { id: { equals: id } }, limit: 1, depth: 0, overrideAccess: true, select: { stopRequested: true } })
  return Boolean(d.docs[0]?.stopRequested)
}

/** Pause, die «Anhalten» sofort berücksichtigt und den Lebenszeichen-Zeitstempel aktuell hält. */
async function interruptibleSleep(payload: Payload, id: number, flag: { stop: boolean }, ms: number) {
  const end = Date.now() + ms
  let beat = Date.now()
  while (Date.now() < end) {
    if (flag.stop) return
    await sleep(Math.min(1000, end - Date.now()))
    if (Date.now() - beat > 15_000) {
      beat = Date.now()
      if (await stopFlag(payload, id)) {
        flag.stop = true
        return
      }
      await setNl(payload, id, { heartbeatAt: new Date().toISOString() })
    }
  }
}

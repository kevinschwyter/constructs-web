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
 *   «Erneut versuchen» reiht nur sicher nicht zugestellte Zeilen neu ein, nie die unklaren.
 * - Das Einreihen läuft bei jedem Start und Fortsetzen (idempotent): Ein Neustart mitten im Einreihen
 *   hinterlässt so keine unvollständige Empfängerliste. Eingereiht wird nur, wer beim ersten Start
 *   schon bestätigt war (Momentaufnahme), spätere Anmeldungen bekommen die nächste Ausgabe.
 * - Meldet sich jemand während des Versands ab, wird seine Zeile gelöscht; der Versand überspringt ihn.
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

/** Fehlertext unklarer Zustellungen. Am Anfang erkennbar, damit «Erneut versuchen» sie auslässt (keine Doppelmails). */
export const UNCLEAR_PREFIX = 'Zustellung unklar'
const UNCLEAR_ERROR = `${UNCLEAR_PREFIX}: Abbruch während des Versands, vielleicht schon zugestellt (nicht automatisch erneut gesendet)`

const errText = (err: unknown) => {
  const e = err as SmtpError
  return [e?.responseCode, e?.message].filter(Boolean).join(' ').slice(0, 300) || 'Unbekannter Fehler'
}

async function setNl(payload: Payload, id: number, data: Partial<Newsletter>) {
  return payload.update({ collection: 'newsletters', id, data: data as never, overrideAccess: true, context: CTX, depth: 0 })
}

type RowData = { status: 'queued' | 'sending' | 'sent' | 'failed' | 'skipped'; error?: string | null; sentAt?: string }
/**
 * Zustellungszeile ändern. Fehlt sie (Abonnent hat sich inzwischen abgemeldet, Zeile mitgelöscht),
 * gibt es `false` statt eines Fehlers: der Versand läuft für alle anderen weiter.
 */
async function setRow(payload: Payload, id: number, data: RowData): Promise<boolean> {
  try {
    await payload.update({ collection: 'newsletter-deliveries', id, data, overrideAccess: true, context: CTX, depth: 0 })
    return true
  } catch (err) {
    if ((err as { status?: number })?.status === 404) return false
    throw err
  }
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
        // «Erneut versuchen»: nur sicher nicht zugestellte Empfänger nochmals in die Warteschlange.
        // Unklare (Abbruch nach dem Absenden) bleiben, sonst bekämen manche die Mail doppelt.
        // (`not_like` filtert mit SQLite nicht zuverlässig, deshalb die unklaren Zeilen per `like` suchen und ausnehmen.)
        const unclear = await payload.find({
          collection: 'newsletter-deliveries',
          where: { and: [{ newsletterId: { equals: id } }, { status: { equals: 'failed' } }, { error: { like: UNCLEAR_PREFIX } }] },
          pagination: false,
          depth: 0,
          overrideAccess: true,
          select: { error: true },
        })
        const keep = unclear.docs.filter((d) => d.error?.startsWith(UNCLEAR_PREFIX)).map((d) => d.id)
        await payload.update({
          collection: 'newsletter-deliveries',
          where: { and: [{ newsletterId: { equals: id } }, { status: { equals: 'failed' } }, ...(keep.length ? [{ id: { not_in: keep } }] : [])] },
          data: { status: 'queued' },
          overrideAccess: true,
          context: CTX,
        })
      }
      await setNl(payload, id, { status: 'sending', heartbeatAt: new Date().toISOString(), lastError: null, stopRequested: false })
    }
    void run(payload, id).catch(async (err) => {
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

/**
 * Legt für jeden aktiven Abonnenten, der beim ersten Start (`startedAt`) schon bestätigt war, eine Zeile an.
 * Idempotent: bestehende Zeilen bleiben, der eindeutige Index verhindert Doppel. Gelesen wird mit einem
 * Cursor (`id` > letzte), damit Abmeldungen während des Einreihens niemanden überspringen lassen.
 */
async function queueRecipients(payload: Payload, id: number, startedAt: string) {
  const PAGE = 500
  const existing = new Set<number>()
  let last = 0
  for (;;) {
    const r = await payload.find({ collection: 'newsletter-deliveries', where: { and: [{ newsletterId: { equals: id } }, { id: { greater_than: last } }] }, sort: 'id', limit: 1000, depth: 0, overrideAccess: true, select: { subscriberId: true } })
    r.docs.forEach((d) => existing.add(d.subscriberId))
    if (r.docs.length < 1000) break
    last = r.docs[r.docs.length - 1].id
  }
  last = 0
  for (;;) {
    const r = await payload.find({
      collection: 'subscribers',
      where: {
        and: [
          { status: { equals: 'active' } },
          { or: [{ confirmedAt: { less_than_equal: startedAt } }, { confirmedAt: { exists: false } }] },
          { id: { greater_than: last } },
        ],
      },
      sort: 'id',
      limit: PAGE,
      depth: 0,
      overrideAccess: true,
      select: { email: true },
    })
    for (const s of r.docs) {
      if (existing.has(s.id)) continue
      try {
        await payload.create({ collection: 'newsletter-deliveries', data: { newsletterId: id, subscriberId: s.id, email: s.email, status: 'queued' }, overrideAccess: true, context: CTX, depth: 0 })
      } catch (err) {
        // Nur «Zeile gibt es schon» (eindeutiger Index) ist harmlos. Alles andere (z. B. Datenbank besetzt)
        // bricht ab: run() pausiert dann mit Fehlertext, und «Fortsetzen» reiht den Rest ein.
        const dup = await payload.count({ collection: 'newsletter-deliveries', where: { and: [{ newsletterId: { equals: id } }, { subscriberId: { equals: s.id } }] }, overrideAccess: true })
        if (!dup.totalDocs) throw err
      }
    }
    if (r.docs.length < PAGE) break
    last = r.docs[r.docs.length - 1].id
    await setNl(payload, id, { heartbeatAt: new Date().toISOString() })
  }
}

async function run(payload: Payload, id: number) {
  const flag = running.get(String(id))!
  const cfg = sendConfig()
  try {
    // Zeilen, die bei einem früheren Abbruch mitten im Senden hängen blieben: Zustellung unklar, nicht nochmals senden
    await payload.update({
      collection: 'newsletter-deliveries',
      where: { and: [{ newsletterId: { equals: id } }, { status: { equals: 'sending' } }] },
      data: { status: 'failed', error: UNCLEAR_ERROR },
      overrideAccess: true,
      context: CTX,
    })
    const nl = (await payload.findByID({ collection: 'newsletters', id, depth: 0, overrideAccess: true })) as Newsletter
    // Bei jedem Start und Fortsetzen: fehlende Empfänger nachtragen (z. B. nach Neustart mitten im Einreihen)
    await queueRecipients(payload, id, nl.startedAt || new Date().toISOString())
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
        // Zeile weg = inzwischen abgemeldet (mitgelöscht): überspringen
        if (!(await setRow(payload, row.id, { status: 'sending' }))) continue
        const sub = (await payload
          .find({ collection: 'subscribers', where: { id: { equals: row.subscriberId } }, limit: 1, depth: 0, overrideAccess: true })
          .then((r) => r.docs[0] as Subscriber | undefined)) || null
        if (!sub || sub.status !== 'active' || !sub.unsubToken) {
          await setRow(payload, row.id, { status: 'skipped', error: 'Inzwischen abgemeldet' })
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
          await setRow(payload, row.id, { status: 'sent', sentAt: new Date().toISOString(), error: null })
        } catch (err) {
          if (classify(err) === 'recipient') {
            await setRow(payload, row.id, { status: 'failed', error: errText(err) })
          } else {
            // zurück in die Warteschlange, später erneut versuchen
            await setRow(payload, row.id, { status: 'queued', error: errText(err) })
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

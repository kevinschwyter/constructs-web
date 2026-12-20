import type { Endpoint, PayloadRequest } from 'payload'
import { keyLimited } from '../lib/rate'
import { fromAddress, replyTo, smtpReady } from '../lib/newsletter/config'
import { buildCampaign, type CampaignInput } from '../lib/newsletter/content'
import { activeCount, counts, isRunning, listHeaders, startSending, stopSending, unsubscribeUrl } from '../lib/newsletter/send'
import { purgePending } from '../lib/newsletter/subscribe'
import { personalize, renderCampaign } from '../lib/newsletter/template'
import type { Newsletter } from '../payload-types'

const deny = () => Response.json({ error: 'Bitte im OS anmelden.' }, { status: 401 })
/** Versand an alle (und Anhalten/Fortsetzen) nur für Admins; Testmail und Entwürfe auch für die Redaktion. */
const ADMIN_ONLY = 'Nur Admins können an alle senden.'
const denyRole = (error = ADMIN_ONLY) => Response.json({ error }, { status: 403 })
const isAdminUser = (req: PayloadRequest) => req.user?.role === 'admin'

async function body(req: PayloadRequest): Promise<Record<string, unknown>> {
  try {
    const b = req.json ? await req.json() : {}
    return b && typeof b === 'object' ? (b as Record<string, unknown>) : {}
  } catch {
    return {}
  }
}

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : null)
const input = (b: Record<string, unknown>, id?: number): CampaignInput => ({
  id,
  subject: str(b.subject, 200) || '',
  preheader: str(b.preheader, 300),
  intro: str(b.intro, 5000),
  textTitle: str(b.textTitle, 200),
  text: str(b.text, 10000),
  ctaLabel: str(b.ctaLabel, 80),
  ctaUrl: str(b.ctaUrl, 1000),
  events: Array.isArray(b.events) ? (b.events.slice(0, 20) as (number | null)[]) : [],
})

const idOf = (req: PayloadRequest) => {
  const n = Number(req.routeParams?.id)
  return Number.isInteger(n) && n > 0 ? n : null
}

/** Live-Vorschau: rendert die Mail aus dem aktuellen (auch ungespeicherten) Formularinhalt. */
const preview: Endpoint = {
  path: '/vorschau',
  method: 'post',
  handler: async (req) => {
    if (!req.user) return deny()
    const b = await body(req)
    const id = Number(b.id) || undefined
    // Bereits (teilweise) verschickt: genau die Mail zeigen, die rausging
    if (id) {
      const doc = (await req.payload.findByID({ collection: 'newsletters', id, depth: 0, overrideAccess: true, disableErrors: true })) as Newsletter | null
      if (doc && doc.status !== 'draft' && doc.snapshotHtml) {
        const r = personalize({ html: doc.snapshotHtml, text: doc.snapshotText || '' }, { unsubscribeUrl: unsubscribeUrl('vorschau'), firstName: null })
        return Response.json({ html: r.html, text: r.text, warnings: ['Vorschau zeigt die verschickte Fassung.'] })
      }
    }
    const { content, shell, warnings } = await buildCampaign(req.payload, input(b, id))
    const r = personalize(renderCampaign(content, shell), { unsubscribeUrl: unsubscribeUrl('vorschau'), firstName: str(b.previewName, 40) || null })
    return Response.json({ html: r.html, text: r.text, warnings })
  },
}

/** Allgemeine Infos für das Versand-Panel (auch für neue, ungespeicherte Ausgaben). */
const info: Endpoint = {
  path: '/info',
  method: 'get',
  handler: async (req) => {
    if (!req.user) return deny()
    await purgePending(req.payload) // unbestätigte Anmeldungen > 30 Tage löschen, bevor gezählt wird
    return Response.json({ smtp: smtpReady(), active: await activeCount(req.payload), me: req.user.email, canSend: isAdminUser(req) })
  },
}

/** Testmail an die eigene Adresse (eingeloggter Benutzer). */
const testmail: Endpoint = {
  path: '/:id/testmail',
  method: 'post',
  handler: async (req) => {
    if (!req.user) return deny()
    if (!smtpReady()) return Response.json({ error: 'Mailversand ist noch nicht eingerichtet (SMTP fehlt).' }, { status: 409 })
    const to = req.user.email
    if (!to) return Response.json({ error: 'Dein Benutzerkonto hat keine E-Mail-Adresse.' }, { status: 400 })
    if (keyLimited(`nl-test:${req.user.id}`, 10, 10 * 60 * 1000)) return Response.json({ error: 'Zu viele Testmails. Bitte in ein paar Minuten nochmals.' }, { status: 429 })
    const b = await body(req)
    const { content, shell } = await buildCampaign(req.payload, input(b, idOf(req) || undefined))
    const unsub = unsubscribeUrl('test')
    const r = personalize(renderCampaign(content, shell), { unsubscribeUrl: unsub, firstName: null })
    try {
      await req.payload.sendEmail({ from: fromAddress(), replyTo: replyTo(), to, subject: `[Test] ${content.subject}`, html: r.html, text: r.text, headers: listHeaders(unsub) })
    } catch (err) {
      req.payload.logger.error({ err }, 'Testmail fehlgeschlagen')
      return Response.json({ error: `Testmail konnte nicht gesendet werden: ${(err as Error).message}` }, { status: 502 })
    }
    return Response.json({ message: `Testmail an ${to} gesendet.` })
  },
}

/** Stand des Versands (wird vom Panel alle paar Sekunden abgefragt). */
const status: Endpoint = {
  path: '/:id/versand',
  method: 'get',
  handler: async (req) => {
    if (!req.user) return deny()
    const id = idOf(req)
    if (!id) return Response.json({ error: 'Unbekannt' }, { status: 404 })
    const doc = (await req.payload.findByID({ collection: 'newsletters', id, depth: 0, overrideAccess: true, select: { status: true, startedAt: true, finishedAt: true, lastError: true, sentBy: true, heartbeatAt: true, recipients: true, sentCount: true, failedCount: true, skippedCount: true } })) as Newsletter
    let c = await counts(req.payload, id)
    // Abgeschlossen: gespeicherte Zahlen zeigen (Protokollzeilen von später Abgemeldeten werden gelöscht)
    if (doc.status === 'sent' || doc.status === 'partial' || doc.status === 'failed') {
      const sent = doc.sentCount || 0, failed = doc.failedCount || 0, skipped = doc.skippedCount || 0
      c = { queued: 0, sending: 0, sent, failed, skipped, total: Math.max(doc.recipients || 0, sent + failed + skipped) }
    }
    // Adressen fehlgeschlagener Empfänger sind Abonnentendaten: nur für Admins, die Redaktion sieht nur Zahlen
    const failures = c.failed && isAdminUser(req)
      ? (await req.payload.find({ collection: 'newsletter-deliveries', where: { and: [{ newsletterId: { equals: id } }, { status: { equals: 'failed' } }] }, limit: 20, depth: 0, overrideAccess: true })).docs.map((d) => ({ email: d.email, error: d.error }))
      : []
    return Response.json({
      status: doc.status,
      running: isRunning(id),
      interrupted: doc.status === 'sending' && !isRunning(id),
      startedAt: doc.startedAt,
      finishedAt: doc.finishedAt,
      lastError: doc.lastError,
      sentBy: doc.sentBy,
      counts: c,
      failures,
      smtp: smtpReady(),
      active: await activeCount(req.payload),
    })
  },
}

const send: Endpoint = {
  path: '/:id/senden',
  method: 'post',
  handler: async (req) => {
    if (!req.user) return deny()
    if (!isAdminUser(req)) return denyRole()
    const id = idOf(req)
    if (!id) return Response.json({ error: 'Bitte die Ausgabe zuerst speichern.' }, { status: 400 })
    await purgePending(req.payload)
    const r = await startSending(req.payload, id, req.user)
    if (!r.ok) return Response.json({ error: r.error }, { status: r.status })
    req.payload.logger.info(`Newsletter ${id}: Versand gestartet von ${req.user.email} (${r.recipients} Empfänger)`)
    return Response.json({ message: 'Versand gestartet.', recipients: r.recipients })
  },
}

const stop: Endpoint = {
  path: '/:id/anhalten',
  method: 'post',
  handler: async (req) => {
    if (!req.user) return deny()
    if (!isAdminUser(req)) return denyRole('Nur Admins können den Versand anhalten.')
    const id = idOf(req)
    if (!id) return Response.json({ error: 'Unbekannt' }, { status: 404 })
    await stopSending(req.payload, id)
    return Response.json({ message: 'Versand wird angehalten.' })
  },
}

export const newsletterEndpoints: Endpoint[] = [preview, info, testmail, status, send, stop]

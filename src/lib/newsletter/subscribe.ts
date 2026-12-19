import type { Payload } from 'payload'
import { abs } from '../format'
import { CONFIRM_DAYS, CONSENT_TEXT, CONSENT_VERSION, PENDING_KEEP_DAYS } from './consent'
import { fromAddress, hashToken, newToken, replyTo } from './config'
import { mailShell } from './content'
import { listHeaders, unsubscribeUrl } from './send'
import { renderNotice } from './template'

const CTX = { newsletterInternal: true }

/**
 * Nie bestätigte Anmeldungen nach 30 Tagen löschen (Datenschutzerklärung, DSG Art. 6 Abs. 4).
 * Ohne Cron: läuft bei jeder neuen Anmeldung, beim Öffnen einer Ausgabe im OS und beim Versandstart.
 * Massgebend ist die letzte Anmeldung (requestedAt), damit eine erneute Anmeldung die Frist neu startet.
 */
export async function purgePending(payload: Payload) {
  const before = new Date(Date.now() - PENDING_KEEP_DAYS * 864e5).toISOString()
  await payload
    .delete({ collection: 'subscribers', where: { and: [{ status: { equals: 'pending' } }, { requestedAt: { less_than: before } }] }, overrideAccess: true, context: CTX })
    .catch((err) => payload.logger.warn({ err }, 'Newsletter: Aufräumen unbestätigter Anmeldungen fehlgeschlagen'))
}

/**
 * Anmeldung verarbeiten. Gibt nie preis, ob eine Adresse schon existiert:
 * neue/unbestätigte Adressen bekommen die Bestätigungsmail, aktive einen kurzen Hinweis.
 * Wirft, wenn die Mail nicht verschickt werden konnte.
 */
export async function subscribe(payload: Payload, input: { email: string; firstName: string; source: string }) {
  const settings = await payload.findGlobal({ slug: 'settings', depth: 0 })
  const shell = mailShell(settings)
  const now = new Date()
  const { docs } = await payload.find({ collection: 'subscribers', where: { email: { equals: input.email } }, limit: 1, depth: 0, overrideAccess: true })
  const existing = docs[0]

  if (existing?.status === 'active') {
    const unsub = unsubscribeUrl(existing.unsubToken || 'unbekannt')
    const m = renderNotice(
      {
        subject: 'Du bist schon dabei – CONSTRUCTS',
        preheader: 'Deine Adresse ist bereits für die Event-News von CONSTRUCTS angemeldet.',
        title: 'Du bist schon dabei.',
        paragraphs: [
          'Jemand (wahrscheinlich du) wollte diese Adresse für die Event-News von CONSTRUCTS anmelden. Sie ist bereits angemeldet, du musst nichts tun.',
          'Du willst keine Mails mehr? Dann kannst du dich hier abmelden.',
        ],
        button: { label: 'Abmelden', url: unsub },
        reason: 'Du bekommst dieses Mail, weil auf constructs.ch eine Anmeldung für die Event-News mit dieser Adresse eingegangen ist.',
        unsubscribe: true,
      },
      shell,
    )
    const p = (s: string) => s.split('%%UNSUB%%').join(unsub)
    await payload.sendEmail({ from: fromAddress(), replyTo: replyTo(), to: input.email, subject: 'Du bist schon dabei – CONSTRUCTS', html: p(m.html), text: p(m.text), headers: listHeaders(unsub) })
    return
  }

  const token = newToken()
  const data = {
    email: input.email,
    firstName: input.firstName || null,
    status: 'pending' as const,
    source: input.source || null,
    consentText: CONSENT_TEXT,
    consentVersion: CONSENT_VERSION,
    requestedAt: now.toISOString(),
    confirmTokenHash: hashToken(token),
    confirmExpires: new Date(now.getTime() + CONFIRM_DAYS * 864e5).toISOString(),
  }
  if (existing) await payload.update({ collection: 'subscribers', id: existing.id, data, overrideAccess: true, context: CTX })
  else await payload.create({ collection: 'subscribers', data, overrideAccess: true, context: CTX })

  // Text gemäss Vorgabe Recht (Abschnitt 5). Keine Werbung in dieser Mail.
  const link = abs(`/newsletter/bestaetigen?t=${token}`)
  const m = renderNotice(
    {
      subject: 'Bitte bestätige deine Anmeldung – CONSTRUCTS',
      preheader: 'Ein Klick, dann ist deine Anmeldung für die Event-News von CONSTRUCTS bestätigt.',
      title: 'Bitte bestätige deine Anmeldung.',
      paragraphs: [
        ...(input.firstName ? [`Hi ${input.firstName}`] : []),
        'Du hast dich für die Event-News von CONSTRUCTS angemeldet. Bitte bestätige deine E-Mail-Adresse:',
      ],
      button: { label: 'Anmeldung bestätigen', url: link },
      after: [
        `Der Link ist ${CONFIRM_DAYS} Tage gültig. Erst nach deiner Bestätigung bekommst du Mails von uns.`,
        `Du hast dich nicht angemeldet? Dann ignoriere dieses Mail einfach. Wir löschen deine Adresse nach ${PENDING_KEEP_DAYS} Tagen automatisch.`,
      ],
      htmlOnly: [
        `Funktioniert der Button nicht? Kopiere diesen Link in den Browser:<br><a href="${link}" style="color:#d9d9d9;text-decoration:underline;word-break:break-all;">${link}</a>`,
      ],
    },
    shell,
  )
  await payload.sendEmail({ from: fromAddress(), replyTo: replyTo(), to: input.email, subject: 'Bitte bestätige deine Anmeldung – CONSTRUCTS', html: m.html, text: m.text })
}

/** Bestätigungslink einlösen. */
export async function confirm(payload: Payload, token: string): Promise<'ok' | 'expired' | 'invalid'> {
  const { docs } = await payload.find({ collection: 'subscribers', where: { confirmTokenHash: { equals: hashToken(token) } }, limit: 1, depth: 0, overrideAccess: true })
  const s = docs[0]
  if (!s) return 'invalid'
  if (s.status === 'active') return 'ok' // zweiter Klick
  if (!s.confirmExpires || new Date(s.confirmExpires).getTime() < Date.now()) return 'expired'
  await payload.update({
    collection: 'subscribers',
    id: s.id,
    data: { status: 'active', confirmedAt: new Date().toISOString(), confirmExpires: null, unsubToken: s.unsubToken || newToken() },
    overrideAccess: true,
    context: CTX,
  })
  return 'ok'
}

/** Abmelden: Eintrag (inkl. Versandprotokoll) sofort löschen. Unbekannte Tokens = schon abgemeldet. */
export async function unsubscribe(payload: Payload, token: string) {
  const { docs } = await payload.find({ collection: 'subscribers', where: { unsubToken: { equals: token } }, limit: 1, depth: 0, overrideAccess: true })
  if (docs[0]) {
    await payload.delete({ collection: 'subscribers', id: docs[0].id, overrideAccess: true, context: CTX })
    payload.logger.info('Newsletter: Abmeldung über Link (Eintrag gelöscht)')
  }
}

import crypto from 'crypto'
import type { Payload } from 'payload'
import { CONSENT_TEXT, CONSENT_VERSION } from './consent'
import { fromAddress, newToken, replyTo, smtpReady } from './config'
import { mailShell } from './content'
import { listHeaders, unsubscribeUrl } from './send'
import { renderNotice } from './template'

const CTX = { newsletterInternal: true }

/**
 * Höchstens eine Willkommensmail pro Adresse in 24 Stunden, auch wenn sich jemand im Wechsel an- und abmeldet
 * (beim Abmelden wird der Eintrag gelöscht). Eigener Speicher statt des allgemeinen Rate-Limits: Dieses kann ein
 * Angreifer mit gefälschten IPs fluten und so leeren; hier landen nur angenommene Anmeldungen, und die sind
 * durch das globale Limit der Anmelderoute begrenzt. Nur ein Kurzwert (Hash) der Adresse, nur im Arbeitsspeicher.
 */
const WELCOME_WINDOW_MS = 24 * 60 * 60_000
const g = globalThis as typeof globalThis & { __nlWelcome?: Map<string, number> }
const welcomed: Map<string, number> = (g.__nlWelcome ??= new Map())
// Auch ohne neue Anmeldungen aufräumen (Datenschutzerklärung Ziffer 2.1: nach 24 Stunden gelöscht). `unref`: hält keinen Prozess am Leben.
const SWEEP_MS = 5 * 60_000
setInterval(() => {
  const now = Date.now()
  for (const [k, t] of welcomed) if (now - t >= WELCOME_WINDOW_MS) welcomed.delete(k)
}, SWEEP_MS).unref?.()
const mailKey = (email: string) => crypto.createHash('sha256').update(`welcome:${email}:${process.env.RATE_SALT || process.env.PAYLOAD_SECRET || ''}`).digest('hex').slice(0, 24)

/**
 * Obergrenze für Willkommensmails über alle Adressen in 24 Stunden. Schutz für den Ruf der Absenderdomain: Wer das
 * Formular mit fremden Adressen flutet (z. B. mit gefälschten IPs), löst so höchstens diese Anzahl Mails aus.
 * Darüber bleibt die Anmeldung gültig, nur die Willkommensmail entfällt (Abmelden geht in jedem Newsletter).
 */
const WELCOME_DAILY_MAX = 300

/** Darf diese Adresse jetzt eine Willkommensmail bekommen? Merkt sich die Adresse gleich (24 h). */
function welcomeAllowed(email: string): 'ok' | 'recent' | 'cap' {
  const now = Date.now()
  const k = mailKey(email)
  const last = welcomed.get(k)
  if (last !== undefined && now - last < WELCOME_WINDOW_MS) return 'recent'
  // `welcomed` enthält genau die Adressen der letzten 24 Stunden: abgelaufene zuerst löschen, dann zählen
  for (const [key, t] of welcomed) if (now - t >= WELCOME_WINDOW_MS) welcomed.delete(key)
  if (welcomed.size >= WELCOME_DAILY_MAX) return 'cap'
  welcomed.set(k, now)
  return 'ok'
}

export type SubscribeResult = { created: boolean; welcome: (() => Promise<void>) | null }

/**
 * Anmeldung verarbeiten (Single-Opt-in): Wer das Formular mit angehakter Einwilligung abschickt, ist sofort
 * angemeldet. Nachweis: Zeitpunkt, Quelle, Wortlaut und Version des Einwilligungstexts (keine IP).
 *
 * Gibt nie preis, ob eine Adresse schon existiert: Bestehende Einträge bleiben unverändert (auch Vorname und
 * Nachweis), es gibt keine zweite Mail, und die Antwort an den Besucher ist dieselbe.
 * Die Willkommensmail wird nicht hier verschickt, sondern als Funktion zurückgegeben, damit die Route sie nach
 * der Antwort senden kann (keine Wartezeit, und die Antwortzeit verrät nicht, ob die Adresse neu war).
 */
export async function subscribe(payload: Payload, input: { email: string; firstName: string; source: string }): Promise<SubscribeResult> {
  const { docs } = await payload.find({ collection: 'subscribers', where: { email: { equals: input.email } }, limit: 1, depth: 0, overrideAccess: true })
  if (docs[0]) return { created: false, welcome: null }

  const unsubToken = newToken()
  try {
    await payload.create({
      collection: 'subscribers',
      data: {
        email: input.email,
        firstName: input.firstName || null,
        source: input.source || null,
        consentText: CONSENT_TEXT,
        consentVersion: CONSENT_VERSION,
        subscribedAt: new Date().toISOString(),
        unsubToken,
      },
      overrideAccess: true,
      context: CTX,
    })
  } catch (err) {
    // Zwei gleichzeitige Anmeldungen derselben Adresse: die zweite scheitert am eindeutigen Index. Das ist kein Fehler.
    const again = await payload.count({ collection: 'subscribers', where: { email: { equals: input.email } }, overrideAccess: true })
    if (again.totalDocs) return { created: false, welcome: null }
    throw err
  }
  payload.logger.info(`Newsletter: neue Anmeldung (Quelle ${input.source || 'unbekannt'})`)

  if (!smtpReady()) {
    payload.logger.info('Newsletter: keine Willkommensmail (SMTP nicht eingerichtet)')
    return { created: true, welcome: null }
  }
  const allowed = welcomeAllowed(input.email)
  if (allowed === 'recent') {
    payload.logger.info('Newsletter: keine Willkommensmail (an diese Adresse ging in den letzten 24 Stunden schon eine)')
    return { created: true, welcome: null }
  }
  if (allowed === 'cap') {
    payload.logger.warn(`Newsletter: keine Willkommensmail (Tagesobergrenze von ${WELCOME_DAILY_MAX} erreicht, mögliche Flut von Anmeldungen)`)
    return { created: true, welcome: null }
  }
  return { created: true, welcome: () => sendWelcome(payload, input.email, unsubToken) }
}

/**
 * Willkommensmail: bestätigt die Anmeldung und ist zugleich der Schutz für Leute, deren Adresse jemand anderes
 * eingetragen hat («Nicht du? Hier abmelden»). Keine Werbung. Abmeldelink und One-Click-Header wie im Newsletter.
 * Bewusst ohne Vorname: Diese Mail kann an fremde Adressen gehen, deshalb enthält sie keinen Text, den der Absender
 * des Formulars bestimmt (kein Einschleusen von Text über den Namen). Der Newsletter selbst grüsst mit «Hi Vorname».
 */
export async function sendWelcome(payload: Payload, email: string, unsubToken: string) {
  const settings = await payload.findGlobal({ slug: 'settings', depth: 0 })
  const unsub = unsubscribeUrl(unsubToken)
  const subject = 'Du bist dabei – CONSTRUCTS Newsletter'
  const m = renderNotice(
    {
      subject,
      preheader: 'Ab jetzt kommen neue Daten, Line-ups und der Vorverkauf von Impact Rave und Mode17 direkt zu dir.',
      title: 'Du bist dabei.',
      paragraphs: [
        'Danke für deine Anmeldung zu den Event-News von CONSTRUCTS. Ab jetzt erfährst du als Erstes von neuen Daten, Line-ups und dem Vorverkauf von Impact Rave und Mode17.',
        'Nicht du? Dann hat jemand anderes deine Adresse eingetragen. Hier meldest du dich ab, und wir löschen deine Adresse sofort:',
      ],
      button: { label: 'Abmelden', url: unsub },
      after: ['In jeder Mail von uns findest du unten denselben Link zum Abmelden.'],
      reason: 'Du bekommst dieses Mail, weil diese Adresse auf constructs.ch für die Event-News von CONSTRUCTS angemeldet wurde.',
      unsubscribe: true,
    },
    mailShell(settings),
  )
  const p = (s: string) => s.split('%%UNSUB%%').join(unsub)
  await payload.sendEmail({ from: fromAddress(), replyTo: replyTo(), to: email, subject, html: p(m.html), text: p(m.text), headers: listHeaders(unsub) })
}

/** Abmelden: Eintrag (inkl. Versandprotokoll) sofort löschen. Unbekannte Tokens = schon abgemeldet. */
export async function unsubscribe(payload: Payload, token: string) {
  const { docs } = await payload.find({ collection: 'subscribers', where: { unsubToken: { equals: token } }, limit: 1, depth: 0, overrideAccess: true })
  if (docs[0]) {
    await payload.delete({ collection: 'subscribers', id: docs[0].id, overrideAccess: true, context: CTX })
    payload.logger.info('Newsletter: Abmeldung über Link (Eintrag gelöscht)')
  }
}

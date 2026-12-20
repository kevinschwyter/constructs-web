import { redirectTo } from '../../../../lib/redirect'
import { payloadClient } from '../../../../lib/payload'
import { smtpReady } from '../../../../lib/newsletter/config'
import { purgePending, subscribe } from '../../../../lib/newsletter/subscribe'
import { clean, emailError, keyLimited, normalizeEmail, rateLimited, readJson, readText } from '../../../../lib/rate'

export const dynamic = 'force-dynamic'

const OK = 'Fast geschafft! Wir haben dir ein Mail geschickt. Bestätige deine Anmeldung über den Link darin.'

/**
 * Kommt ein klassischer Formular-POST wirklich von unserer eigenen Seite?
 * Fremde Seiten könnten sonst per verstecktem Formular Adressen eintragen (Bestätigungsmails auslösen).
 * Browser senden bei POST immer `Origin` und (modern) `Sec-Fetch-Site`; beides lässt sich von einer
 * fremden Seite aus nicht fälschen. JSON-Anfragen brauchen das nicht: `application/json` von einer
 * fremden Seite erfordert CORS, das wir nicht erlauben.
 */
function sameOrigin(req: Request) {
  const site = req.headers.get('sec-fetch-site')
  if (site) return site === 'same-origin'
  const origin = req.headers.get('origin')
  if (!origin) return false
  try {
    const host = req.headers.get('x-forwarded-host') || req.headers.get('host')
    return new URL(origin).host === host
  } catch {
    return false
  }
}

type Parsed = { data: Record<string, unknown> | null; html: boolean; bad?: number }

/** JSON (mit JavaScript) oder Formular (ohne JavaScript, nur von der eigenen Seite). Alles andere: 415. */
async function readBody(req: Request): Promise<Parsed> {
  const type = (req.headers.get('content-type') || '').toLowerCase()
  if (type.startsWith('application/json')) return { data: await readJson(req, 5_000), html: false }
  if (type.startsWith('application/x-www-form-urlencoded')) {
    if (!sameOrigin(req)) return { data: null, html: true, bad: 403 }
    const text = await readText(req, 5_000)
    if (text === null) return { data: null, html: true }
    const data: Record<string, unknown> = Object.fromEntries(new URLSearchParams(text))
    data.consent = data.consent === 'on'
    return { data, html: true }
  }
  return { data: null, html: false, bad: 415 }
}

/** Newsletter-Anmeldung (Double-Opt-in). */
export async function POST(req: Request) {
  const { data: b, html, bad } = await readBody(req)
  if (bad === 415) return Response.json({ error: 'Nicht unterstützt.' }, { status: 415 })
  if (bad === 403) return new Response('Nicht erlaubt.', { status: 403 })
  const reply = (status: number, body: { message?: string; error?: string }, page: string) =>
    html ? redirectTo(page, 303) : Response.json(body, { status })

  if (rateLimited(req, 5)) return reply(429, { error: 'Zu viele Versuche. Bitte versuch es in ein paar Minuten nochmals.' }, '/newsletter/fehler?grund=limit')
  if (!b) return reply(413, { error: 'Anfrage zu gross.' }, '/newsletter/fehler?grund=technik')
  if (b.website) return reply(200, { message: OK }, '/newsletter/pruefen') // Honeypot: Bots bekommen «Erfolg»
  const raw = clean(b.email, 254)
  const email = normalizeEmail(raw)?.toLowerCase()
  if (!email) return reply(400, { error: emailError(raw) }, '/newsletter/fehler?grund=email')
  if (b.consent !== true) return reply(400, { error: 'Bitte setze das Häkchen bei der Einwilligung.' }, '/newsletter/fehler?grund=einwilligung')
  if (!smtpReady()) {
    return reply(503, { error: 'Die Anmeldung ist gerade nicht möglich. Bitte versuch es später nochmals oder schreib uns an info@constructs.ch.' }, '/newsletter/fehler?grund=technik')
  }
  // Höchstens 3 Mails pro Adresse und Stunde (Schutz vor Mail-Bombing); Antwort bleibt gleich
  if (keyLimited(`nl:${email}`)) return reply(200, { message: OK }, '/newsletter/pruefen')

  const p = await payloadClient()
  void purgePending(p)
  try {
    await subscribe(p, {
      email,
      // Nur Buchstaben, Leerzeichen, Bindestrich, Apostroph: Wer fremde Adressen einträgt, kann so keine Links
      // oder Werbetexte in die Bestätigungsmail schmuggeln (sie geht von unserer Domain raus)
      firstName: clean(b.firstName, 60).replace(/[^\p{L}\p{M} '’-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 40),
      source: clean(b.source, 60).replace(/[^a-z0-9/_-]/gi, ''),
    })
  } catch (err) {
    p.logger.error({ err }, 'Newsletter: Bestätigungsmail konnte nicht gesendet werden')
    return reply(502, { error: 'Die Bestätigungsmail konnte gerade nicht verschickt werden. Bitte versuch es später nochmals.' }, '/newsletter/fehler?grund=mail')
  }
  return reply(200, { message: OK }, '/newsletter/pruefen')
}

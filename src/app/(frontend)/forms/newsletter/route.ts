import { after } from 'next/server'
import { redirectTo } from '../../../../lib/redirect'
import { payloadClient } from '../../../../lib/payload'
import { subscribe } from '../../../../lib/newsletter/subscribe'
import { clean, emailError, normalizeEmail, rateLimited, readJson, readText } from '../../../../lib/rate'

export const dynamic = 'force-dynamic'

/** Dieselbe Antwort für neue und schon angemeldete Adressen (verrät nicht, wer im Verteiler ist). */
const OK = 'Du bist dabei. Die nächsten Line-ups und Vorverkäufe kommen direkt in dein Postfach.'
const DONE = '/newsletter/angemeldet'

/**
 * Anmeldelimits (Single-Opt-in: es gibt keinen Bestätigungsklick als Filter, deshalb hier streng):
 * pro IP 5 Anmeldungen in 10 Minuten, über alle Absender 100 in 10 Minuten (begrenzt auch die Willkommensmails
 * auf höchstens 600 pro Stunde, falls jemand IP-Adressen fälscht). Pro Adresse höchstens eine Willkommensmail
 * in 24 Stunden, über alle Adressen höchstens 300 pro Tag (subscribe.ts).
 */
const PER_IP = 5
const GLOBAL = 100
const WINDOW_MS = 10 * 60_000
/** Mindestzeit zwischen Laden der Seite und Absenden (nur mit JavaScript messbar). Schneller = Bot. */
const MIN_FILL_MS = 2_000

/**
 * Kommt ein klassischer Formular-POST wirklich von unserer eigenen Seite?
 * Fremde Seiten könnten sonst per verstecktem Formular Adressen eintragen (und Willkommensmails auslösen).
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

/**
 * Newsletter-Anmeldung (Single-Opt-in): gültige Adresse + angehakte Einwilligung = sofort angemeldet.
 * Danach (nur mit SMTP) eine Willkommensmail mit Abmeldelink. Schlägt sie fehl, bleibt die Anmeldung gültig.
 */
export async function POST(req: Request) {
  const { data: b, html, bad } = await readBody(req)
  if (bad === 415) return Response.json({ error: 'Nicht unterstützt.' }, { status: 415 })
  if (bad === 403) return new Response('Nicht erlaubt.', { status: 403 })
  const reply = (status: number, body: { message?: string; error?: string }, page: string) =>
    html ? redirectTo(page, 303) : Response.json(body, { status })
  const ok = () => reply(200, { message: OK }, DONE)

  if (rateLimited(req, PER_IP, WINDOW_MS, GLOBAL)) return reply(429, { error: 'Zu viele Versuche. Bitte versuch es in ein paar Minuten nochmals.' }, '/newsletter/fehler?grund=limit')
  if (!b) return reply(413, { error: 'Anfrage zu gross.' }, '/newsletter/fehler?grund=technik')
  // Bots bekommen «Erfolg», aber es entsteht kein Eintrag: ausgefülltes Honeypot-Feld …
  if (b.website) return ok()
  // … oder (nur mit JavaScript, das Formular sendet die Zeit seit dem Laden der Seite mit) zu schnell abgeschickt.
  // Ohne JavaScript gibt es diese Messung nicht (Seiten sind statisch, kein Cookie): dort schützen Honeypot und Limits.
  if (!html && !(typeof b.elapsed === 'number' && b.elapsed >= MIN_FILL_MS)) return ok()
  const raw = clean(b.email, 254)
  const email = normalizeEmail(raw)?.toLowerCase()
  if (!email) return reply(400, { error: emailError(raw) }, '/newsletter/fehler?grund=email')
  if (b.consent !== true) return reply(400, { error: 'Bitte setze das Häkchen bei der Einwilligung.' }, '/newsletter/fehler?grund=einwilligung')

  const p = await payloadClient()
  try {
    const r = await subscribe(p, {
      email,
      // Nur Buchstaben, Leerzeichen, Bindestrich, Apostroph: Wer fremde Adressen einträgt, kann so keine Links
      // oder Werbetexte in die Willkommensmail schmuggeln (sie geht von unserer Domain raus)
      firstName: clean(b.firstName, 60).replace(/[^\p{L}\p{M} '’-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 40),
      source: clean(b.source, 60).replace(/[^a-z0-9/_-]/gi, ''),
    })
    // Willkommensmail erst nach der Antwort: kein Warten für den Besucher, Fehler nur ins Log
    const welcome = r.welcome
    if (welcome) after(() => welcome().catch((err) => p.logger.error({ err }, 'Newsletter: Willkommensmail konnte nicht gesendet werden (Anmeldung bleibt gültig)')))
  } catch (err) {
    p.logger.error({ err }, 'Newsletter: Anmeldung konnte nicht gespeichert werden')
    return reply(500, { error: 'Die Anmeldung hat gerade nicht geklappt. Bitte versuch es später nochmals.' }, '/newsletter/fehler?grund=technik')
  }
  return ok()
}

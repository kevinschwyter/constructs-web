import { payloadClient } from '../../../../lib/payload'
import { clean, emailError, escHtml, normalizeEmail, rateLimited, readJson, readText } from '../../../../lib/rate'
import { redirectTo } from '../../../../lib/redirect'

const TYPES = ['production', 'brand', 'booking', 'venue', 'press', 'jobs', 'other'] as const
const TYPE_LABEL: Record<(typeof TYPES)[number], string> = { production: 'Eventproduktion', brand: 'Brand Experience', booking: 'Artist Booking', venue: 'Venue / Location', press: 'Presse', jobs: 'Job / Crew', other: 'Anderes' }
const FIELD_LABEL: Record<string, string> = { name: 'Name', email: 'E-Mail', message: 'Nachricht', type: 'Thema', company: 'Firma', phone: 'Telefon', eventDate: 'Datum', guests: 'Gäste', budget: 'Budget' }

/** Klassischer Formular-POST (ohne JavaScript) nur von der eigenen Seite (wie beim Newsletter). */
function sameOrigin(req: Request) {
  const site = req.headers.get('sec-fetch-site')
  if (site) return site === 'same-origin'
  const origin = req.headers.get('origin')
  if (!origin) return false
  try {
    return new URL(origin).host === (req.headers.get('x-forwarded-host') || req.headers.get('host'))
  } catch {
    return false
  }
}

export async function POST(req: Request) {
  // JSON (Formular mit JavaScript): Fremde Seiten können so kein verstecktes Formular abschicken,
  // weil der Browser für JSON von fremden Domains vorher nachfragt (CORS) und wir das nicht erlauben.
  // Ohne JavaScript: application/x-www-form-urlencoded, nur von der eigenen Seite, Antwort als Weiterleitung.
  const type0 = (req.headers.get('content-type') || '').toLowerCase()
  const html = type0.startsWith('application/x-www-form-urlencoded')
  if (!html && !type0.startsWith('application/json')) return Response.json({ error: 'Ungültige Anfrage.' }, { status: 415 })
  if (html && !sameOrigin(req)) return new Response('Nicht erlaubt.', { status: 403 })
  const fail = (status: number, error: string) => (html ? redirectTo('/kontakt/fehler', 303) : Response.json({ error }, { status }))
  if (rateLimited(req, 4)) return fail(429, 'Zu viele Anfragen. Bitte später nochmals oder per E-Mail.')
  let b: Record<string, any> | null
  if (html) {
    const text = await readText(req, 20_000)
    b = text === null ? null : Object.fromEntries(new URLSearchParams(text))
  } else b = (await readJson(req)) as Record<string, any> | null
  if (!b) return fail(413, 'Anfrage zu gross.')
  if (b.website) return html ? redirectTo('/kontakt/danke', 303) : Response.json({ message: 'Danke!' })
  const name = clean(b.name, 120), rawEmail = clean(b.email, 254), message = clean(b.message, 5000)
  const email = normalizeEmail(rawEmail)
  if (!name) return fail(400, 'Bitte gib deinen Namen ein.')
  if (!email) return fail(400, emailError(rawEmail))
  if (message.length < 10) return fail(400, 'Bitte schreib eine Nachricht (mindestens 10 Zeichen).')
  const type = (TYPES as readonly string[]).includes(b.type) ? (b.type as (typeof TYPES)[number]) : 'other'
  const data = { name, email, message, type, company: clean(b.company, 120), phone: clean(b.phone, 40), eventDate: clean(b.eventDate, 60), guests: clean(b.guests, 30), budget: clean(b.budget, 60), status: 'new' as const, source: 'kontakt' }
  const p = await payloadClient()
  try {
    await p.create({ collection: 'inquiries', data, overrideAccess: true })
  } catch (err) {
    p.logger.error({ err }, 'Kontaktanfrage konnte nicht gespeichert werden')
    const invalid = (err as { name?: string })?.name === 'ValidationError'
    return fail(
      invalid ? 400 : 500,
      invalid ? 'Bitte prüf deine Angaben (E-Mail, Telefon) und versuch es nochmals.' : 'Deine Anfrage konnte gerade nicht gespeichert werden. Bitte versuch es später nochmals oder schreib uns an info@constructs.ch.',
    )
  }
  const notify = process.env.NOTIFY_EMAIL
  if (notify) {
    const rows = Object.entries({ ...data, type: TYPE_LABEL[type] })
      .filter(([k, v]) => FIELD_LABEL[k] && v)
      .map(([k, v]) => `<tr><td><b>${FIELD_LABEL[k]}</b></td><td>${escHtml(String(v)).replace(/\n/g, '<br>')}</td></tr>`)
      .join('')
    p.sendEmail({ to: notify, replyTo: email, subject: `Neue Anfrage (${TYPE_LABEL[type]}): ${name.replace(/[\r\n]+/g, ' ')}`, html: `<table>${rows}</table><p><a href="${process.env.NEXT_PUBLIC_SERVER_URL}/os/collections/inquiries">Im OS öffnen</a></p>` }).catch((err: unknown) => p.logger.error({ err }, 'Benachrichtigung fehlgeschlagen'))
  }
  if (html) return redirectTo('/kontakt/danke', 303)
  return Response.json({ message: `Danke ${name}! Deine Anfrage ist bei uns. Wir melden uns innert einer Arbeitswoche.` })
}

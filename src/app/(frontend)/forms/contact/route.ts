import { payloadClient } from '../../../../lib/payload'
import { clean, escHtml, isEmail, rateLimited, readJson } from '../../../../lib/rate'

const TYPES = ['production', 'brand', 'booking', 'venue', 'press', 'jobs', 'other'] as const

export async function POST(req: Request) {
  // Nur JSON (wie das Formular sendet): Fremde Seiten können so kein verstecktes Formular abschicken,
  // weil der Browser für JSON von fremden Domains vorher nachfragt (CORS) und wir das nicht erlauben.
  if (!(req.headers.get('content-type') || '').toLowerCase().startsWith('application/json')) {
    return Response.json({ error: 'Ungültige Anfrage.' }, { status: 415 })
  }
  if (rateLimited(req, 4)) return Response.json({ error: 'Zu viele Anfragen. Bitte später nochmals oder per E-Mail.' }, { status: 429 })
  const b = (await readJson(req)) as Record<string, any> | null
  if (!b) return Response.json({ error: 'Anfrage zu gross.' }, { status: 413 })
  if (b.website) return Response.json({ message: 'Danke!' })
  const name = clean(b.name, 120), email = clean(b.email, 200), message = clean(b.message, 5000)
  if (!name || !isEmail(email) || message.length < 10) return Response.json({ error: 'Bitte Name, gültige E-Mail und eine Nachricht (mind. 10 Zeichen) angeben.' }, { status: 400 })
  if (b.consent !== true) return Response.json({ error: 'Bitte bestätige die Einwilligung.' }, { status: 400 })
  const type = (TYPES as readonly string[]).includes(b.type) ? (b.type as (typeof TYPES)[number]) : 'other'
  const data = { name, email, message, type, company: clean(b.company, 120), phone: clean(b.phone, 40), eventDate: clean(b.eventDate, 60), guests: clean(b.guests, 30), budget: clean(b.budget, 60), status: 'new' as const, source: 'kontakt' }
  const p = await payloadClient()
  await p.create({ collection: 'inquiries', data, overrideAccess: true })
  const notify = process.env.NOTIFY_EMAIL
  if (notify) {
    const rows = Object.entries(data).map(([k, v]) => `<tr><td><b>${k}</b></td><td>${escHtml(String(v)).replace(/\n/g, '<br>')}</td></tr>`).join('')
    p.sendEmail({ to: notify, replyTo: email, subject: `Neue Anfrage (${type}): ${name.replace(/[\r\n]+/g, ' ')}`, html: `<table>${rows}</table><p><a href="${process.env.NEXT_PUBLIC_SERVER_URL}/os/collections/inquiries">Im OS öffnen</a></p>` }).catch((err: unknown) => p.logger.error({ err }, 'Benachrichtigung fehlgeschlagen'))
  }
  return Response.json({ message: `Danke ${name}! Deine Anfrage ist bei uns. Wir melden uns innert zwei Arbeitstagen.` })
}

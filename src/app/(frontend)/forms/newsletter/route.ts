import crypto from 'crypto'
import { payloadClient } from '../../../../lib/payload'
import { abs } from '../../../../lib/format'
import { clean, escHtml, isEmail, keyLimited, rateLimited, readJson } from '../../../../lib/rate'

const CONSENT = 'Ich möchte Event-News per E-Mail erhalten und habe die Datenschutzerklärung gelesen. Abmeldung jederzeit per Link im Mail.'

export async function POST(req: Request) {
  if (rateLimited(req, 5)) return Response.json({ error: 'Zu viele Versuche. Bitte später nochmals.' }, { status: 429 })
  const b = (await readJson(req, 5_000)) as Record<string, any> | null
  if (!b) return Response.json({ error: 'Anfrage zu gross.' }, { status: 413 })
  if (b.website) return Response.json({ message: 'Danke!' }) // Honeypot
  const email = clean(b.email, 200).toLowerCase()
  if (!isEmail(email)) return Response.json({ error: 'Bitte gib eine gültige E-Mail-Adresse ein.' }, { status: 400 })
  if (b.consent !== true) return Response.json({ error: 'Bitte bestätige die Einwilligung.' }, { status: 400 })
  // Höchstens 3 Bestätigungsmails pro Adresse und Stunde (Schutz vor Mail-Bombing)
  if (keyLimited(`nl:${email}`)) return Response.json({ message: 'Fast geschafft! Prüfe dein Postfach und bestätige die Anmeldung.' })
  const p = await payloadClient()
  const token = crypto.randomBytes(24).toString('hex')
  const existing = await p.find({ collection: 'subscribers', where: { email: { equals: email } }, limit: 1, depth: 0 })
  if (existing.docs[0]?.confirmed) {
    // Keine Info preisgeben, ob jemand schon angemeldet ist
    return Response.json({ message: 'Fast geschafft! Prüfe dein Postfach und bestätige die Anmeldung.' })
  }
  const data = { email, firstName: clean(b.firstName, 80), source: clean(b.source, 60), consentText: CONSENT, token, confirmed: false }
  if (existing.docs[0]) await p.update({ collection: 'subscribers', id: existing.docs[0].id, data, overrideAccess: true })
  else await p.create({ collection: 'subscribers', data, overrideAccess: true })
  const link = abs(`/forms/newsletter/bestaetigen?t=${token}`)
  try {
    await p.sendEmail({
      to: email,
      subject: 'Bitte bestätige deine Anmeldung – CONSTRUCTS',
      html: `<p>Hi ${escHtml(data.firstName || '')}</p><p>Bitte bestätige deine Anmeldung für die CONSTRUCTS Event-News:</p><p><a href="${link}">Anmeldung bestätigen</a></p><p>Wenn du dich nicht angemeldet hast, ignoriere dieses Mail einfach.</p><p>CONSTRUCTS GmbH</p>`,
    })
  } catch (err) {
    p.logger.error({ err }, 'Newsletter-Bestätigung konnte nicht gesendet werden')
  }
  return Response.json({ message: 'Fast geschafft! Prüfe dein Postfach und bestätige die Anmeldung.' })
}

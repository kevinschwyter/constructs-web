import { redirectTo } from '../../../../../lib/redirect'
import { payloadClient } from '../../../../../lib/payload'
import { unsubscribe } from '../../../../../lib/newsletter/subscribe'
import { rateLimited, readText } from '../../../../../lib/rate'

export const dynamic = 'force-dynamic'

const valid = (t: unknown): t is string => typeof t === 'string' && /^[A-Za-z0-9_-]{20,64}$/.test(t)

/**
 * GET führt nie selbst aus (Mail-Scanner und Link-Vorschauen öffnen Links automatisch),
 * sondern zeigt die Seite /newsletter/abmelden mit dem Knopf «Jetzt abmelden».
 */
export async function GET(req: Request) {
  const t = new URL(req.url).searchParams.get('t')
  return redirectTo(valid(t) ? `/newsletter/abmelden?t=${t}` : '/newsletter/abgemeldet', 303)
}

/**
 * POST meldet sofort ab (Eintrag wird gelöscht). Zwei Wege:
 * - Knopf auf /newsletter/abmelden (Formularfeld t) → Weiterleitung auf /newsletter/abgemeldet
 * - RFC 8058 One-Click aus dem Mailprogramm (Token in der URL, Body «List-Unsubscribe=One-Click») → 200
 * Kein Same-Origin-Zwang: Das geheime Token ist der Nachweis, Mailprogramme posten von fremden Servern.
 */
export async function POST(req: Request) {
  if (rateLimited(req, 30)) return new Response('Zu viele Anfragen.', { status: 429 })
  let fromPage: string | null = null
  if ((req.headers.get('content-type') || '').includes('application/x-www-form-urlencoded')) {
    const body = new URLSearchParams((await readText(req, 2_000)) ?? '')
    fromPage = body.get('t')
  }
  const t = fromPage ?? new URL(req.url).searchParams.get('t')
  if (valid(t)) await unsubscribe(await payloadClient(), t)
  if (fromPage !== null) return redirectTo('/newsletter/abgemeldet', 303)
  return new Response('Abgemeldet.', { status: 200, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } })
}

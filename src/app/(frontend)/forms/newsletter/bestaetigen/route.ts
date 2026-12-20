import { redirectTo } from '../../../../../lib/redirect'
import { payloadClient } from '../../../../../lib/payload'
import { isToken } from '../../../../../lib/newsletter/config'
import { confirm } from '../../../../../lib/newsletter/subscribe'
import { rateLimited, readText } from '../../../../../lib/rate'

export const dynamic = 'force-dynamic'

const go = (_req: Request, path: string) => redirectTo(path, 303)

/** Alte/direkte Links: auf die Bestätigungsseite mit Button weiterleiten (GET bestätigt nie selbst). */
export async function GET(req: Request) {
  const t = new URL(req.url).searchParams.get('t') || ''
  return go(req, isToken(t) ? `/newsletter/bestaetigen?t=${t}` : '/newsletter/abgelaufen')
}

/** Button «Anmeldung bestätigen» auf /newsletter/bestaetigen (Double-Opt-in). */
export async function POST(req: Request) {
  if (rateLimited(req, 20)) return go(req, '/newsletter/fehler?grund=limit')
  const t = new URLSearchParams((await readText(req, 2_000)) ?? '').get('t') || ''
  if (!isToken(t)) return go(req, '/newsletter/abgelaufen')
  const r = await confirm(await payloadClient(), t)
  return go(req, r === 'ok' ? '/newsletter/bestaetigt' : '/newsletter/abgelaufen')
}

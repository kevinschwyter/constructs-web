import config from '@payload-config'
import { draftMode } from 'next/headers'
import { getPayload } from 'payload'
import { safePath } from '../../../fields/admin'

const redirect = (location: string) => new Response(null, { status: 307, headers: { Location: location, 'Cache-Control': 'no-store' } })

/**
 * Vorschau aus dem OS: schaltet für eingeloggte Benutzer den Entwurfsmodus ein (Next draftMode)
 * und leitet auf die Seite weiter. Dort sind dann auch noch nicht veröffentlichte Entwürfe sichtbar.
 */
export async function GET(req: Request) {
  const path = safePath(new URL(req.url).searchParams.get('path'))
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: req.headers })
  if (!user) return redirect(`/os/login?redirect=${encodeURIComponent(`/preview?path=${encodeURIComponent(path)}`)}`)
  ;(await draftMode()).enable()
  return redirect(path)
}

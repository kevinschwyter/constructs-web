import { draftMode } from 'next/headers'
import { safePath } from '../../../../fields/admin'

/** Vorschau beenden: Entwurfsmodus aus, zurück zur veröffentlichten Seite. */
export async function GET(req: Request) {
  ;(await draftMode()).disable()
  return new Response(null, { status: 307, headers: { Location: safePath(new URL(req.url).searchParams.get('path')), 'Cache-Control': 'no-store' } })
}

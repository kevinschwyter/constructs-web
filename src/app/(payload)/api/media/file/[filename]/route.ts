import config from '@payload-config'
import { REST_GET } from '@payloadcms/next/routes'
import fs from 'fs/promises'
import path from 'path'

const payloadGet = REST_GET(config)

const CACHE_FILE = 'public, max-age=2592000, stale-while-revalidate=86400'

function withCache(res: Response) {
  // 200, 206 und 304 sind Dateien; Fehler nie zwischenspeichern, sonst bleibt ein Bild nach der Reparatur 30 Tage weg
  const ok = res.ok || res.status === 304
  const headers = new Headers(res.headers)
  headers.set('Cache-Control', ok ? CACHE_FILE : 'no-store')
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers })
}

/**
 * Mediendateien: wie der allgemeine Payload-Weg (`/api/[...slug]`), aber eine Datei, die in der DB steht
 * und auf der Platte fehlt, ergibt 404 statt 500. Payload protokolliert den Fall weiterhin.
 * Bewusst nicht über `upload.handlers` gelöst: Das würde Uploads ohne echte Datei freischalten.
 */
export async function GET(req: Request, { params }: { params: Promise<{ filename: string }> }) {
  const { filename } = await params
  const res = await payloadGet(req, { params: Promise.resolve({ slug: ['media', 'file', filename] }) })
  if (res.status !== 500) return withCache(res)
  const dir = process.env.MEDIA_DIR || path.resolve(process.cwd(), 'media')
  const missing = await fs.access(path.join(dir, path.basename(filename))).then(() => false, (e: NodeJS.ErrnoException) => e.code === 'ENOENT')
  return withCache(missing ? Response.json({ errors: [{ message: 'Datei nicht gefunden.' }] }, { status: 404 }) : res)
}

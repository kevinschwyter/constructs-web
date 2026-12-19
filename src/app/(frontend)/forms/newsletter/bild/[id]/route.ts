import fs from 'fs/promises'
import path from 'path'
import sharp from 'sharp'
import { payloadClient } from '../../../../../../lib/payload'
import { scopeLimited } from '../../../../../../lib/rate'
import { IMG_W, MAX_RATIO } from '../../../../../../lib/newsletter/content'

export const dynamic = 'force-dynamic'

/**
 * Bilder für Newsletter-Mails als JPEG (WebP zeigt Outlook für Windows nicht an).
 * /forms/newsletter/bild/<media-id>?v=<stand> → 2× Mail-Breite, JPEG, lange cachebar.
 */
const cache = new Map<string, Buffer>()
const NO_STORE = { 'Cache-Control': 'no-store' }
const MAX = 40

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^\d{1,10}$/.test(id)) return new Response('Nicht gefunden', { status: 404, headers: NO_STORE })
  // Cache-Schlüssel aus dem echten Stand des Bildes (nicht aus ?v=): Sonst könnte jeder mit
  // beliebigen ?v=-Werten unbegrenzt teure Bildberechnungen auslösen.
  const p = await payloadClient()
  const m = await p.findByID({ collection: 'media', id: Number(id), depth: 0, disableErrors: true })
  if (!m?.filename || !(m.mimeType || '').startsWith('image/')) return new Response('Nicht gefunden', { status: 404, headers: NO_STORE })
  const key = `${id}:${m.updatedAt}`
  let buf = cache.get(key)
  if (!buf) {
    if (scopeLimited('nl-bild', req, 60, 10 * 60_000, 600)) return new Response('Zu viele Anfragen', { status: 429, headers: { ...NO_STORE, 'Retry-After': '600' } })
    const dir = process.env.MEDIA_DIR || path.resolve(process.cwd(), 'media')
    const file = path.join(dir, path.basename(m.filename))
    try {
      const src = await fs.readFile(file)
      let img = sharp(src).rotate()
      const meta = await img.metadata()
      const w = meta.width || 0
      const h = meta.height || 0
      // Sehr hohe Flyer auf 4:5 zuschneiden, Ausschnitt um den Fokuspunkt aus dem OS
      if (w && h > w * MAX_RATIO) {
        const ch = Math.round(w * MAX_RATIO)
        const fy = typeof m.focalY === 'number' ? m.focalY / 100 : 0.5
        const top = Math.max(0, Math.min(h - ch, Math.round(h * fy - ch / 2)))
        img = sharp(await img.toBuffer()).extract({ left: 0, top, width: w, height: ch })
      }
      buf = await img.resize({ width: IMG_W * 2, withoutEnlargement: true }).flatten({ background: '#000000' }).jpeg({ quality: 82, progressive: true, mozjpeg: true }).toBuffer()
    } catch {
      return new Response('Nicht gefunden', { status: 404, headers: NO_STORE })
    }
    cache.set(key, buf)
    if (cache.size > MAX) cache.delete(cache.keys().next().value!)
  }
  return new Response(new Uint8Array(buf), {
    headers: {
      'Content-Type': 'image/jpeg',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Content-Length': String(buf.length),
    },
  })
}

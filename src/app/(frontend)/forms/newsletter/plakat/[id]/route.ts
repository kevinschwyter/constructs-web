import sharp, { type OverlayOptions } from 'sharp'
import { payloadClient } from '../../../../../../lib/payload'
import { scopeLimited } from '../../../../../../lib/rate'
import { POSTER_H, POSTER_W, posterData } from '../../../../../../lib/newsletter/content'

export const dynamic = 'force-dynamic'

/**
 * Ersatz-Plakat für Events ohne Flyer: schwarz/anthrazit, feine helle Linien, Titel weiss.
 * Querformat 2× Mail-Breite (1072 × 600). Der Titel wird per Pango auf die Fläche eingepasst
 * (Schriftgrösse automatisch, Umbruch nach Wörtern), es wird nie etwas abgeschnitten.
 * /forms/newsletter/plakat/<event-id>?v=<stand>
 */
const cache = new Map<string, Buffer>()
const NO_STORE = { 'Cache-Control': 'no-store' }
const MAX = 40
const W = POSTER_W * 2
const H = POSTER_H * 2
const PAD = 72

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const FONT = 'Inter Display, Inter, Helvetica Neue, Arial, DejaVu Sans, sans'

/** Text mit Pango rendern. Mit `height` wird die Schriftgrösse automatisch eingepasst. */
async function text(markup: string, width: number, height: number | null, font: string, align: 'left' | 'right' = 'left') {
  return sharp({ text: { text: markup, font, width, ...(height ? { height } : {}), rgba: true, align, wrap: 'word' } }).png().toBuffer({ resolveWithObject: true })
}

async function render(d: { title: string; date: string; meta: string; label?: string }) {
  // Hintergrund: Anthrazit-Verlauf, feine Linien, Eck-Klammern (Markenlook der Webseite)
  const bg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
<defs>
<radialGradient id="g" cx="0.22" cy="0.18" r="1.1"><stop offset="0" stop-color="#2a2a2a"/><stop offset="0.55" stop-color="#121212"/><stop offset="1" stop-color="#050505"/></radialGradient>
<linearGradient id="l" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.5" stop-color="#fff" stop-opacity="0.35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
</defs>
<rect width="${W}" height="${H}" fill="url(#g)"/>
<g stroke="#ffffff" stroke-opacity="0.06" stroke-width="1">${Array.from({ length: 11 }, (_, i) => `<line x1="0" y1="${(i + 1) * 50}" x2="${W}" y2="${(i + 1) * 50}"/>`).join('')}</g>
<rect x="0" y="${H - 132}" width="${W}" height="1.5" fill="url(#l)"/>
<g fill="none" stroke="#ffffff" stroke-opacity="0.7" stroke-width="3">
<path d="M32 64 V32 H64"/><path d="M${W - 64} 32 H${W - 32} V64"/><path d="M32 ${H - 64} V${H - 32} H64"/><path d="M${W - 64} ${H - 32} H${W - 32} V${H - 64}"/>
</g></svg>`)
  const inner = W - PAD * 2
  const top = await text(`<span foreground="#ffffff" letter_spacing="6000" font_weight="bold">CONSTRUCTS</span>`, 400, null, `${FONT} Bold 15`)
  const label = d.label ? await text(`<span foreground="#bdbdbd" letter_spacing="5000">${esc(d.label.toUpperCase())}</span>`, 460, null, `${FONT} 15`, 'right') : null
  // Titel: Pango passt die Schriftgrösse in die Box ein (Breite und Höhe fix)
  const title = await text(`<span foreground="#ffffff" font_weight="800" letter_spacing="-1000">${esc(d.title.toUpperCase())}</span>`, inner, 236, `${FONT} Heavy`)
  const bottom = await text(`<span foreground="#cfcfcf" letter_spacing="4000">${esc(d.date.toUpperCase())}</span>${d.meta ? `<span foreground="#8a8a8a" letter_spacing="4000">  ·  ${esc(d.meta.toUpperCase())}</span>` : ''}`, inner, null, `${FONT} 14`)
  const layers: OverlayOptions[] = [
    { input: top.data, left: PAD, top: 76 },
    { input: title.data, left: PAD, top: Math.round(150 + (236 - title.info.height) / 2) },
    { input: bottom.data, left: PAD, top: H - 100 },
  ]
  if (label) layers.push({ input: label.data, left: W - PAD - label.info.width, top: 76 })
  return sharp(bg).composite(layers).jpeg({ quality: 86, progressive: true, mozjpeg: true }).toBuffer()
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^\d{1,10}$/.test(id)) return new Response('Nicht gefunden', { status: 404, headers: NO_STORE })
  // Cache-Schlüssel aus dem echten Stand des Events (nicht aus ?v=), siehe bild/[id]
  const p = await payloadClient()
  const e = await p.findByID({ collection: 'events', id: Number(id), depth: 1, disableErrors: true })
  if (!e || e._status !== 'published') return new Response('Nicht gefunden', { status: 404, headers: NO_STORE })
  const key = `${id}:${e.updatedAt}`
  let buf = cache.get(key)
  if (!buf) {
    if (scopeLimited('nl-bild', req, 60, 10 * 60_000, 600)) return new Response('Zu viele Anfragen', { status: 429, headers: { ...NO_STORE, 'Retry-After': '600' } })
    try {
      buf = await render(posterData(e))
    } catch (err) {
      p.logger.error({ err }, 'Newsletter: Ersatz-Plakat konnte nicht erzeugt werden')
      return new Response('Fehler', { status: 500, headers: NO_STORE })
    }
    cache.set(key, buf)
    if (cache.size > MAX) cache.delete(cache.keys().next().value!)
  }
  return new Response(new Uint8Array(buf), {
    headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=31536000, immutable', 'Content-Length': String(buf.length) },
  })
}

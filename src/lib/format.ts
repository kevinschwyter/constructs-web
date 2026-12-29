import type { Media, Venue } from '../payload-types'

const TZ = 'Europe/Zurich'
export const SITE_URL = (process.env.NEXT_PUBLIC_SERVER_URL || 'https://www.constructs.ch').replace(/\/$/, '')
export const abs = (p = '/') => (p.startsWith('http') ? p : `${SITE_URL}${p.startsWith('/') ? '' : '/'}${p}`)

const f = (d: string | Date, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('de-CH', { timeZone: TZ, ...o }).format(new Date(d))
export const fmtDate = (d: string | Date) => f(d, { day: '2-digit', month: '2-digit', year: 'numeric' })
export const fmtDayMonth = (d: string | Date) => f(d, { day: '2-digit', month: '2-digit' })
export const fmtYear = (d: string | Date) => f(d, { year: 'numeric' })
export const fmtWeekday = (d: string | Date) => f(d, { weekday: 'long' })
export const fmtTime = (d: string | Date) => f(d, { hour: '2-digit', minute: '2-digit' })
export const fmtLong = (d: string | Date) => f(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

export const fmtDayMonthYear = (d: string | Date) => f(d, { day: 'numeric', month: 'long', year: 'numeric' })

/** ISO 8601 in Schweizer Ortszeit mit Offset, z. B. 2026-12-26T22:00:00+01:00 (für JSON-LD). */
export function isoZurich(d: string | Date): string {
  const date = new Date(d)
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
      .formatToParts(date)
      .map((x) => [x.type, x.value]),
  )
  const local = `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}`
  const off = Math.round((Date.parse(`${local}Z`) - Math.floor(date.getTime() / 1000) * 1000) / 60000)
  const sign = off >= 0 ? '+' : '-'
  const a = Math.abs(off)
  return `${local}${sign}${String(Math.floor(a / 60)).padStart(2, '0')}:${String(a % 60).padStart(2, '0')}`
}

/** Text für Meta-Beschreibungen kürzen, ohne Wort abzuschneiden. */
export function clip(s: string, max = 158): string {
  const t = s.replace(/\s+/g, ' ').trim()
  if (t.length <= max) return t
  const cut = t.slice(0, max - 1)
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), max - 20)).replace(/[\s,;:.–-]+$/, '')}…`
}

/** Preis ohne «CHF»: ganze Franken ohne Rappen (25), sonst immer zwei Stellen (39.90). */
export const fmtPrice = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2))

export const isMedia = (m: unknown): m is Media => !!m && typeof m === 'object' && 'url' in (m as object)
export const isVenue = (v: unknown): v is Venue => !!v && typeof v === 'object' && 'name' in (v as object)

/** Eigene Medien-URLs relativ machen (für next/image und unabhängig von der Domain). */
export const rel = (u: string | null) => (u ? u.replace(/^https?:\/\/[^/]+(?=\/api\/media\/)/, '') : u)

/** Beste Bild-URL einer bestimmten Grösse, mit Fallback auf das Original. */
export function mediaUrl(m: unknown, size?: 'thumb' | 'card' | 'hero' | 'og'): string | null {
  if (!isMedia(m)) return null
  const s = size ? m.sizes?.[size]?.url : null
  return rel(s || m.url || null)
}

export function mapsUrl(v: Venue): string {
  // Off-Location: nie die geheime Adresse in den Link packen, nur Name und Ort
  if (v.secretLocation) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([v.name, v.city].filter(Boolean).join(', '))}`
  if (v.mapsUrl) return v.mapsUrl
  const q = [v.name, v.street, `${v.zip || ''} ${v.city || ''}`.trim()].filter(Boolean).join(', ')
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`
}

export const venueLine = (v: unknown) => {
  if (!isVenue(v)) return ''
  return [v.name, v.secretLocation ? 'Location folgt' : v.city].filter(Boolean).join(', ')
}

export function isExternal(href: string) {
  return /^https?:\/\//.test(href) && !href.startsWith(SITE_URL)
}

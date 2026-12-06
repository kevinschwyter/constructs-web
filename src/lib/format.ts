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

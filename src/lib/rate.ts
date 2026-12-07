import crypto from 'crypto'

const hits = new Map<string, number[]>()

function bump(key: string, max: number, windowMs: number): boolean {
  const now = Date.now()
  const arr = (hits.get(key) || []).filter((t) => now - t < windowMs)
  arr.push(now)
  hits.set(key, arr)
  if (hits.size > 5000) for (const [k, v] of hits) if (now - v[v.length - 1] > windowMs) hits.delete(k)
  return arr.length > max
}

const hash = (s: string) => crypto.createHash('sha256').update(s + (process.env.RATE_SALT || process.env.PAYLOAD_SECRET || '')).digest('hex').slice(0, 24)

/**
 * Einfaches In-Memory-Rate-Limit pro IP (gehasht, keine IP-Speicherung).
 * Die IP aus X-Forwarded-For kann ein Angreifer selbst setzen. Deshalb gibt es
 * zusätzlich eine Obergrenze pro Formular über alle Absender (`globalMax`).
 */
export function rateLimited(req: Request, max = 5, windowMs = 10 * 60 * 1000, globalMax = max * 10): boolean {
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'local'
  const scope = new URL(req.url).pathname
  const perIp = bump(`ip:${scope}:${hash(ip)}`, max, windowMs)
  const global = bump(`all:${scope}`, globalMax, windowMs)
  return perIp || global
}

/** Limit pro Schlüssel (z. B. E-Mail-Adresse), damit niemand mit Bestätigungsmails zugespammt wird. */
export function keyLimited(key: string, max = 3, windowMs = 60 * 60 * 1000): boolean {
  return bump(`key:${hash(key)}`, max, windowMs)
}

/** Formular-Body lesen, aber höchstens `maxBytes` (Schutz vor Riesen-Anfragen). */
export async function readJson(req: Request, maxBytes = 20_000): Promise<Record<string, unknown> | null> {
  const len = Number(req.headers.get('content-length') || 0)
  if (len > maxBytes) return null
  const text = await req.text().catch(() => '')
  if (text.length > maxBytes) return null
  try {
    const v = JSON.parse(text)
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {}
  } catch {
    return {}
  }
}

export const isEmail = (s: unknown): s is string => typeof s === 'string' && s.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)
export const clean = (s: unknown, max = 2000) => (typeof s === 'string' ? s.trim().slice(0, max) : '')
export const escHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

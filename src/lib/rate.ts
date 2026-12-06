import crypto from 'crypto'

const hits = new Map<string, number[]>()

/** Einfaches In-Memory-Rate-Limit pro IP (gehasht, keine IP-Speicherung). */
export function rateLimited(req: Request, max = 5, windowMs = 10 * 60 * 1000): boolean {
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'local'
  const key = crypto.createHash('sha256').update(ip + (process.env.RATE_SALT || process.env.PAYLOAD_SECRET || '')).digest('hex').slice(0, 24)
  const now = Date.now()
  const arr = (hits.get(key) || []).filter((t) => now - t < windowMs)
  arr.push(now)
  hits.set(key, arr)
  if (hits.size > 5000) for (const [k, v] of hits) if (now - v[v.length - 1] > windowMs) hits.delete(k)
  return arr.length > max
}

export const isEmail = (s: unknown): s is string => typeof s === 'string' && s.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)
export const clean = (s: unknown, max = 2000) => (typeof s === 'string' ? s.trim().slice(0, max) : '')
export const escHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

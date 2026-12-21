import crypto from 'crypto'

const hits = new Map<string, number[]>()
let lastSweep = 0
const MAX_WINDOW = 60 * 60 * 1000 // längstes verwendetes Zeitfenster

function bump(key: string, max: number, windowMs: number): boolean {
  const now = Date.now()
  const arr = (hits.get(key) || []).filter((t) => now - t < windowMs)
  arr.push(now)
  if (arr.length > max + 1) arr.splice(0, arr.length - (max + 1)) // Speicher pro Schlüssel begrenzen
  hits.set(key, arr)
  // Aufräumen höchstens alle 30 s (nicht bei jeder Anfrage über alle Einträge laufen)
  if (hits.size > 5000 && now - lastSweep > 30_000) {
    lastSweep = now
    for (const [k, v] of hits) if (now - v[v.length - 1] > MAX_WINDOW) hits.delete(k)
    if (hits.size > 100_000) hits.clear() // Notbremse gegen Speicherüberlauf durch gefälschte IPs
  }
  return arr.length > max
}

/**
 * Regelmässig aufräumen, auch ohne neue Anfragen: Die Datenschutzerklärung (Ziffer 2.1) sagt, dass die
 * Kurzwerte spätestens nach einer Stunde gelöscht werden. `unref`, damit der Timer keinen Prozess am Leben hält.
 */
const SWEEP_MS = 60_000
setInterval(() => {
  const now = Date.now()
  for (const [k, v] of hits) if (now - v[v.length - 1] >= MAX_WINDOW) hits.delete(k)
}, SWEEP_MS).unref?.()

const hash = (s: string) => crypto.createHash('sha256').update(s + (process.env.RATE_SALT || process.env.PAYLOAD_SECRET || '')).digest('hex').slice(0, 24)

/**
 * Client-IP für Rate-Limits. Standard: erster Eintrag in X-Forwarded-For (kann ein Angreifer
 * selbst setzen, deshalb gibt es zusätzlich globale Obergrenzen). Beim echten Hoster
 * TRUSTED_PROXY_HOPS auf die Anzahl eigener Proxys setzen (meist 1): Dann zählt der Eintrag,
 * den der eigene Proxy angehängt hat, und der ist nicht fälschbar.
 */
export function clientIp(req: { headers: Headers }): string {
  const xff = (req.headers.get('x-forwarded-for') || '').split(',').map((s) => s.trim()).filter(Boolean)
  const hops = Math.floor(Number(process.env.TRUSTED_PROXY_HOPS) || 0)
  if (hops > 0 && xff.length) return xff[Math.max(0, xff.length - hops)]
  return xff[0] || req.headers.get('x-real-ip') || 'local'
}

/**
 * Einfaches In-Memory-Rate-Limit pro IP (gehasht, keine IP-Speicherung).
 * Die IP aus X-Forwarded-For kann ein Angreifer selbst setzen. Deshalb gibt es
 * zusätzlich eine Obergrenze pro Formular über alle Absender (`globalMax`).
 */
export function rateLimited(req: Request, max = 5, windowMs = 10 * 60 * 1000, globalMax = max * 10): boolean {
  const scope = new URL(req.url).pathname
  const perIp = bump(`ip:${scope}:${hash(clientIp(req))}`, max, windowMs)
  const global = bump(`all:${scope}`, globalMax, windowMs)
  return perIp || global
}

/** Limit pro Schlüssel (z. B. Klickzähler pro Link und IP, Testmails pro Benutzer). */
export function keyLimited(key: string, max = 3, windowMs = 60 * 60 * 1000): boolean {
  return bump(`key:${hash(key)}`, max, windowMs)
}

/** Rate-Limit für einen beliebigen Bereich (z. B. Login im OS): pro IP und global. */
export function scopeLimited(scope: string, req: { headers: Headers }, max: number, windowMs: number, globalMax: number): boolean {
  const perIp = bump(`ip:${scope}:${hash(clientIp(req))}`, max, windowMs)
  const global = bump(`all:${scope}`, globalMax, windowMs)
  return perIp || global
}

/**
 * Body als Text lesen, aber höchstens `maxBytes`. Liest den Stream stückweise und bricht ab,
 * sobald die Grenze überschritten ist (auch ohne Content-Length, z. B. bei chunked Uploads).
 * Gibt null zurück, wenn der Body zu gross ist.
 */
export async function readText(req: Request, maxBytes: number): Promise<string | null> {
  const len = Number(req.headers.get('content-length') || 0)
  if (len > maxBytes) return null
  if (!req.body) return ''
  const reader = req.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > maxBytes) {
        await reader.cancel().catch(() => {})
        return null
      }
      chunks.push(value)
    }
  } catch {
    return ''
  }
  return Buffer.concat(chunks).toString('utf8')
}

/** Formular-Body lesen, aber höchstens `maxBytes` (Schutz vor Riesen-Anfragen). */
export async function readJson(req: Request, maxBytes = 20_000): Promise<Record<string, unknown> | null> {
  const text = await readText(req, maxBytes)
  if (text === null) return null
  try {
    const v = JSON.parse(text)
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {}
  } catch {
    return {}
  }
}

/**
 * Dieselbe Regel wie Payloads Feldtyp «email» (payload/dist/fields/validations.js), damit eine Adresse, die das
 * Formular annimmt, nie erst beim Speichern scheitert (sonst 500 bzw. irreführende Meldung).
 */
const PAYLOAD_EMAIL = /^(?!.*\.\.)[\w!#$%&'*+/=?^`{|}~-](?:[\w!#$%&'*+/=?^`{|}~.-]*[\w!#$%&'*+/=?^`{|}~-])?@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*\.[a-z]{2,}$/i

/**
 * Prüft und vereinheitlicht eine E-Mail-Adresse; `null` = ungültig.
 * Umlaut-Domains (info@müller.ch) werden in die ASCII-Form (Punycode, info@xn--mller-kva.ch) umgewandelt:
 * So versteht sie jeder Mailserver, Payload speichert sie, und dieselbe Adresse gibt es nur einmal.
 * Umlaute vor dem @ (jürg@…) brauchen SMTPUTF8, das nicht jeder Mailserver kann: abgelehnt, mit Hinweis.
 */
export function normalizeEmail(s: unknown): string | null {
  if (typeof s !== 'string') return null
  const t = s.trim()
  const at = t.lastIndexOf('@')
  if (at < 1 || t.length > 254) return null
  const local = t.slice(0, at)
  let domain = t.slice(at + 1)
  if (!domain || /[\s/?#:@[\]\\%]/.test(domain)) return null
  if (/[^\x00-\x7f]/.test(domain)) {
    try {
      domain = new URL(`http://${domain}`).hostname // WHATWG-URL wandelt IDN in Punycode um
    } catch {
      return null
    }
  }
  const out = `${local}@${domain.toLowerCase()}`
  return out.length <= 200 && PAYLOAD_EMAIL.test(out) ? out : null
}

/** Meldung für ungültige Adressen, mit Hinweis bei Umlauten vor dem @. */
export const emailError = (s: unknown) =>
  typeof s === 'string' && /[^\x00-\x7f]/.test(s.slice(0, Math.max(0, s.lastIndexOf('@'))))
    ? 'Bitte gib eine gültige E-Mail-Adresse ein. Umlaute und Sonderzeichen vor dem @ können wir leider nicht verarbeiten.'
    : 'Bitte gib eine gültige E-Mail-Adresse ein.'

export const clean = (s: unknown, max = 2000) => (typeof s === 'string' ? s.trim().slice(0, max) : '')
export const escHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

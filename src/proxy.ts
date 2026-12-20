import { createHash, timingSafeEqual } from 'crypto'
import { NextResponse, type NextRequest } from 'next/server'
import { scopeLimited } from './lib/rate'
import { UPLOAD_REQUEST_MAX_BYTES, UPLOAD_TOO_BIG } from './lib/uploadLimit'

/**
 * Läuft vor jeder Anfrage (ausser statischen Next-Dateien und Bildoptimierer).
 * - SITE_PASSWORD gesetzt  -> ganze Seite hinter Passwort (Browser-Login, Benutzer beliebig)
 * - NOINDEX=1              -> Header "X-Robots-Tag: noindex" auf allen Antworten
 * - Login und «Passwort vergessen» im OS: Rate-Limit pro IP (zusätzlich zur Kontosperre nach 5 Fehlversuchen)
 * Auf der echten Webseite SITE_PASSWORD und NOINDEX weglassen.
 */
export function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname
  if (process.env.DEBUG_REQUESTS === '1') {
    // Nur Methode, Pfad (ohne Query: dort stehen Tokens) und User-Agent, keine IP
    console.log(`[req] ${req.method} ${path} host=${req.headers.get('host')} ua=${req.headers.get('user-agent')}`)
  }
  // Öffentlich, auch bei Passwortschutz: Health-Check und Bilddateien
  // (der Next-Bildoptimierer lädt /api/media/file/... intern ohne Passwort)
  if (path === '/healthz' || path.startsWith('/api/media/file/')) return next()

  // Zu grosse Anfragen früh abweisen (Next puffert Bodies bis 26 MB, siehe next.config.ts und lib/uploadLimit.ts).
  // 25 MB (+ Reserve) nur für Uploads im OS; Formulare brauchen wenige KB.
  const len = Number(req.headers.get('content-length') || 0)
  if (len > bodyLimit(path)) {
    const message = isMediaPath(path) ? UPLOAD_TOO_BIG : 'Anfrage zu gross.'
    return NextResponse.json({ errors: [{ message }], error: message }, { status: 413, headers: { 'Cache-Control': 'no-store' } })
  }

  // www.constructs.ch und constructs.ch: alles auf die Adresse aus NEXT_PUBLIC_SERVER_URL bündeln
  // (sonst doppelte Inhalte bei Google und gesperrte Speichern-Klicks im OS wegen CSRF-Schutz)
  const canonical = canonicalRedirect(req)
  if (canonical) return canonical

  const password = process.env.SITE_PASSWORD
  if (password && !mailPublic(req, path) && !basicAuthOk(req.headers.get('authorization'), password)) {
    return new NextResponse('Private Testversion – Passwort erforderlich.', {
      status: 401,
      headers: {
        'WWW-Authenticate': 'Basic realm="CONSTRUCTS Testversion", charset="UTF-8"',
        'X-Robots-Tag': 'noindex, nofollow',
        'Cache-Control': 'no-store',
      },
    })
  }

  if (req.method === 'POST') {
    // Brute-Force-Bremse fürs OS-Login: 10 Versuche pro IP in 15 Min.
    if (path === '/api/users/login' && scopeLimited('login', req, 10, 15 * 60_000, 300)) {
      return tooMany('Zu viele Anmeldeversuche. Bitte in 15 Minuten nochmals versuchen.')
    }
    // «Passwort vergessen» verschickt Mails: 3 pro IP und Stunde, 20 insgesamt (Schutz vor Mail-Bombing)
    if (path === '/api/users/forgot-password' && scopeLimited('forgot', req, 3, 60 * 60_000, 20)) {
      return tooMany('Zu viele Anfragen. Bitte später nochmals versuchen.')
    }
  }
  return next()
}

const MB = 1024 * 1024
const isMediaPath = (path: string) => path === '/api/media' || path.startsWith('/api/media/')
function bodyLimit(path: string) {
  if (isMediaPath(path)) return UPLOAD_REQUEST_MAX_BYTES
  if (path.startsWith('/forms/')) return 64 * 1024
  return 10 * MB
}

/**
 * Auch mit SITE_PASSWORD (Testversion) offen, weil Mailprogramme kein Passwort mitsenden:
 * Bilder in Newsletter-Mails (Flyer, Ersatzplakat, Logo; dieselben Bilder sind über /api/media/file ohnehin offen)
 * und die Ein-Klick-Abmeldung per POST (RFC 8058; braucht das geheime Token, verrät nichts).
 * Bestätigungs- und Abmeldeseiten bleiben hinter dem Passwort.
 */
function mailPublic(req: NextRequest, path: string) {
  if (req.method === 'GET' || req.method === 'HEAD') {
    return /^\/forms\/newsletter\/(bild|plakat)\/\d{1,10}$/.test(path) || path === '/logo-512.png'
  }
  return req.method === 'POST' && path === '/forms/newsletter/abmelden'
}

let canonicalUrl: URL | null | undefined
function canonicalRedirect(req: NextRequest) {
  if (canonicalUrl === undefined) {
    try {
      canonicalUrl = process.env.NEXT_PUBLIC_SERVER_URL ? new URL(process.env.NEXT_PUBLIC_SERVER_URL) : null
    } catch {
      canonicalUrl = null
    }
  }
  if (!canonicalUrl) return null
  const host = (req.headers.get('x-forwarded-host') || req.headers.get('host') || '').split(',')[0].trim().toLowerCase()
  const want = canonicalUrl.host.toLowerCase()
  // Nur die www-/ohne-www-Variante derselben Domain umleiten (localhost, Render-Adresse usw. bleiben unberührt)
  if (!host || host === want || (host !== `www.${want}` && `www.${host}` !== want)) return null
  const target = new URL(req.nextUrl.pathname + req.nextUrl.search, canonicalUrl.origin)
  return NextResponse.redirect(target, 308)
}

function next() {
  const res = NextResponse.next()
  if (process.env.NOINDEX === '1') res.headers.set('X-Robots-Tag', 'noindex, nofollow')
  return res
}

function tooMany(message: string) {
  return NextResponse.json({ errors: [{ message }] }, { status: 429, headers: { 'Retry-After': '900', 'Cache-Control': 'no-store' } })
}

/** Basic Auth prüfen: Benutzername egal, Passwort-Vergleich in konstanter Zeit (auch bei unterschiedlicher Länge). */
function basicAuthOk(header: string | null, password: string): boolean {
  if (!header || !/^basic /i.test(header)) return false
  let decoded: string
  try {
    decoded = Buffer.from(header.slice(6).trim(), 'base64').toString('utf8')
  } catch {
    return false
  }
  const i = decoded.indexOf(':')
  if (i < 0) return false
  const digest = (s: string) => createHash('sha256').update(s, 'utf8').digest()
  return timingSafeEqual(digest(decoded.slice(i + 1)), digest(password))
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon).*)'],
}

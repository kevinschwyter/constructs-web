import { NextResponse, type NextRequest } from 'next/server'

/**
 * Testversion / Staging:
 * - SITE_PASSWORD gesetzt  -> ganze Seite hinter Passwort (Browser-Login, Benutzer beliebig)
 * - NOINDEX=1              -> Header "X-Robots-Tag: noindex" auf allen Antworten
 * Auf der echten Webseite beide Variablen weglassen.
 */
export function proxy(req: NextRequest) {
  if (process.env.DEBUG_REQUESTS === '1') {
    console.log(`[req] ${req.method} ${req.nextUrl.pathname} host=${req.headers.get('host')} ua=${req.headers.get('user-agent')}`)
  }
  const path = req.nextUrl.pathname
  // Öffentlich, auch bei Passwortschutz: Health-Check und Bilddateien
  // (der Next-Bildoptimierer lädt /api/media/file/... intern ohne Passwort)
  if (path === '/healthz' || path.startsWith('/api/media/file/')) {
    const res = NextResponse.next()
    if (process.env.NOINDEX === '1') res.headers.set('X-Robots-Tag', 'noindex, nofollow')
    return res
  }
  const password = process.env.SITE_PASSWORD
  if (password) {
    const header = req.headers.get('authorization') || ''
    let ok = false
    if (header.startsWith('Basic ')) {
      try {
        const decoded = atob(header.slice(6))
        const pass = decoded.slice(decoded.indexOf(':') + 1)
        ok = safeEqual(pass, password)
      } catch {
        ok = false
      }
    }
    if (!ok) {
      return new NextResponse('Private Testversion – Passwort erforderlich.', {
        status: 401,
        headers: {
          'WWW-Authenticate': 'Basic realm="CONSTRUCTS Testversion", charset="UTF-8"',
          'X-Robots-Tag': 'noindex, nofollow',
        },
      })
    }
  }
  const res = NextResponse.next()
  if (process.env.NOINDEX === '1') res.headers.set('X-Robots-Tag', 'noindex, nofollow')
  return res
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false
  let r = 0
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return r === 0
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon).*)'],
}

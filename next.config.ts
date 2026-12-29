import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

// Render setzt RENDER_EXTERNAL_URL automatisch (Testversion ohne eigene Domain)
if (!process.env.NEXT_PUBLIC_SERVER_URL && process.env.RENDER_EXTERNAL_URL) {
  process.env.NEXT_PUBLIC_SERVER_URL = process.env.RENDER_EXTERNAL_URL
}

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

/*
 * Content-Security-Policy
 * -----------------------
 * Kompromiss (bewusst): script-src erlaubt 'unsafe-inline'. Grund: Alle Seiten werden statisch
 * vorgerendert (ISR); Next.js schreibt pro Seite Inline-Skripte (Flight-Daten, Hydration), dazu kommt
 * das kleine Inline-Skript im Layout. Nonces würden jede Seite dynamisch machen (schlechter für
 * Ladezeit/Lighthouse), Hashes sind für Next-Inline-Skripte nicht stabil.
 * Was die CSP trotzdem leistet: Skripte nur von der eigenen Domain und den unten genannten
 * Tracking-Anbietern, kein eval, keine Plugins, kein <base>-Hijacking, Formulare nur an die eigene
 * Domain, kein Einbetten auf fremden Seiten, Daten nur an die eigene Domain und die Tracker.
 * Schutz vor XSS selbst liegt bei React (escaped alles) und der Link-Validierung im OS.
 *
 * Tracker (laden erst nach Opt-in im Cookie-Banner): GA4/gtag, Google Tag Manager, Google Ads,
 * Meta-Pixel, TikTok-Pixel. Wer im GTM weitere Tags einbaut, muss deren Hosts hier ergänzen;
 * «Benutzerdefiniertes HTML/JavaScript» im GTM mit eval funktioniert absichtlich nicht.
 */
const TRACKING = {
  script: ['https://www.googletagmanager.com', 'https://www.google-analytics.com', 'https://www.googleadservices.com', 'https://googleads.g.doubleclick.net', 'https://www.google.com', 'https://connect.facebook.net', 'https://analytics.tiktok.com'],
  connect: ['https://*.google-analytics.com', 'https://*.analytics.google.com', 'https://www.googletagmanager.com', 'https://www.google.com', 'https://googleads.g.doubleclick.net', 'https://www.facebook.com', 'https://connect.facebook.net', 'https://analytics.tiktok.com', 'https://analytics-ipv6.tiktokw.us'],
  img: ['https://*.google-analytics.com', 'https://www.googletagmanager.com', 'https://googleads.g.doubleclick.net', 'https://www.google.com', 'https://www.google.ch', 'https://www.facebook.com', 'https://analytics.tiktok.com'],
  frame: ['https://www.googletagmanager.com', 'https://td.doubleclick.net'],
}

const csp = (d: Record<string, string[]>) => Object.entries(d).map(([k, v]) => [k, ...v].join(' ')).join('; ')

/** Webseite (alles ausser /os und /api) */
const siteCsp = csp({
  'default-src': ["'self'"],
  'script-src': ["'self'", "'unsafe-inline'", ...TRACKING.script],
  'style-src': ["'self'", "'unsafe-inline'"],
  'img-src': ["'self'", 'data:', 'blob:', ...TRACKING.img],
  'font-src': ["'self'", 'data:'],
  'connect-src': ["'self'", ...TRACKING.connect],
  'media-src': ["'self'", 'blob:'],
  'frame-src': ["'self'", ...TRACKING.frame],
  'worker-src': ["'self'", 'blob:'],
  'manifest-src': ["'self'"],
  'object-src': ["'none'"],
  'base-uri': ["'self'"],
  'form-action': ["'self'"],
  'frame-ancestors': ["'self'"], // eigene Domain: Live-Vorschau im OS
})

/** CONSTRUCTS OS (Payload-Admin): keine Tracker, kein Gravatar (Avatar 'default'). Newsletter-Vorschau = iframe mit srcdoc (erbt diese CSP). */
const adminCsp = csp({
  'default-src': ["'self'"],
  'script-src': ["'self'", "'unsafe-inline'"],
  'style-src': ["'self'", "'unsafe-inline'"],
  'img-src': ["'self'", 'data:', 'blob:'],
  'font-src': ["'self'", 'data:'],
  'connect-src': ["'self'"],
  'media-src': ["'self'", 'blob:'],
  'frame-src': ["'self'"], // Live-Vorschau
  'worker-src': ["'self'", 'blob:'],
  'manifest-src': ["'self'"],
  'object-src': ["'none'"],
  'base-uri': ["'self'"],
  'form-action': ["'self'"],
  'frame-ancestors': ["'self'"],
})

/** API-Antworten (JSON, CSV, Mediendateien): nichts ausführen, nur Bilder/Videos anzeigen. */
const apiCsp = csp({
  'default-src': ["'none'"],
  'img-src': ["'self'", 'data:'],
  'media-src': ["'self'"],
  'style-src': ["'unsafe-inline'"], // Bild-/Videoansicht des Browsers
  'base-uri': ["'none'"],
  'form-action': ["'none'"],
  'frame-ancestors': ["'self'"],
})

const security = [
  // HTTPS erzwingen (inkl. Subdomains), sobald SSL aktiv ist. Wird über http (lokal) ignoriert.
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), hid=(), browsing-topics=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Cross-Origin-Resource-Policy', value: 'same-site' },
  { key: 'X-Permitted-Cross-Domain-Policies', value: 'none' },
  { key: 'Content-Security-Policy', value: siteCsp },
]

const nextConfig: NextConfig = {
  poweredByHeader: false,
  compress: true,
  // Uploads im OS bis 25 MB (src/lib/uploadLimit.ts) + 1 MB Reserve für die Formularfelder.
  // Next puffert jeden Body bis zu dieser Grenze im Speicher: nicht erhöhen (Render Free: 512 MB RAM).
  // globalNotFound: 404 im Seitendesign auch für Adressen ohne passende Route (src/app/global-not-found.tsx)
  experimental: { proxyClientMaxBodySize: '26mb', globalNotFound: true },
  images: {
    formats: ['image/avif', 'image/webp'],
    localPatterns: [{ pathname: '/api/media/file/**' }, { pathname: '/**' }],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  async headers() {
    return [
      // Reihenfolge wichtig: Spätere Regeln überschreiben gleichnamige Header früherer Regeln.
      { source: '/:path*', headers: security },
      { source: '/os', headers: [{ key: 'Content-Security-Policy', value: adminCsp }, { key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
      { source: '/os/:path*', headers: [{ key: 'Content-Security-Policy', value: adminCsp }, { key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
      // API-Antworten (auch eingeloggte, mit Personendaten) nie zwischenspeichern; Mediendateien unten ausgenommen
      { source: '/api/:path*', headers: [{ key: 'Content-Security-Policy', value: apiCsp }, { key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
      { source: '/api/:path((?!media/file/[^/]+$).*)', headers: [{ key: 'Cache-Control', value: 'private, no-store' }] },
      // Formulare nie cachen; ausgenommen die Mail-Bilder (setzen ihren Cache-Header selbst: lange cachebar, Fehler no-store)
      { source: '/forms/:path((?!newsletter/(?:bild|plakat)/).*)', headers: [{ key: 'Cache-Control', value: 'private, no-store' }, { key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
      // Bilder in Newsletter-Mails: Webmail-Programme laden sie von fremden Domains (CORP sonst «same-site» = blockiert)
      { source: '/forms/newsletter/:kind(bild|plakat)/:id', headers: [{ key: 'Cross-Origin-Resource-Policy', value: 'cross-origin' }, { key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
      { source: '/logo-512.png', headers: [{ key: 'Cross-Origin-Resource-Policy', value: 'cross-origin' }] },
      {
        source: '/api/media/file/:path*',
        headers: [
          // Cache-Control setzt die Route selbst (Dateien lange, Fehler nie): src/app/(payload)/api/media/file/[filename]/route.ts
          // Bilder dürfen auch anderswo angezeigt werden (z. B. Mail-Programme, Social-Vorschau im Browser)
          { key: 'Cross-Origin-Resource-Policy', value: 'cross-origin' },
        ],
      },
    ]
  },
  async redirects() {
    return [
      { source: '/admin', destination: '/os', permanent: false },
      { source: '/login', destination: '/os/login', permanent: false },
      { source: '/dashboard', destination: '/os', permanent: false },
      { source: '/cms', destination: '/os', permanent: false },
      { source: '/legal', destination: '/impressum', permanent: true },
      { source: '/labels/sidequest', destination: '/events', permanent: false },
      { source: '/labels/students-zh', destination: '/events', permanent: false },
      { source: '/sidequest', destination: '/events', permanent: false },
      { source: '/students-zh', destination: '/events', permanent: false },
      { source: '/team', destination: '/ueber-uns#team', permanent: true },
      { source: '/partners', destination: '/ueber-uns#partner', permanent: true },
      { source: '/about', destination: '/ueber-uns', permanent: true },
      { source: '/projects', destination: '/projekte', permanent: true },
      { source: '/contact', destination: '/kontakt', permanent: true },
    ]
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }
    return webpackConfig
  },
  turbopack: { root: path.resolve(dirname) },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })

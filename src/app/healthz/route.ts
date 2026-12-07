// Health-Check für Hosting (Render, Uptime-Monitoring). Bewusst ohne Passwortschutz und ohne DB-Zugriff.
export const dynamic = 'force-dynamic'

export function GET() {
  if (process.env.DEBUG_REQUESTS === '1') console.log('[healthz] ok')
  return new Response('ok', { status: 200, headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } })
}

import type { MetadataRoute } from 'next'
import { abs } from '../lib/format'

export const dynamic = 'force-dynamic'

// Nicht crawlen: Admin, API (ausser Bilddateien), Formular-Endpunkte, Weiterleitungen/Klickzähler
const DISALLOW = ['/os$', '/os/', '/api/', '/forms/', '/go/', '/*/kalender.ics']
// Bilder unter /api/media/file/ müssen erreichbar bleiben (Google Bilder, Social-Vorschauen wie og:image)
const ALLOW = ['/', '/api/media/file/']

// KI-Suchmaschinen und -Assistenten bewusst erlauben (GEO: in ChatGPT, Perplexity, Claude, Gemini, Copilot auffindbar sein).
// Eine eigene Gruppe pro Bot ersetzt die *-Regeln, deshalb dieselben Sperren wiederholen.
const AI_BOTS = [
  'GPTBot', 'OAI-SearchBot', 'ChatGPT-User',
  'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'anthropic-ai',
  'PerplexityBot', 'Perplexity-User',
  'Google-Extended', 'GoogleOther',
  'Applebot', 'Applebot-Extended',
  'bingbot', 'DuckAssistBot', 'MistralAI-User', 'meta-externalagent', 'Amazonbot', 'CCBot', 'cohere-ai',
]

export default function robots(): MetadataRoute.Robots {
  // Staging/Vorschau nie indexieren
  if (process.env.NOINDEX === '1') return { rules: [{ userAgent: '*', disallow: '/' }] }
  return {
    rules: [
      { userAgent: '*', allow: ALLOW, disallow: DISALLOW },
      { userAgent: AI_BOTS, allow: ALLOW, disallow: DISALLOW },
    ],
    sitemap: abs('/sitemap.xml'),
  }
}

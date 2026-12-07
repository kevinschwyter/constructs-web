import type { MetadataRoute } from 'next'
import { abs } from '../lib/format'

export const dynamic = 'force-dynamic'

export default function robots(): MetadataRoute.Robots {
  // Staging/Vorschau nie indexieren
  if (process.env.NOINDEX === '1') return { rules: [{ userAgent: '*', disallow: '/' }] }
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: ['/os', '/api/', '/forms/', '/go/'] },
      // KI-Suchmaschinen ausdrücklich erlauben (GEO: in ChatGPT, Perplexity, Gemini auffindbar sein)
      { userAgent: ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'PerplexityBot', 'ClaudeBot', 'Claude-SearchBot', 'Google-Extended', 'Applebot-Extended'], allow: '/', disallow: ['/os', '/api/', '/forms/'] },
    ],
    sitemap: abs('/sitemap.xml'),
    host: abs('/'),
  }
}

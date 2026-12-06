import { abs, fmtLong, venueLine } from '../../lib/format'
import { getLabels, getSettings, getUpcomingEvents } from '../../lib/payload'

export const revalidate = 3600

/** GEO: kompakte, maschinenlesbare Zusammenfassung für KI-Assistenten (llmstxt.org). */
export async function GET() {
  const [s, labels, events] = await Promise.all([getSettings(), getLabels(), getUpcomingEvents(20)])
  const c = s.company || {}
  const out = [
    `# ${c.legalName || 'CONSTRUCTS GmbH'}`,
    '',
    `> ${s.description || 'Eventagentur aus Zürich für Raves, Clubnächte und Brand Experiences.'}`,
    '',
    `Sitz: ${[c.street, `${c.zip || ''} ${c.city || ''}`.trim()].filter(Boolean).join(', ')}, Schweiz. Kontakt: ${c.email || ''}. Einzugsgebiet: ${c.areaServed || 'Zürich'}.`,
    '',
    '## Labels',
    ...labels.map((l) => `- [${l.name}](${abs(`/labels/${l.slug}`)}): ${l.tagline || ''}${l.genre ? ` (${l.genre})` : ''}`),
    '',
    '## Kommende Events',
    ...(events.length ? events.map((e) => `- [${e.title}](${abs(`/events/${e.slug}`)}): ${fmtLong(e.startDate)}, ${venueLine(e.venue)}`) : ['- Neue Daten folgen.']),
    '',
    '## Leistungen',
    '- Eventproduktion, Artist Booking, Stage- & Lichtdesign, Bar & Hospitality, Brand Experience, Marketing & Design',
    '',
    '## Seiten',
    `- [Events](${abs('/events')})`,
    `- [Projekte](${abs('/projekte')})`,
    `- [Über uns](${abs('/ueber-uns')})`,
    `- [Kontakt](${abs('/kontakt')})`,
    `- [Impressum](${abs('/impressum')})`,
  ].join('\n')
  return new Response(out, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}

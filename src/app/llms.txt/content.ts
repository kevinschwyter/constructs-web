import type { Event, Label, Page } from '../../payload-types'
import { abs, fmtDate, fmtLong, fmtPrice, fmtTime, isVenue } from '../../lib/format'
import { getHome, getLabels, getPartners, getPastEvents, getProjects, getSettings, getTeam, getUpcomingEvents, payloadClient } from '../../lib/payload'
import { richTextToPlain } from '../../lib/schema'
import { isGroupPhoto } from '../../lib/team'

/**
 * Inhalte für /llms.txt (kurz) und /llms-full.txt (vollständig), nach llmstxt.org:
 * H1, Kurzbeschreibung als Zitat, Fakten, dann Abschnitte mit Linklisten; «Optional» am Ende.
 * Alles kommt aus dem OS, damit es nie veraltet.
 */

const STATUS: Record<string, string> = {
  onsale: 'Tickets im Vorverkauf',
  few: 'Letzte Tickets',
  soldout: 'Ausverkauft',
  soon: 'Vorverkauf startet bald',
  door: 'Tickets nur an der Abendkasse',
  free: 'Gästeliste / freier Eintritt',
  cancelled: 'Abgesagt',
  postponed: 'Verschoben',
}
const PROVIDER: Record<string, string> = { eventfrog: 'Eventfrog', beyondtickets: 'Beyond Tickets', ra: 'Resident Advisor', seetickets: 'See Tickets', ticketcorner: 'Ticketcorner', petzi: 'Petzi', own: 'eigener Shop' }

const labelOf = (e: Event) => (e.label && typeof e.label === 'object' ? (e.label as Label) : null)

function where(e: Event, full = false) {
  const v = isVenue(e.venue) ? e.venue : null
  if (!v) return 'Zürich'
  if (v.secretLocation) return `${v.name}, ${v.city || 'Zürich'} (genaue Adresse wird kurz vorher bekanntgegeben)`
  return full ? [v.name, v.street, [v.zip, v.city].filter(Boolean).join(' ')].filter(Boolean).join(', ') : [v.name, v.city].filter(Boolean).join(', ')
}

function ticketInfo(e: Event) {
  const parts = [STATUS[e.ticketStatus] || '']
  if (e.ticketStatus === 'soon' && e.presaleStart) parts[0] = `Vorverkauf ab ${fmtDate(e.presaleStart)}`
  if (e.priceFrom != null) parts.push(`ab CHF ${fmtPrice(e.priceFrom)}`)
  const prov = [...new Set((e.ticketLinks || []).map((t) => (t.provider ? PROVIDER[t.provider] : null)).filter(Boolean))]
  if (prov.length && !['soldout', 'cancelled'].includes(e.ticketStatus)) parts.push(`über ${prov.join(', ')}`)
  return parts.filter(Boolean).join(', ')
}

function eventLine(e: Event) {
  const l = labelOf(e)
  const time = `${fmtLong(e.startDate)}, ${fmtTime(e.startDate)}${e.endDate ? `–${fmtTime(e.endDate)}` : ''} Uhr`
  return `- [${e.title}${e.subtitle ? `: ${e.subtitle}` : ''}](${abs(`/events/${e.slug}`)}): ${time}, ${where(e)}.${l ? ` Label ${l.name}${l.genre ? ` (${l.genre})` : ''}.` : ''} ${ticketInfo(e)}.`
}

export async function buildLlms(full: boolean): Promise<string> {
  const [s, labels, upcoming, home] = await Promise.all([getSettings(), getLabels(), getUpcomingEvents(30), getHome()])
  const c = s.company || {}
  const name = s.siteName || 'CONSTRUCTS'
  const addr = [c.street, [c.zip, c.city].filter(Boolean).join(' ')].filter(Boolean).join(', ')
  const providers = [...new Set(upcoming.flatMap((e) => (e.ticketLinks || []).map((t) => (t.provider ? PROVIDER[t.provider] : null))).filter(Boolean))]
  const out: string[] = []
  const add = (...l: string[]) => out.push(...l)

  add(`# ${name}`, '', `> ${s.description || `${name} ist eine Eventagentur aus Zürich für Raves, Clubnächte und Brand Experiences.`}`, '')
  add(
    `${name} (${c.legalName || 'CONSTRUCTS GmbH'}) veranstaltet in Zürich eigene Techno-, Trance- und Bounce-Raves unter den Labels ${labels.map((l) => l.name).join(' und ')} und produziert Events für Venues und Brands.`,
    '',
    '## Fakten',
    '',
    `- Firma: ${c.legalName || 'CONSTRUCTS GmbH'}${addr ? `, ${addr}` : ''}, Schweiz${c.seat ? ` (Sitz ${c.seat})` : ''}`,
    ...(c.uid ? [`- UID: ${c.uid}${c.register ? `, ${c.register}` : ''}`] : []),
    ...(c.foundingYear ? [`- Gegründet: ${c.foundingYear}`] : []),
    ...(c.managers ? [`- Gesellschafter: ${c.managers}`] : []),
    `- Tätig in: ${c.areaServed || 'Zürich'}`,
    ...(c.email ? [`- Kontakt: ${c.email}${c.phone ? `, ${c.phone}` : ''}, Formular: ${abs('/kontakt')}`] : []),
    `- Tickets: online über den Ticket-Button auf der jeweiligen Eventseite${providers.length ? ` (aktuell über ${providers.join(', ')})` : ''}. Alle Daten: ${abs('/events')}`,
    `- Newsletter: ein gemeinsamer Newsletter für alle Events, Anmeldung auf der Webseite mit ausdrücklicher Einwilligung, jederzeit über den Abmeldelink in jeder Mail abmeldbar`,
    ...((s.socials || []).length ? [`- Social Media: ${(s.socials || []).map((x) => `${x.label} ${x.url}`).join(', ')}`] : []),
    '',
  )

  add('## Labels', '')
  for (const l of labels) {
    add(`- [${l.name}](${abs(`/labels/${l.slug}`)}): ${l.tagline || ''}${l.genre ? ` Sound: ${l.genre}.` : ''}${l.audience ? ` Alter: ${l.audience}.` : ''}`)
    if (full) {
      const d = richTextToPlain(l.description)
      if (d) add(...d.split('\n').map((x) => `  ${x}`))
      if (l.facts?.length) add(`  ${l.facts.map((f) => `${f.label}: ${f.value}`).join(' · ')}`)
      if (l.socials?.length) add(`  ${l.socials.map((x) => `${x.platform}: ${x.url}`).join(' · ')}`)
    }
  }
  add('')

  add('## Kommende Events', '')
  if (!upcoming.length) add('- Neue Daten folgen. Aktueller Stand immer unter ' + abs('/events'))
  for (const e of upcoming) {
    add(eventLine(e))
    if (full) {
      if (isVenue(e.venue) && !e.venue.secretLocation) add(`  Adresse: ${where(e, true)}`)
      if (e.lineup?.length) add(`  Line-up: ${e.lineup.map((a) => `${a.name}${a.note ? ` (${a.note})` : ''}`).join(', ')}`)
      if (e.ageLimit) add(`  Alter: ${e.ageLimit}`)
      const d = e.excerpt || richTextToPlain(e.description)
      if (d) add(`  ${d.replace(/\n/g, ' ')}`)
    }
  }
  add('')

  const services = (home.services || []).filter((x) => x.title)
  if (services.length) {
    add('## Leistungen für Brands und Venues', '')
    add(...services.map((x) => `- ${x.title}${x.text ? `: ${x.text}` : ''}`))
    add(`- Anfragen: ${abs('/kontakt')}`, '')
  }

  add('## Seiten', '')
  add(
    `- [Events und Tickets](${abs('/events')}): alle kommenden Events und das Archiv`,
    `- [Projekte](${abs('/projekte')}): Referenzen aus Eventproduktion, Stagedesign und Brand Experiences`,
    `- [Über uns](${abs('/ueber-uns')}): Agentur, Team und Partner`,
    `- [Kontakt](${abs('/kontakt')}): Anfragen für Events, Booking, Venues und Presse`,
    `- [Awareness](${abs('/awareness')}): Haltung und Hilfe an unseren Events`,
    '',
  )

  if (full) {
    const [past, projects, team, partners, pages] = await Promise.all([
      getPastEvents(40),
      getProjects(),
      getTeam(),
      getPartners(),
      payloadClient().then((p) => p.find({ collection: 'pages', where: { and: [{ _status: { equals: 'published' } }, { 'seo.noindex': { not_equals: true } }, { legalNotice: { not_equals: true } }] }, limit: 50, depth: 0 })),
    ])
    if (past.length) {
      add('## Vergangene Events', '')
      add(...past.map((e) => `- [${e.title}](${abs(`/events/${e.slug}`)}): ${fmtDate(e.startDate)}, ${where(e)}${e.recap ? `. ${e.recap}` : ''}`), '')
    }
    if (projects.length) {
      add('## Projekte', '')
      add(...projects.map((p) => `- [${p.title}](${abs(`/projekte/${p.slug}`)}): ${[p.dateLabel || (p.date ? fmtDate(p.date) : ''), p.location, p.client ? `Partner: ${p.client}` : '', p.summary].filter(Boolean).join('. ')}`), '')
    }
    const people = team.filter((t) => t.name && !isGroupPhoto(t))
    if (people.length) add('## Team', '', ...people.map((t) => `- ${t.name}${t.role ? `: ${t.role}` : ''}`), '')
    if (partners.length) add('## Partner (Venues und Brands)', '', partners.map((p) => p.name).join(', '), '')
    // FAQ aus Seiten-Blöcken (z. B. Awareness)
    const faqs = (pages.docs as Page[]).flatMap((p) =>
      (p.layout || []).flatMap((b) => (b.blockType === 'faq' ? ((b as { items?: { question: string; answer: string }[] }).items || []) : [])),
    )
    if (faqs.length) add('## Häufige Fragen', '', ...faqs.flatMap((q) => [`### ${q.question}`, '', q.answer, '']))
  }

  add('## Optional', '')
  if (!full) add(`- [Vollständige Fassung für KI-Assistenten](${abs('/llms-full.txt')}): alle Events mit Details, Archiv, Projekte und Team`)
  add(`- [Sitemap](${abs('/sitemap.xml')})`, `- [Impressum](${abs('/impressum')})`, `- [Datenschutz](${abs('/datenschutz')})`, `- [AGB](${abs('/agb')})`, '')
  return out.join('\n')
}

export const textResponse = (body: string) =>
  new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=0, s-maxage=3600' } })

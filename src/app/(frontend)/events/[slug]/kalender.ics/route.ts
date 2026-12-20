import { eventEndMs } from '../../../../../lib/eventTime'
import { redirectTo } from '../../../../../lib/redirect'
import { abs, isVenue } from '../../../../../lib/format'
import { getEvent } from '../../../../../lib/payload'
import { findEventSlugByPrefix } from '../../../../../lib/eventSlug'

const d = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/[,;]/g, (m) => `\\${m}`).replace(/\r?\n|\r/g, '\\n')

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const e = await getEvent(slug)
  if (!e) {
    const alt = await findEventSlugByPrefix(slug)
    return alt ? redirectTo(`/events/${alt}/kalender.ics`, 307) : new Response('Not found', { status: 404 })
  }
  const v = isVenue(e.venue) ? e.venue : null
  const end = new Date(eventEndMs(e)).toISOString()
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CONSTRUCTS//Events//DE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${e.id}@constructs.ch`,
    `DTSTAMP:${d(new Date().toISOString())}`,
    `DTSTART:${d(e.startDate)}`,
    `DTEND:${d(end)}`,
    `SUMMARY:${esc(e.title)}`,
    `DESCRIPTION:${esc(`${e.excerpt || ''}\nTickets & Infos: ${abs(`/events/${e.slug}`)}`)}`,
    v ? `LOCATION:${esc([v.name, v.secretLocation ? '' : v.street, `${v.secretLocation ? '' : v.zip || ''} ${v.city || ''}`.trim()].filter(Boolean).join(', '))}` : '',
    `URL:${abs(`/events/${e.slug}`)}`,
    'END:VEVENT', 'END:VCALENDAR',
  ].filter(Boolean).join('\r\n')
  return new Response(ics, { headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': `attachment; filename="${String(e.slug).replace(/[^a-z0-9-]/gi, '')}.ics"` } })
}

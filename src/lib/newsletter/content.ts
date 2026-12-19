import type { Payload } from 'payload'
import type { Event, Label, Newsletter, Setting } from '../../payload-types'
import { SITE_URL, abs, fmtDate, fmtTime, isMedia, venueLine } from '../format'
import { ticketCta } from '../tickets'
import type { CampaignContent, MailEvent, MailShell } from './template'

/** Breite der Event-Bilder in der Mail (600 px minus 2 × 32 px Rand). */
export const IMG_W = 536
/** Flyer höchstens 4:5 hoch, damit ein Event nie mehr als einen Bildschirm füllt. */
export const MAX_RATIO = 5 / 4
/** Ersatz-Plakat (Event ohne Flyer): Querformat. */
export const POSTER_W = IMG_W
export const POSTER_H = 300

const f = (d: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('de-CH', { timeZone: 'Europe/Zurich', ...o }).format(new Date(d))

export function mailShell(s: Setting): MailShell {
  const c = s.company || {}
  return {
    siteUrl: SITE_URL,
    logoUrl: abs('/logo-512.png'),
    privacyUrl: abs('/datenschutz'),
    company: { name: c.legalName || 'CONSTRUCTS GmbH', street: c.street || undefined, zip: c.zip || undefined, city: c.city || undefined, email: c.email || 'info@constructs.ch' },
    socials: (s.socials || []).map((x) => ({ label: x.label, url: x.url })),
  }
}

const utm = (url: string, campaign: string) => {
  const u = new URL(url)
  u.searchParams.set('utm_source', 'newsletter')
  u.searchParams.set('utm_medium', 'email')
  u.searchParams.set('utm_campaign', campaign)
  return u.toString()
}

export function mailEvent(e: Event, campaign: string): MailEvent {
  const weekday = f(e.startDate, { weekday: 'short' }).replace('.', '')
  const date = `${weekday} ${fmtDate(e.startDate)} · ${fmtTime(e.startDate)}`
  const label = e.label && typeof e.label === 'object' ? (e.label as Label).name : undefined
  const lineup = (e.lineup || []).map((a) => a.name).filter(Boolean)
  const cta = ticketCta(e)
  let image: MailEvent['image']
  if (isMedia(e.flyer) && e.flyer.width && e.flyer.height && (e.flyer.mimeType || '').startsWith('image/')) {
    const h = Math.round(IMG_W * Math.min(MAX_RATIO, e.flyer.height / e.flyer.width))
    const v = encodeURIComponent(String(e.flyer.updatedAt || '').replace(/\D/g, '').slice(0, 14))
    image = { src: abs(`/forms/newsletter/bild/${e.flyer.id}?v=${v}`), width: IMG_W, height: h, alt: e.flyer.alt || `Flyer ${e.title}` }
  } else {
    const v = encodeURIComponent(String(e.updatedAt || '').replace(/\D/g, '').slice(0, 14))
    image = { src: abs(`/forms/newsletter/plakat/${e.id}?v=${v}`), width: POSTER_W, height: POSTER_H, alt: `${e.title}, ${date}` }
  }
  return {
    title: e.title,
    subtitle: e.subtitle || undefined,
    date,
    venue: venueLine(e.venue) || undefined,
    label,
    lineup: lineup.length ? (lineup.length > 8 ? `${lineup.slice(0, 8).join(' · ')} u. a.` : lineup.join(' · ')) : undefined,
    excerpt: e.excerpt || undefined,
    image,
    url: utm(abs(`/events/${e.slug}`), campaign),
    ticket: { label: cta.label, href: cta.href ? abs(cta.href) : null, state: cta.state, note: cta.note },
  }
}

/** Texte für das Ersatz-Plakat. */
export function posterData(e: Event) {
  const weekday = f(e.startDate, { weekday: 'short' }).replace('.', '')
  const label = e.label && typeof e.label === 'object' ? (e.label as Label).name : undefined
  // Label nicht doppelt zeigen, wenn der Titel schon damit beginnt (z. B. «Impact Rave …»)
  const showLabel = label && !e.title.toLowerCase().startsWith(label.toLowerCase()) ? label : undefined
  return { title: e.title, date: `${weekday} ${fmtDate(e.startDate)}`, meta: venueLine(e.venue), label: showLabel }
}

export type CampaignInput = Pick<Newsletter, 'subject' | 'preheader' | 'intro' | 'textTitle' | 'text' | 'ctaLabel' | 'ctaUrl'> & {
  id?: number | string | null
  events?: (number | Event | null | undefined)[] | null
}

const slugish = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40)

/** Kampagnen-Daten (aus dem OS-Formular oder der DB) in Mail-Inhalt umwandeln. Events werden frisch geladen. */
export async function buildCampaign(payload: Payload, input: CampaignInput): Promise<{ content: CampaignContent; shell: MailShell; warnings: string[] }> {
  const settings = await payload.findGlobal({ slug: 'settings', depth: 0 })
  const ids = (input.events || []).map((e) => (e && typeof e === 'object' ? e.id : e)).filter((x): x is number => typeof x === 'number' || (typeof x === 'string' && x !== ''))
  let events: Event[] = []
  const warnings: string[] = []
  if (ids.length) {
    const res = await payload.find({ collection: 'events', where: { id: { in: ids } }, depth: 2, limit: ids.length, overrideAccess: true, draft: false })
    // Reihenfolge wie im OS gewählt; nur veröffentlichte Events (sonst führt der Link ins Leere)
    for (const id of ids) {
      const d = res.docs.find((x) => String(x.id) === String(id))
      if (!d) continue
      if (d._status !== 'published') warnings.push(`«${d.title}» ist noch nicht veröffentlicht und erscheint deshalb nicht in der Mail.`)
      else events.push(d)
    }
  }
  const subject = (input.subject || '').trim() || 'Dein Betreff'
  const campaign = `nl-${input.id ? `${input.id}-` : ''}${slugish(subject)}`
  const month = new Intl.DateTimeFormat('de-CH', { timeZone: 'Europe/Zurich', month: 'long', year: 'numeric' }).format(new Date())
  return {
    warnings,
    shell: mailShell(settings),
    content: {
      subject,
      preheader: input.preheader || undefined,
      eyebrow: `Newsletter · ${month}`,
      intro: input.intro || undefined,
      events: events.map((e) => mailEvent(e, campaign)),
      textTitle: input.textTitle || undefined,
      text: input.text || undefined,
      cta: input.ctaLabel && input.ctaUrl ? { label: input.ctaLabel, url: input.ctaUrl.startsWith('/') ? abs(input.ctaUrl) : input.ctaUrl } : null,
    },
  }
}

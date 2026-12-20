import type { Event } from '../payload-types'
import { fmtDate } from './format'

export type TicketCta = { label: string; href: string | null; state: 'buy' | 'muted' | 'off'; note?: string }

/** Im Verkauf, aber noch kein Ticketlink hinterlegt: kein toter Knopf, sondern ein ehrlicher Hinweis. */
const NO_LINK: TicketCta = { label: 'Tickets bald', href: null, state: 'muted' }

/** Intelligenter Ticket-Button: Text und Ziel hängen vom Status ab. */
export function ticketCta(e: Event): TicketCta {
  const main = e.ticketLinks?.[0]
  const href = main?.url ? `/go/t/${e.slug}/0` : null
  switch (e.ticketStatus) {
    case 'soon':
      return { label: e.presaleStart ? `VVK ab ${fmtDate(e.presaleStart)}` : 'Tickets bald', href: null, state: 'muted' }
    case 'few':
      return href ? { label: 'Letzte Tickets', href, state: 'buy', note: 'Fast ausverkauft' } : NO_LINK
    case 'soldout':
      return e.waitlistUrl
        ? { label: 'Ausverkauft · Warteliste', href: `/go/w/${e.slug}`, state: 'muted' }
        : { label: 'Ausverkauft', href: null, state: 'off' }
    case 'door':
      return { label: 'Nur Abendkasse', href: null, state: 'muted' }
    case 'free':
      return { label: main?.label || 'Gästeliste', href, state: href ? 'buy' : 'muted' }
    case 'cancelled':
      return { label: 'Abgesagt', href: null, state: 'off' }
    case 'postponed':
      return { label: 'Verschoben', href: null, state: 'off' }
    default:
      return href ? { label: main?.label || 'Tickets sichern', href, state: 'buy' } : NO_LINK
  }
}

/** UTM-Parameter anhängen, ohne bestehende zu überschreiben. */
export function withUtm(url: string, utm: { source?: string | null; medium?: string | null; campaign?: string | null; content?: string | null }) {
  try {
    const u = new URL(url)
    const set = (k: string, v?: string | null) => { if (v && !u.searchParams.has(k)) u.searchParams.set(k, v) }
    set('utm_source', utm.source)
    set('utm_medium', utm.medium)
    set('utm_campaign', utm.campaign)
    set('utm_content', utm.content)
    return u.toString()
  } catch {
    return url
  }
}

export const SCHEMA_AVAILABILITY: Record<string, string> = {
  onsale: 'https://schema.org/InStock',
  few: 'https://schema.org/LimitedAvailability',
  soldout: 'https://schema.org/SoldOut',
  soon: 'https://schema.org/PreOrder',
  door: 'https://schema.org/InStoreOnly',
  free: 'https://schema.org/InStock',
}

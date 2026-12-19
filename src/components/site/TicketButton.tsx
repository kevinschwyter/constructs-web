import type { Event, Label } from '../../payload-types'
import { ticketCta } from '../../lib/tickets'

/** Ticket-Button mit Status aus src/lib/tickets.ts. Kaufbare Zustände zählen über /go/t/<event>/<i>. */
export function TicketButton({ event, size = 'md' }: { event: Event; size?: 'md' | 'lg' }) {
  const t = ticketCta(event)
  const cls = `btn tbtn tbtn-${t.state}${size === 'lg' ? ' btn-lg' : ''}`
  if (!t.href) return <span className={cls} aria-disabled="true">{t.label}</span>
  const label = typeof event.label === 'object' && event.label ? (event.label as Label).name : undefined
  return (
    <a className={cls} href={t.href} rel="nofollow noopener" target="_blank" data-ticket={event.title} data-ticket-slug={event.slug || undefined} data-ticket-label={label}>
      {t.state === 'buy' && <i className="tdot" aria-hidden="true" />}
      <span>{t.label}</span>
      {t.note && <em>{t.note}</em>}
      <span className="sr"> (öffnet in neuem Tab)</span>
    </a>
  )
}

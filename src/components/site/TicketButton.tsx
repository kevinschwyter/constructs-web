import type { Event } from '../../payload-types'
import { ticketCta } from '../../lib/tickets'

export function TicketButton({ event, size = 'md' }: { event: Event; size?: 'md' | 'lg' }) {
  const t = ticketCta(event)
  const cls = `btn tbtn tbtn-${t.state}${size === 'lg' ? ' btn-lg' : ''}`
  if (!t.href) return <span className={cls} aria-disabled="true">{t.label}</span>
  return (
    <a className={cls} href={t.href} rel="nofollow noopener" target="_blank" data-ticket={event.title}>
      {t.label}
      {t.note && <em>{t.note}</em>}
    </a>
  )
}

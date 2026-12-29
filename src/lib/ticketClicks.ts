import { eq, sql, type AnyColumn } from '@payloadcms/db-sqlite/drizzle'
import type { Payload } from 'payload'

type ClickTable = Record<'id' | '_uuid' | 'clicks', AnyColumn>
type SqlDb = {
  drizzle: { update: (t: ClickTable) => { set: (v: object) => { where: (w: unknown) => Promise<unknown> } } }
  tables: Record<string, ClickTable>
}

/**
 * Einen Ticket-Klick zählen: erhöht nur die Spalte `clicks` dieses einen Links, im Event und in dessen Versionen
 * (das OS zeigt die neueste Version).
 * NICHT über `payload.db.updateOne({ data: { ticketLinks } })`: Payload löscht dabei jede andere Liste des Events,
 * die nicht mitgeschickt wird. So verschwand das Line-up beim ersten Klick auf «Tickets».
 */
export async function countTicketClick(p: Payload, linkId?: string | null) {
  if (!linkId) return
  const { drizzle, tables } = p.db as unknown as SqlDb
  const link = tables.events_ticket_links
  const version = tables._events_v_version_ticket_links
  await drizzle.update(link).set({ clicks: sql`coalesce(${link.clicks}, 0) + 1` }).where(eq(link.id, linkId))
  await drizzle.update(version).set({ clicks: sql`coalesce(${version.clicks}, 0) + 1` }).where(eq(version._uuid, linkId))
}

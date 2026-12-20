import { cache } from 'react'
import { isPastEvent } from './eventTime'
import { payloadClient } from './payload'

/**
 * Rückfall für alte Event-Adressen: Das OS erzeugt Slugs mit Datum (`mode17-26-12-2026`).
 * Wird `/events/mode17` nicht gefunden, liefert dies den Slug des veröffentlichten Events, dessen Slug mit
 * `mode17-` beginnt: das nächste kommende, sonst das jüngste vergangene. Sonst null.
 */
export const findEventSlugByPrefix = cache(async (slug: string): Promise<string | null> => {
  if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(slug)) return null
  const p = await payloadClient()
  const { docs } = await p.find({
    collection: 'events',
    where: { and: [{ slug: { like: `${slug}-` } }, { _status: { equals: 'published' } }] },
    limit: 50,
    depth: 0,
    sort: 'startDate',
    select: { slug: true, startDate: true, endDate: true },
  })
  const hits = docs.filter((d) => typeof d.slug === 'string' && d.slug.startsWith(`${slug}-`))
  if (!hits.length) return null
  const next = hits.find((d) => !isPastEvent(d))
  return (next || hits[hits.length - 1]).slug || null
})

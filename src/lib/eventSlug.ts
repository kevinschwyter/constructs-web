import { cache } from 'react'
import { isPastEvent } from './eventTime'
import { payloadClient } from './payload'

/** Datum am Ende eines Event-Slugs, mit optionalem Zähler: `-26-12-2026`, `-26-12-2026-2`. */
const DATE_TAIL = /-\d{2}-\d{2}-\d{4}(?:-\d{1,3})?$/

/**
 * Rückfall für alte Event-Adressen. Das OS erzeugt Slugs mit Datum (`mode17-23-01-2027`).
 * - ohne Datum (`mode17`): Events, deren Slug mit `mode17-` beginnt
 * - mit Datum, zu dem es kein Event gibt (`mode17-26-12-2026`, z. B. nach einer Verschiebung):
 *   nur Events mit genau demselben Namen (`mode17` oder `mode17-TT-MM-JJJJ`)
 * Liefert das nächste kommende, sonst das jüngste vergangene veröffentlichte Event, sonst null (404).
 * Nur aufrufen, wenn der Slug selbst nicht gefunden wurde. Das Ergebnis ist immer der Slug eines
 * bestehenden Events, nie die Eingabe: keine Schleifen, keine fremden Ziele.
 */
export const findCurrentEventSlug = cache(async (slug: string): Promise<string | null> => {
  if (!/^[a-z0-9][a-z0-9-]{0,99}$/.test(slug)) return null
  const dated = DATE_TAIL.test(slug)
  const name = slug.replace(DATE_TAIL, '')
  if (!name) return null
  const p = await payloadClient()
  const { docs } = await p.find({
    collection: 'events',
    where: { and: [{ slug: { like: name } }, { _status: { equals: 'published' } }] },
    limit: 200,
    depth: 0,
    sort: '-startDate', // neueste zuerst, damit kommende Events nie an der Grenze abgeschnitten werden
    select: { slug: true, startDate: true, endDate: true },
  })
  const hits = docs.filter((d) => {
    if (typeof d.slug !== 'string' || d.slug === slug) return false
    return dated ? d.slug.replace(DATE_TAIL, '') === name : d.slug.startsWith(`${name}-`)
  })
  const next = hits.filter((d) => !isPastEvent(d)).at(-1)
  return (next || hits[0])?.slug || null
})

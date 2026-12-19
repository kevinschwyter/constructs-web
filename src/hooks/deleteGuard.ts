import { APIError, type CollectionBeforeDeleteHook, type CollectionSlug, type Where } from 'payload'

type Usage = { collection: CollectionSlug; where: (id: number | string) => Where; label: string; title?: string }

/**
 * Verhindert, dass etwas gelöscht wird, das noch verwendet wird (z. B. eine Location mit Events).
 * Die Meldung sagt, wo es verwendet wird, damit man es zuerst dort ersetzen kann.
 */
export const preventDeleteIfUsed =
  (what: string, usages: Usage[]): CollectionBeforeDeleteHook =>
  async ({ req, id }) => {
    const found: string[] = []
    for (const u of usages) {
      const res = await req.payload.find({ collection: u.collection, where: u.where(id), limit: 3, depth: 0, overrideAccess: true, draft: true, req })
      if (res.totalDocs > 0) {
        const names = res.docs.map((d) => String((d as unknown as Record<string, unknown>)[u.title || 'title'] || (d as unknown as Record<string, unknown>).name || d.id)).join(', ')
        found.push(`${u.label}: ${names}${res.totalDocs > 3 ? ` und ${res.totalDocs - 3} weitere` : ''}`)
      }
    }
    if (found.length) {
      throw new APIError(`${what} wird noch verwendet und kann deshalb nicht gelöscht werden. ${found.join(' · ')}. Bitte dort zuerst ersetzen oder entfernen.`, 400, undefined, true)
    }
  }

/** Systemseiten, auf die der Code verweist (Footer, Cookie-Banner, Newsletter-Bestätigung). */
export const PROTECTED_PAGES = ['impressum', 'datenschutz', 'agb', 'cookies', 'newsletter-bestaetigt', 'newsletter-abgemeldet']

export const protectSystemPages: CollectionBeforeDeleteHook = async ({ req, id }) => {
  const doc = await req.payload.findByID({ collection: 'pages', id, depth: 0, overrideAccess: true, req, disableErrors: true })
  if (doc && PROTECTED_PAGES.includes(String(doc.slug))) {
    throw new APIError(`«${doc.title}» ist eine Systemseite (Rechtstext oder Newsletter) und kann nicht gelöscht werden. Den Text kannst du bearbeiten.`, 400, undefined, true)
  }
}

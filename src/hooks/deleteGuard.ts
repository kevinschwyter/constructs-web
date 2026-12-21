import { APIError, type CollectionBeforeDeleteHook, type CollectionSlug, type PayloadRequest, type Where } from 'payload'

type Usage = { collection: CollectionSlug; where: (id: number | string) => Where; label: string; title?: string }

/**
 * Verhindert, dass etwas gelöscht wird, das noch verwendet wird (z. B. eine Location mit Events).
 * Die Meldung sagt, wo es verwendet wird, damit man es zuerst dort ersetzen kann.
 */
export const preventDeleteIfUsed =
  (what: string, usages: Usage[]): CollectionBeforeDeleteHook =>
  async ({ req, id, collection }) => {
    const found: string[] = []
    // Bilder: zusätzlich Seiten-Bausteine, SEO-Bilder und die Globals prüfen (siehe MEDIA_EXTRA_USAGES)
    const isMedia = collection?.slug === 'media'
    const all = isMedia ? [...usages, ...MEDIA_EXTRA_USAGES.filter((x) => !usages.some((u) => u.collection === x.collection && u.label === x.label))] : usages
    for (const u of all) {
      const res = await req.payload.find({ collection: u.collection, where: u.where(id), limit: 3, depth: 0, overrideAccess: true, draft: true, req })
      if (res.totalDocs > 0) {
        const names = res.docs.map((d) => String((d as unknown as Record<string, unknown>)[u.title || 'title'] || (d as unknown as Record<string, unknown>).name || d.id)).join(', ')
        found.push(`${u.label}: ${names}${res.totalDocs > 3 ? ` und ${res.totalDocs - 3} weitere` : ''}`)
      }
    }
    if (isMedia) found.push(...(await mediaInPageBlocks(req, id)), ...(await mediaInGlobals(req, id)))
    if (found.length) {
      throw new APIError(`${what} wird noch verwendet und kann deshalb nicht gelöscht werden. ${found.join(' · ')}. Bitte dort zuerst ersetzen oder entfernen.`, 400, undefined, true)
    }
  }

/**
 * Bild-Verwendungen, die `Media.ts` (noch) nicht selbst aufzählt: Teilen-Bilder (`seo.image`) von Seiten und Projekten.
 * Werden für die Collection «media» automatisch ergänzt, dazu Seiten-Bausteine und Globals (Funktionen unten).
 */
const MEDIA_EXTRA_USAGES: Usage[] = [
  { collection: 'pages', where: (id) => ({ 'seo.image': { equals: id } }), label: 'Seiten (Teilen-Bild)' },
  { collection: 'projects', where: (id) => ({ 'seo.image': { equals: id } }), label: 'Projekte (Teilen-Bild)' },
]

const sameId = (id: number | string) => (v: unknown) => v != null && String(typeof v === 'object' ? (v as { id?: unknown }).id : v) === String(id)
/** Steckt das Bild in einem Baustein (Titelbild `image`, Galerie `images`)? */
const inBlocks = (blocks: unknown, id: number | string) => {
  const same = sameId(id)
  return ((blocks as { image?: unknown; images?: unknown[] | null }[] | null) || []).some((b) => same(b.image) || (b.images || []).some(same))
}

/**
 * Bilder in Bausteinen von Seiten. Per `where` geht das nicht zuverlässig (Galerie-Bilder in Bausteinen lassen sich
 * mit SQLite nicht abfragen), deshalb werden die Bausteine gelesen: veröffentlichte Fassung und aktueller Entwurf.
 */
async function mediaInPageBlocks(req: PayloadRequest, id: number | string): Promise<string[]> {
  const names = new Set<string>()
  for (const draft of [false, true]) {
    const { docs } = await req.payload.find({ collection: 'pages', depth: 0, limit: 1000, draft, overrideAccess: true, req, select: { title: true, layout: true } })
    docs.filter((d) => inBlocks(d.layout, id)).forEach((d) => names.add(String(d.title || d.id)))
  }
  return names.size ? [`Seiten (Bausteine): ${[...names].slice(0, 3).join(', ')}${names.size > 3 ? ` und ${names.size - 3} weitere` : ''}`] : []
}

/** Bilder in Globals: Standard-Social-Bild (Einstellungen) und Bausteine der Startseite. */
async function mediaInGlobals(req: PayloadRequest, id: number | string): Promise<string[]> {
  const same = sameId(id)
  const out: string[] = []
  const settings = await req.payload.findGlobal({ slug: 'settings', depth: 0, overrideAccess: true, req })
  if (same(settings.ogImage)) out.push('Einstellungen: Standard-Social-Bild')
  const home = await req.payload.findGlobal({ slug: 'home', depth: 0, overrideAccess: true, req })
  if (inBlocks(home.extraBlocks, id)) out.push('Startseite: Bausteine')
  return out
}

/** Systemseiten, auf die der Code verweist (Footer, Cookie-Banner). Die Newsletter-Statusseiten liegen fest unter /newsletter/[status]. */
export const PROTECTED_PAGES = ['impressum', 'datenschutz', 'agb', 'cookies']

export const protectSystemPages: CollectionBeforeDeleteHook = async ({ req, id }) => {
  const doc = await req.payload.findByID({ collection: 'pages', id, depth: 0, overrideAccess: true, req, disableErrors: true })
  if (doc && PROTECTED_PAGES.includes(String(doc.slug))) {
    throw new APIError(`«${doc.title}» ist eine Systemseite (Rechtstext) und kann nicht gelöscht werden. Den Text kannst du bearbeiten.`, 400, undefined, true)
  }
}

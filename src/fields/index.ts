import type { CollectionSlug, Field, FieldHook, TextField, Validate } from 'payload'
import { validateHref, validateHttpUrl } from '../access'
import { slugify } from '../lib/slug'

/**
 * Link-Eingaben aufräumen, bevor sie geprüft werden:
 * Leerzeichen weg, und «eventfrog.ch/xyz» oder «www.instagram.com/…» bekommt automatisch https://.
 * Interne Pfade (/events), #anker, mailto: und tel: bleiben unverändert.
 */
export const normalizeUrl: FieldHook = ({ value }) => {
  if (typeof value !== 'string') return value
  const v = value.trim()
  if (!v) return v
  if (/^(https?:|mailto:|tel:|\/|#)/i.test(v)) return v
  // sieht aus wie eine Domain (punkt im ersten Teil, keine Leerzeichen) -> https:// ergänzen
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+([/?#:].*)?$/i.test(v) && !/\s/.test(v)) return `https://${v}`
  return v
}

type LinkOpts = {
  name: string
  external?: boolean
  label?: TextField['label']
  required?: boolean
  defaultValue?: string
  admin?: TextField['admin']
  access?: TextField['access']
}

/**
 * Link-Feld mit automatischer https://-Ergänzung und Prüfung.
 * external: true = nur https://… (z. B. Ticket-URL), sonst auch interne Pfade (/events, /go/…), mailto:, tel:.
 */
export const linkField = ({ name, external, label, required, admin, ...rest }: LinkOpts): TextField => ({
  name,
  type: 'text',
  label,
  required,
  ...rest,
  admin: { placeholder: external ? 'https://…' : '/events oder https://…', ...admin },
  hooks: { beforeValidate: [normalizeUrl] },
  validate: (value: unknown) => (external ? validateHttpUrl : validateHref)(value, { required: Boolean(required) }),
})

const zurichDate = (iso: unknown) => {
  if (typeof iso !== 'string' && !(iso instanceof Date)) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  // dd-mm-yyyy in Zürcher Zeit (Events nach Mitternacht UTC bleiben am richtigen Tag)
  const p = new Intl.DateTimeFormat('de-CH', { timeZone: 'Europe/Zurich', day: '2-digit', month: '2-digit', year: 'numeric' }).formatToParts(d)
  const get = (t: string) => p.find((x) => x.type === t)?.value || ''
  return `${get('day')}-${get('month')}-${get('year')}`
}

/**
 * Slug-Feld (Adresse der Seite), füllt sich automatisch und ist immer eindeutig.
 * - leer = aus dem Quellfeld (bei Events: Titel + Datum, z. B. impact-rave-13-02-2027)
 * - gibt es die Adresse schon, wird automatisch -2, -3 … angehängt
 * - beim Duplizieren wird der Slug geleert und neu erzeugt
 */
export const slugField = (source = 'title', opts: { withDate?: string; description?: string } = {}): Field => ({
  name: 'slug',
  type: 'text',
  index: true,
  unique: true,
  label: 'Adresse (URL)',
  admin: {
    position: 'sidebar',
    description:
      opts.description ||
      'Wird beim ersten Speichern automatisch erzeugt. Nach dem Veröffentlichen nicht mehr ändern, sonst funktionieren alte Links und QR-Codes nicht mehr.',
  },
  hooks: {
    beforeDuplicate: [() => null],
    beforeValidate: [
      async ({ value, data, originalDoc, req, collection }) => {
        const manual = typeof value === 'string' && value.trim() !== ''
        if (manual) return slugify(value)
        const src = data?.[source] ?? originalDoc?.[source]
        if (!src) return value
        const date = opts.withDate ? zurichDate(data?.[opts.withDate] ?? originalDoc?.[opts.withDate]) : ''
        const base = slugify([String(src), date].filter(Boolean).join(' ')) || 'eintrag'
        if (!collection) return base
        // Eindeutig machen: vorhandene Adressen mit gleichem Anfang suchen
        const ownId = originalDoc?.id
        const { docs } = await req.payload.find({
          collection: collection.slug as CollectionSlug,
          where: { slug: { like: base } },
          limit: 200,
          depth: 0,
          pagination: false,
          overrideAccess: true,
          req,
        })
        const taken = new Set(docs.filter((d) => d.id !== ownId).map((d) => (d as { slug?: string }).slug))
        if (!taken.has(base)) return base
        for (let n = 2; n < 500; n++) if (!taken.has(`${base}-${n}`)) return `${base}-${n}`
        return `${base}-${Date.now()}`
      },
    ],
  },
  validate: (async (value, { req, id, collectionSlug }) => {
    if (typeof value !== 'string' || !value) return true
    if (!/^[a-z0-9-]+$/.test(value)) return 'Nur Kleinbuchstaben, Zahlen und Bindestriche.'
    if (!collectionSlug) return true
    const { docs } = await req.payload.find({ collection: collectionSlug as CollectionSlug, where: { slug: { equals: value } }, limit: 2, depth: 0, overrideAccess: true, req })
    const other = docs.find((d) => d.id !== id) as { id: unknown; title?: string; name?: string } | undefined
    if (other) return `Diese Adresse ist schon vergeben («${other.title || other.name || other.id}»). Bitte eine andere wählen oder das Feld leeren, dann wird automatisch eine erzeugt.`
    return true
  }) as Validate<string>,
})

/** SEO- und GEO-Felder für jede Seite. */
export const seoField: Field = {
  name: 'seo',
  type: 'group',
  label: 'Google & Social Sharing',
  admin: { description: 'Alles optional. Leer lassen = wird automatisch aus Titel, Text und Bild erzeugt.' },
  fields: [
    { name: 'title', type: 'text', label: 'Titel bei Google', maxLength: 70, admin: { description: 'Höchstens 60–70 Zeichen.' } },
    { name: 'description', type: 'textarea', label: 'Beschreibung bei Google', maxLength: 170, admin: { description: 'Höchstens 150–160 Zeichen. Erscheint bei Google unter dem Titel.' } },
    { name: 'image', type: 'upload', relationTo: 'media', label: 'Bild beim Teilen (1200×630)', admin: { description: 'Erscheint, wenn die Seite auf WhatsApp, Instagram oder Facebook geteilt wird.' } },
    { name: 'noindex', type: 'checkbox', label: 'Nicht bei Google anzeigen' },
  ],
}

import { APIError, type CollectionConfig, type Where } from 'payload'
import path from 'path'
import { anyone, loggedIn } from '../access'
import { preventDeleteIfUsed } from '../hooks/deleteGuard'
import { revalidateAfterChange, revalidateAfterDelete } from '../hooks/revalidate'
import { slugify } from '../lib/slug'
import { UPLOAD_MAX_BYTES, UPLOAD_MAX_MB } from '../lib/uploadLimit'

const MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'video/mp4', 'video/webm'] // kein SVG (Script-Risiko)
const MAX_MB = UPLOAD_MAX_MB

/**
 * Bilder & Videos. Beim Hochladen wird die Datei automatisch SEO-freundlich umbenannt
 * (aus dem Alt-Text, z. B. "impact-rave-komplex-457-zuerich-2027.jpg") und in
 * WebP-Grössen für schnelle Ladezeiten umgerechnet.
 */
export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Bild / Video', plural: 'Bilder & Videos' },
  admin: {
    group: 'Medien',
    useAsTitle: 'alt',
    defaultColumns: ['filename', 'alt', 'updatedAt'],
    listSearchableFields: ['alt', 'filename', 'caption'],
    description: `JPG, PNG, WebP, AVIF, GIF, MP4 oder WebM bis ${MAX_MB} MB. Bilder werden automatisch verkleinert und als WebP ausgeliefert. Der Dateiname entsteht aus dem Alt-Text.`,
    pagination: { defaultLimit: 40, limits: [20, 40, 100] },
    hideAPIURL: true,
  },
  access: { read: anyone, create: loggedIn, update: loggedIn, delete: loggedIn },
  hooks: {
    beforeOperation: [
      ({ args, operation, req }) => {
        if ((operation === 'create' || operation === 'update') && req.file) {
          // Verständliche Meldung statt «The following field is invalid: file»
          if (!MIME_TYPES.includes(req.file.mimetype)) {
            throw new APIError(
              `Dieses Dateiformat geht nicht (${req.file.mimetype || 'unbekannt'}). Erlaubt sind JPG, PNG, WebP, AVIF, GIF, MP4 und WebM. SVG und PDF sind aus Sicherheitsgründen gesperrt.`,
              400,
              undefined,
              true,
            )
          }
          if (req.file.size > UPLOAD_MAX_BYTES) {
            throw new APIError(`Die Datei ist zu gross (${Math.round(req.file.size / 1_000_000)} MB). Maximal ${MAX_MB} MB, Bilder am besten unter 10 MB.`, 413, undefined, true)
          }
          const data = (args as { data?: Record<string, unknown> }).data || {}
          const base = slugify(String(data.seoFilename || data.alt || ''))
          if (base) {
            // Endung aus dem echten Dateityp ableiten (keine .html/.svg-Tricks über den Dateinamen)
            const byMime: Record<string, string> = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/avif': '.avif', 'image/gif': '.gif', 'video/mp4': '.mp4', 'video/webm': '.webm' }
            const raw = path.extname(req.file.name).toLowerCase()
            const ext = byMime[req.file.mimetype] || (Object.values(byMime).includes(raw) || raw === '.jpeg' ? raw : '.jpg')
            req.file.name = `${base}${ext}`
          }
        }
        return args
      },
    ],
    afterChange: [revalidateAfterChange],
    afterDelete: [revalidateAfterDelete],
    beforeDelete: [
      preventDeleteIfUsed('Dieses Bild', [
        { collection: 'events', where: (id): Where => ({ or: [{ flyer: { equals: id } }, { gallery: { in: [id] } }, { 'seo.image': { equals: id } }] }), label: 'Events' },
        { collection: 'labels', where: (id): Where => ({ or: [{ heroImage: { equals: id } }, { 'seo.image': { equals: id } }] }), label: 'Labels', title: 'name' },
        { collection: 'projects', where: (id): Where => ({ or: [{ cover: { equals: id } }, { gallery: { in: [id] } }] }), label: 'Projekte' },
        { collection: 'team', where: (id) => ({ photo: { equals: id } }), label: 'Team', title: 'name' },
        { collection: 'partners', where: (id) => ({ logo: { equals: id } }), label: 'Partner', title: 'name' },
      ]),
    ],
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
      label: 'Bildbeschreibung (Alt-Text)',
      admin: {
        placeholder: 'z. B. Crowd vor der Bühne, Impact Rave im Komplex 457 Zürich',
        description: 'Beschreibe, was zu sehen ist, inkl. Ort/Event. Wichtig für Google, KI-Suche und Barrierefreiheit. Daraus wird auch der Dateiname.',
      },
    },
    { name: 'caption', type: 'text', label: 'Bildunterschrift / Credit', admin: { placeholder: 'Foto: …' } },
    { name: 'seoFilename', type: 'text', label: 'Eigener Dateiname (optional)', admin: { description: 'Leer = aus der Bildbeschreibung. Ohne Endung.' } },
  ],
  upload: {
    staticDir: process.env.MEDIA_DIR || path.resolve(process.cwd(), 'media'),
    mimeTypes: MIME_TYPES,
    focalPoint: true,
    formatOptions: { format: 'webp', options: { quality: 82 } },
    resizeOptions: { width: 2400, withoutEnlargement: true },
    imageSizes: [
      { name: 'thumb', width: 480, formatOptions: { format: 'webp', options: { quality: 78 } } },
      { name: 'card', width: 960, formatOptions: { format: 'webp', options: { quality: 80 } } },
      { name: 'hero', width: 1920, formatOptions: { format: 'webp', options: { quality: 80 } } },
      // Fokuspunkt wird beim Zuschneiden berücksichtigt (Payload nutzt focalX/Y, wenn gesetzt)
      { name: 'og', width: 1200, height: 630, formatOptions: { format: 'jpeg', options: { quality: 82 } } },
    ],
    adminThumbnail: 'thumb',
  },
}

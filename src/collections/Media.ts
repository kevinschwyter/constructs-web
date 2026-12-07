import type { CollectionConfig } from 'payload'
import path from 'path'
import { anyone, loggedIn } from '../access'
import { slugify } from '../lib/slug'

/**
 * Bilder & Videos. Beim Hochladen wird die Datei automatisch SEO-freundlich umbenannt
 * (aus dem Alt-Text, z. B. "impact-rave-tramdepot-zuerich-2027.jpg") und in
 * WebP-Grössen für schnelle Ladezeiten umgerechnet.
 */
export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Medium', plural: 'Medien' },
  admin: { group: 'Inhalte', defaultColumns: ['filename', 'alt', 'updatedAt'] },
  access: { read: anyone, create: loggedIn, update: loggedIn, delete: loggedIn },
  hooks: {
    beforeOperation: [
      ({ args, operation, req }) => {
        if ((operation === 'create' || operation === 'update') && req.file) {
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
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
      label: 'Alt-Text (Bildbeschreibung)',
      admin: { description: 'Beschreibe, was zu sehen ist, inkl. Ort/Event. Wichtig für Google, KI-Suche und Barrierefreiheit. Daraus wird auch der Dateiname.' },
    },
    { name: 'seoFilename', type: 'text', label: 'Dateiname (optional)', admin: { description: 'Leer = aus dem Alt-Text. Ohne Endung.' } },
    { name: 'caption', type: 'text', label: 'Bildunterschrift / Credit' },
  ],
  upload: {
    staticDir: process.env.MEDIA_DIR || path.resolve(process.cwd(), 'media'),
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'video/mp4', 'video/webm'], // kein SVG (Script-Risiko)
    focalPoint: true,
    formatOptions: { format: 'webp', options: { quality: 82 } },
    resizeOptions: { width: 2400, withoutEnlargement: true },
    imageSizes: [
      { name: 'thumb', width: 480, formatOptions: { format: 'webp', options: { quality: 78 } } },
      { name: 'card', width: 960, formatOptions: { format: 'webp', options: { quality: 80 } } },
      { name: 'hero', width: 1920, formatOptions: { format: 'webp', options: { quality: 80 } } },
      { name: 'og', width: 1200, height: 630, position: 'centre', formatOptions: { format: 'jpeg', options: { quality: 82 } } },
    ],
    adminThumbnail: 'thumb',
  },
}

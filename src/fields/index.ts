import type { Field } from 'payload'
import { slugify } from '../lib/slug'

/** Slug-Feld, das sich automatisch aus einem Quellfeld füllt (änderbar). */
export const slugField = (source = 'title'): Field => ({
  name: 'slug',
  type: 'text',
  index: true,
  unique: true,
  label: 'URL-Slug',
  admin: {
    position: 'sidebar',
    description: 'Wird automatisch aus dem Titel erzeugt. Nur Kleinbuchstaben, Zahlen und Bindestriche.',
  },
  hooks: {
    beforeValidate: [
      ({ value, data }) => {
        if (typeof value === 'string' && value.trim()) return slugify(value)
        const src = data?.[source]
        return src ? slugify(String(src)) : value
      },
    ],
  },
})

/** SEO- und GEO-Felder für jede Seite. */
export const seoField: Field = {
  name: 'seo',
  type: 'group',
  label: 'SEO & Social Sharing',
  admin: { description: 'Leer lassen = wird automatisch aus Titel, Text und Bild erzeugt.' },
  fields: [
    { name: 'title', type: 'text', label: 'Meta-Titel', maxLength: 70, admin: { description: 'Max. 60–70 Zeichen.' } },
    { name: 'description', type: 'textarea', label: 'Meta-Beschreibung', maxLength: 170, admin: { description: 'Max. 150–160 Zeichen. Erscheint bei Google unter dem Titel.' } },
    { name: 'image', type: 'upload', relationTo: 'media', label: 'Social-Bild (1200×630)' },
    { name: 'noindex', type: 'checkbox', label: 'Nicht bei Google anzeigen (noindex)' },
  ],
}

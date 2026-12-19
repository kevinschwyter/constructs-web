import type { CollectionConfig } from 'payload'
import { loggedIn, publishedOrLoggedIn } from '../access'
import { seoField, slugField } from '../fields'
import { previewPath } from '../fields/admin'
import { revalidateAfterChange, revalidateAfterDelete } from '../hooks/revalidate'

export const Projects: CollectionConfig = {
  slug: 'projects',
  labels: { singular: 'Projekt', plural: 'Projekte' },
  admin: {
    useAsTitle: 'title',
    group: 'Website',
    defaultColumns: ['title', 'date', 'client', '_status'],
    listSearchableFields: ['title', 'client', 'location'],
    description: 'Referenzen für Firmenkunden (Brand Experiences, Produktionen). Erscheinen unter /projekte.',
    livePreview: { url: ({ data }) => previewPath(`/projekte/${data?.slug || ''}`) },
    preview: (doc) => (doc?.slug ? previewPath(`/projekte/${doc.slug}`) : null),
    hideAPIURL: true,
  },
  versions: { drafts: { validate: true }, maxPerDoc: 20 },
  access: { read: publishedOrLoggedIn, create: loggedIn, update: loggedIn, delete: loggedIn },
  defaultSort: '-date',
  hooks: { afterChange: [revalidateAfterChange], afterDelete: [revalidateAfterDelete] },
  fields: [
    { name: 'title', type: 'text', required: true, label: 'Titel', hooks: { beforeDuplicate: [({ value }) => (value ? `${value} (Kopie)` : value)] } },
    {
      type: 'row',
      fields: [
        { name: 'date', type: 'date', label: 'Datum', admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'dd.MM.yyyy' } } },
        { name: 'dateLabel', type: 'text', label: 'Datum als Text (optional)', admin: { placeholder: 'z. B. Sommer 2026' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'client', type: 'text', label: 'Kunde / Partner', admin: { placeholder: 'z. B. Firmenname' } },
        { name: 'location', type: 'text', label: 'Ort', admin: { placeholder: 'z. B. Zürich' } },
      ],
    },
    {
      name: 'services',
      type: 'select',
      hasMany: true,
      label: 'Leistungen',
      options: [
        { label: 'Eventproduktion', value: 'production' },
        { label: 'Artist Booking', value: 'booking' },
        { label: 'Stage & Lichtdesign', value: 'stage' },
        { label: 'Bar & Hospitality', value: 'bar' },
        { label: 'Brand Experience', value: 'brand' },
        { label: 'Marketing & Design', value: 'marketing' },
      ],
    },
    { name: 'summary', type: 'textarea', label: 'Kurzbeschreibung', admin: { description: 'Ein bis zwei Sätze für die Übersicht und Google.' } },
    { name: 'body', type: 'richText', label: 'Ausführlicher Text (Case Study)' },
    { name: 'cover', type: 'upload', relationTo: 'media', label: 'Titelbild' },
    { name: 'gallery', type: 'upload', relationTo: 'media', hasMany: true, label: 'Galerie' },
    slugField('title'),
    seoField,
  ],
}

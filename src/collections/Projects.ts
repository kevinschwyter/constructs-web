import type { CollectionConfig } from 'payload'
import { loggedIn, publishedOrLoggedIn } from '../access'
import { seoField, slugField } from '../fields'
import { revalidateAfterChange, revalidateAfterDelete } from '../hooks/revalidate'

export const Projects: CollectionConfig = {
  slug: 'projects',
  labels: { singular: 'Projekt', plural: 'Projekte' },
  admin: { useAsTitle: 'title', group: 'Inhalte', defaultColumns: ['title', 'date', 'client', '_status'] },
  versions: { drafts: true, maxPerDoc: 20 },
  access: { read: publishedOrLoggedIn, create: loggedIn, update: loggedIn, delete: loggedIn },
  defaultSort: '-date',
  hooks: { afterChange: [revalidateAfterChange], afterDelete: [revalidateAfterDelete] },
  fields: [
    { name: 'title', type: 'text', required: true, label: 'Titel' },
    {
      type: 'row',
      fields: [
        { name: 'date', type: 'date', label: 'Datum', admin: { date: { displayFormat: 'dd.MM.yyyy' } } },
        { name: 'dateLabel', type: 'text', label: 'Datum als Text (optional, z. B. «2026»)' },
      ],
    },
    { type: 'row', fields: [{ name: 'client', type: 'text', label: 'Kunde / Partner' }, { name: 'location', type: 'text', label: 'Ort' }] },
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
    { name: 'summary', type: 'textarea', label: 'Kurzbeschreibung' },
    { name: 'body', type: 'richText', label: 'Case Study' },
    { name: 'cover', type: 'upload', relationTo: 'media', label: 'Titelbild' },
    { name: 'gallery', type: 'upload', relationTo: 'media', hasMany: true, label: 'Galerie' },
    slugField('title'),
    seoField,
  ],
}

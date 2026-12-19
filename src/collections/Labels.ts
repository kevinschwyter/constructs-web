import type { CollectionConfig } from 'payload'
import { anyone, loggedIn, validateHref } from '../access'
import { seoField, slugField } from '../fields'
import { revalidateAfterChange, revalidateAfterDelete } from '../hooks/revalidate'

export const Labels: CollectionConfig = {
  slug: 'labels',
  labels: { singular: 'Label', plural: 'Labels' },
  admin: { useAsTitle: 'name', group: 'Events', defaultColumns: ['name', 'genre', 'order'] },
  access: { read: anyone, create: loggedIn, update: loggedIn, delete: loggedIn },
  defaultSort: 'order',
  hooks: { afterChange: [revalidateAfterChange], afterDelete: [revalidateAfterDelete] },
  fields: [
    { name: 'name', type: 'text', required: true },
    slugField('name'),
    { name: 'tagline', type: 'text', label: 'Kurzbeschreibung', admin: { description: 'Ein Satz, erscheint auf der Startseite.' } },
    { name: 'genre', type: 'text', label: 'Sound / Genre' },
    { name: 'audience', type: 'text', label: 'Publikum (z. B. 18+, Studierende)' },
    { name: 'description', type: 'richText', label: 'Landingpage-Text' },
    { name: 'heroImage', type: 'upload', relationTo: 'media', label: 'Titelbild' },
    {
      name: 'facts',
      type: 'array',
      label: 'Fakten (für Google & KI-Suche)',
      admin: { description: 'Kurze Fakten wie «Gegründet: 2023» oder «Gäste pro Event: 600–1000».' },
      fields: [
        { name: 'label', type: 'text', required: true },
        { name: 'value', type: 'text', required: true },
      ],
    },
    {
      name: 'socials',
      type: 'array',
      label: 'Social Links',
      fields: [
        { name: 'platform', type: 'select', required: true, options: ['instagram', 'tiktok', 'soundcloud', 'youtube', 'spotify', 'whatsapp', 'website'] },
        { name: 'url', type: 'text', required: true, validate: validateHref },
      ],
    },
    { name: 'order', type: 'number', defaultValue: 10, admin: { position: 'sidebar' }, label: 'Reihenfolge' },
    seoField,
  ],
}

import type { CollectionConfig } from 'payload'
import { anyone, isAdmin, loggedIn } from '../access'
import { linkField, seoField, slugField } from '../fields'
import { rowLabel } from '../fields/admin'
import { preventDeleteIfUsed } from '../hooks/deleteGuard'
import { revalidateAfterChange, revalidateAfterDelete } from '../hooks/revalidate'

export const Labels: CollectionConfig = {
  slug: 'labels',
  labels: { singular: 'Label', plural: 'Labels' },
  admin: {
    useAsTitle: 'name',
    group: 'Events',
    defaultColumns: ['name', 'genre', 'order'],
    description: 'Eure Eventreihen (Impact Rave, Mode17). Jedes Label hat eine eigene Seite unter /labels/<adresse>.',
    preview: (doc) => (doc?.slug ? `/labels/${doc.slug}` : null),
    hideAPIURL: true,
  },
  // Ein Label trägt viele Events: löschen nur Admins (und nur, wenn keine Events mehr daran hängen)
  access: { read: anyone, create: loggedIn, update: loggedIn, delete: isAdmin },
  defaultSort: 'order',
  hooks: {
    afterChange: [revalidateAfterChange],
    afterDelete: [revalidateAfterDelete],
    beforeDelete: [preventDeleteIfUsed('Dieses Label', [{ collection: 'events', where: (id) => ({ label: { equals: id } }), label: 'Events' }])],
  },
  fields: [
    { name: 'name', type: 'text', required: true, label: 'Name' },
    { name: 'tagline', type: 'text', label: 'Kurzbeschreibung', admin: { description: 'Ein Satz, erscheint auf der Startseite.' } },
    {
      type: 'row',
      fields: [
        { name: 'genre', type: 'text', label: 'Sound / Genre', admin: { placeholder: 'z. B. Hard Techno, Schranz' } },
        { name: 'audience', type: 'text', label: 'Publikum', admin: { placeholder: 'z. B. 18+, Studierende' } },
      ],
    },
    { name: 'heroImage', type: 'upload', relationTo: 'media', label: 'Titelbild' },
    { name: 'description', type: 'richText', label: 'Text auf der Label-Seite' },
    {
      name: 'facts',
      type: 'array',
      label: 'Fakten (für Google & KI-Suche)',
      labels: { singular: 'Fakt', plural: 'Fakten' },
      admin: { description: 'Kurze Fakten wie «Gegründet: 2023» oder «Gäste pro Event: 600–1000».', initCollapsed: true, components: { RowLabel: rowLabel(['label', 'value'], 'Fakt') } },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'label', type: 'text', required: true, label: 'Was', admin: { placeholder: 'Gegründet' } },
            { name: 'value', type: 'text', required: true, label: 'Wert', admin: { placeholder: '2023' } },
          ],
        },
      ],
    },
    {
      name: 'socials',
      type: 'array',
      label: 'Social Links',
      labels: { singular: 'Social Link', plural: 'Social Links' },
      admin: { initCollapsed: true, components: { RowLabel: rowLabel(['platform', 'url'], 'Link') } },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'platform',
              type: 'select',
              required: true,
              label: 'Plattform',
              admin: { width: '35%' },
              options: [
                { label: 'Instagram', value: 'instagram' },
                { label: 'TikTok', value: 'tiktok' },
                { label: 'SoundCloud', value: 'soundcloud' },
                { label: 'YouTube', value: 'youtube' },
                { label: 'Spotify', value: 'spotify' },
                { label: 'WhatsApp', value: 'whatsapp' },
                { label: 'Website', value: 'website' },
              ],
            },
            linkField({ name: 'url', label: 'Link', required: true, admin: { width: '65%' } }),
          ],
        },
      ],
    },
    { name: 'order', type: 'number', defaultValue: 10, label: 'Reihenfolge', admin: { position: 'sidebar', description: 'Kleinere Zahl = weiter oben.' } },
    slugField('name'),
    seoField,
  ],
}

import type { CollectionConfig } from 'payload'
import { anyone, loggedIn } from '../access'
import { linkField } from '../fields'
import { revalidateAfterChange, revalidateAfterDelete } from '../hooks/revalidate'

export const Partners: CollectionConfig = {
  slug: 'partners',
  labels: { singular: 'Partner', plural: 'Partner' },
  admin: {
    useAsTitle: 'name',
    group: 'Website',
    defaultColumns: ['name', 'type', 'order'],
    description: 'Venues und Brands, mit denen ihr gearbeitet habt. Erscheinen unter «Über uns».',
    hideAPIURL: true,
  },
  access: { read: anyone, create: loggedIn, update: loggedIn, delete: loggedIn },
  defaultSort: 'order',
  hooks: { afterChange: [revalidateAfterChange], afterDelete: [revalidateAfterDelete] },
  fields: [
    { name: 'name', type: 'text', required: true, label: 'Name' },
    {
      name: 'type',
      type: 'select',
      label: 'Art',
      options: [
        { label: 'Venue', value: 'venue' },
        { label: 'Brand', value: 'brand' },
        { label: 'Ticketing', value: 'ticketing' },
        { label: 'Dienstleister', value: 'service' },
      ],
    },
    { name: 'logo', type: 'upload', relationTo: 'media', label: 'Logo', admin: { description: 'Am besten PNG oder WebP mit transparentem Hintergrund.' } },
    linkField({ name: 'url', label: 'Website', external: true }),
    { name: 'order', type: 'number', defaultValue: 10, label: 'Reihenfolge', admin: { position: 'sidebar', description: 'Kleinere Zahl = weiter vorne.' } },
  ],
}

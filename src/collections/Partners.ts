import type { CollectionConfig } from 'payload'
import { anyone, loggedIn, validateHttpUrl } from '../access'
import { revalidateAfterChange, revalidateAfterDelete } from '../hooks/revalidate'

export const Partners: CollectionConfig = {
  slug: 'partners',
  labels: { singular: 'Partner', plural: 'Partner' },
  admin: { useAsTitle: 'name', group: 'Inhalte', defaultColumns: ['name', 'type', 'order'] },
  access: { read: anyone, create: loggedIn, update: loggedIn, delete: loggedIn },
  defaultSort: 'order',
  hooks: { afterChange: [revalidateAfterChange], afterDelete: [revalidateAfterDelete] },
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'type', type: 'select', label: 'Art', options: [{ label: 'Venue', value: 'venue' }, { label: 'Brand', value: 'brand' }, { label: 'Ticketing', value: 'ticketing' }, { label: 'Dienstleister', value: 'service' }] },
    { name: 'logo', type: 'upload', relationTo: 'media' },
    { name: 'url', type: 'text', label: 'Website', validate: validateHttpUrl },
    { name: 'order', type: 'number', defaultValue: 10, admin: { position: 'sidebar' } },
  ],
}

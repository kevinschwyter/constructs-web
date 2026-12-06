import type { CollectionConfig } from 'payload'
import { anyone, loggedIn } from '../access'
import { revalidateAfterChange, revalidateAfterDelete } from '../hooks/revalidate'

export const Team: CollectionConfig = {
  slug: 'team',
  labels: { singular: 'Teammitglied', plural: 'Team' },
  admin: { useAsTitle: 'name', group: 'Inhalte', defaultColumns: ['name', 'role', 'order'] },
  access: { read: anyone, create: loggedIn, update: loggedIn, delete: loggedIn },
  defaultSort: 'order',
  hooks: { afterChange: [revalidateAfterChange], afterDelete: [revalidateAfterDelete] },
  fields: [
    { name: 'name', type: 'text', admin: { description: 'Leer lassen = nur Foto.' } },
    { name: 'role', type: 'text', label: 'Rolle' },
    { name: 'photo', type: 'upload', relationTo: 'media', label: 'Portrait' },
    { name: 'instagram', type: 'text' },
    { name: 'order', type: 'number', defaultValue: 10, label: 'Reihenfolge', admin: { position: 'sidebar' } },
  ],
}

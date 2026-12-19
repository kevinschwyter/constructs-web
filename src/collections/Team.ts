import type { CollectionConfig } from 'payload'
import { anyone, loggedIn } from '../access'
import { linkField } from '../fields'
import { revalidateAfterChange, revalidateAfterDelete } from '../hooks/revalidate'

export const Team: CollectionConfig = {
  slug: 'team',
  labels: { singular: 'Teammitglied', plural: 'Team' },
  admin: {
    useAsTitle: 'name',
    group: 'Website',
    defaultColumns: ['name', 'role', 'isGroupPhoto', 'order'],
    description: 'Erscheint unter «Über uns». Das Gruppenbild wird gross oben gezeigt, alle anderen als Portraits.',
    hideAPIURL: true,
  },
  access: { read: anyone, create: loggedIn, update: loggedIn, delete: loggedIn },
  defaultSort: 'order',
  hooks: { afterChange: [revalidateAfterChange], afterDelete: [revalidateAfterDelete] },
  fields: [
    {
      name: 'isGroupPhoto',
      type: 'checkbox',
      label: 'Gruppenbild (statt Einzelperson)',
      admin: { description: 'Angehakt = dieses Foto erscheint gross oben auf «Über uns».' },
    },
    {
      type: 'row',
      fields: [
        { name: 'name', type: 'text', label: 'Name', admin: { placeholder: 'Vorname Nachname' } },
        { name: 'role', type: 'text', label: 'Rolle', admin: { placeholder: 'z. B. Booking & Produktion' } },
      ],
    },
    {
      name: 'photo',
      type: 'upload',
      relationTo: 'media',
      label: 'Foto',
      validate: (value: unknown, { siblingData }: { siblingData: Record<string, unknown> }) =>
        value || (siblingData?.name && !siblingData?.isGroupPhoto) ? true : 'Bitte ein Foto wählen (oder einen Namen eintragen).',
    },
    linkField({ name: 'instagram', label: 'Instagram', admin: { placeholder: 'https://instagram.com/…' } }),
    { name: 'order', type: 'number', defaultValue: 10, label: 'Reihenfolge', admin: { position: 'sidebar', description: 'Kleinere Zahl = weiter vorne.' } },
  ],
}

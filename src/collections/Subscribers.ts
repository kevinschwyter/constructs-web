import type { CollectionConfig } from 'payload'
import { isAdmin, loggedIn } from '../access'

export const Subscribers: CollectionConfig = {
  slug: 'subscribers',
  labels: { singular: 'Newsletter-Kontakt', plural: 'Newsletter' },
  admin: {
    useAsTitle: 'email',
    group: 'Kontakte',
    defaultColumns: ['email', 'firstName', 'confirmed', 'interests', 'createdAt'],
    description: 'Anmeldungen mit Double-Opt-in. Export als CSV über /api/export/subscribers (eingeloggt).',
  },
  access: { read: loggedIn, create: () => false, update: loggedIn, delete: isAdmin },
  fields: [
    { name: 'email', type: 'email', required: true, unique: true, index: true },
    { name: 'firstName', type: 'text', label: 'Vorname' },
    { name: 'interests', type: 'relationship', relationTo: 'labels', hasMany: true, label: 'Interessen (Labels)' },
    { name: 'confirmed', type: 'checkbox', label: 'Bestätigt (Double-Opt-in)', defaultValue: false },
    { name: 'confirmedAt', type: 'date', admin: { readOnly: true } },
    { name: 'source', type: 'text', label: 'Quelle (Seite)', admin: { readOnly: true } },
    { name: 'consentText', type: 'textarea', label: 'Einwilligungstext', admin: { readOnly: true } },
    { name: 'token', type: 'text', admin: { hidden: true }, index: true },
  ],
  timestamps: true,
}

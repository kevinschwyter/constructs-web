import type { CollectionConfig } from 'payload'
import { isAdmin, loggedIn } from '../access'

export const Inquiries: CollectionConfig = {
  slug: 'inquiries',
  labels: { singular: 'Anfrage', plural: 'Anfragen' },
  admin: {
    useAsTitle: 'name',
    group: 'Kontakte',
    defaultColumns: ['name', 'type', 'status', 'eventDate', 'createdAt'],
    description: 'Alle Anfragen aus dem Kontaktformular. Status pflegen, damit nichts liegen bleibt.',
  },
  access: { read: loggedIn, create: () => false, update: loggedIn, delete: isAdmin },
  defaultSort: '-createdAt',
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'status', type: 'select', defaultValue: 'new', options: [{ label: 'Neu', value: 'new' }, { label: 'In Bearbeitung', value: 'open' }, { label: 'Offeriert', value: 'offer' }, { label: 'Erledigt', value: 'done' }, { label: 'Abgelehnt', value: 'declined' }] },
        { name: 'type', type: 'select', label: 'Art', options: [{ label: 'Eventproduktion', value: 'production' }, { label: 'Brand Experience', value: 'brand' }, { label: 'Artist Booking', value: 'booking' }, { label: 'Venue / Location', value: 'venue' }, { label: 'Presse', value: 'press' }, { label: 'Job / Crew', value: 'jobs' }, { label: 'Anderes', value: 'other' }] },
      ],
    },
    { type: 'row', fields: [{ name: 'name', type: 'text', required: true }, { name: 'company', type: 'text', label: 'Firma' }] },
    { type: 'row', fields: [{ name: 'email', type: 'email', required: true }, { name: 'phone', type: 'text', label: 'Telefon' }] },
    { type: 'row', fields: [{ name: 'eventDate', type: 'text', label: 'Datum (Wunsch)' }, { name: 'guests', type: 'text', label: 'Gäste' }, { name: 'budget', type: 'text', label: 'Budget' }] },
    { name: 'message', type: 'textarea', required: true, label: 'Nachricht' },
    { name: 'internalNotes', type: 'textarea', label: 'Interne Notizen' },
    { name: 'source', type: 'text', admin: { readOnly: true } },
  ],
  timestamps: true,
}

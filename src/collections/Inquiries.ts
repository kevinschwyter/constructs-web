import type { CollectionConfig } from 'payload'
import { isAdmin, loggedIn } from '../access'
import { purgeOldInquiries } from '../hooks/retention'

export const INQUIRY_STATUS = [
  { label: 'Neu', value: 'new' },
  { label: 'In Bearbeitung', value: 'open' },
  { label: 'Offeriert', value: 'offer' },
  { label: 'Auftrag erhalten', value: 'won' },
  { label: 'Erledigt', value: 'done' },
  { label: 'Abgelehnt', value: 'declined' },
]
export const INQUIRY_TYPES = [
  { label: 'Eventproduktion', value: 'production' },
  { label: 'Brand Experience', value: 'brand' },
  { label: 'Artist Booking', value: 'booking' },
  { label: 'Venue / Location', value: 'venue' },
  { label: 'Presse', value: 'press' },
  { label: 'Job / Crew', value: 'jobs' },
  { label: 'Anderes', value: 'other' },
]

/** Kundendaten aus dem Formular: im OS nur lesen, damit nichts versehentlich überschrieben wird. */
const fromForm = { readOnly: true }

export const Inquiries: CollectionConfig = {
  slug: 'inquiries',
  labels: { singular: 'Anfrage', plural: 'Anfragen' },
  admin: {
    useAsTitle: 'name',
    group: 'Kontakte',
    defaultColumns: ['name', 'status', 'type', 'company', 'createdAt'],
    listSearchableFields: ['name', 'email', 'company', 'message'],
    description: 'Alle Anfragen aus dem Kontaktformular. Status nachführen, damit nichts liegen bleibt. Anfragen ohne Auftrag werden 24 Monate nach dem letzten Kontakt automatisch gelöscht (Datenschutz).',
    pagination: { defaultLimit: 25, limits: [10, 25, 50, 100] },
    hideAPIURL: true,
  },
  access: { read: loggedIn, create: () => false, update: loggedIn, delete: isAdmin },
  defaultSort: '-createdAt',
  hooks: {
    beforeOperation: [
      ({ operation, req, args }) => {
        // Beim Öffnen der Liste im OS alte Anfragen aufräumen (höchstens 1× pro Stunde)
        if (operation === 'read' && req.user) void purgeOldInquiries(req.payload)
        return args
      },
    ],
    beforeChange: [
      ({ data, originalDoc, operation }) => {
        if (operation === 'create') {
          data.lastContact = data.lastContact || new Date().toISOString()
          return data
        }
        // Status oder Notiz geändert = Kontakt; «Letzter Kontakt» automatisch nachführen (ausser von Hand gesetzt)
        const touched = data.status !== originalDoc?.status || (data.internalNotes || '') !== (originalDoc?.internalNotes || '')
        const manual = data.lastContact && data.lastContact !== originalDoc?.lastContact
        if (touched && !manual) data.lastContact = new Date().toISOString()
        return data
      },
    ],
    afterChange: [
      ({ operation, req }) => {
        if (operation === 'create') void purgeOldInquiries(req.payload)
      },
    ],
  },
  fields: [
    { name: 'actions', type: 'ui', admin: { components: { Field: '@/components/admin/InquiryActions#InquiryActions' } } },
    {
      type: 'row',
      fields: [
        { name: 'name', type: 'text', required: true, label: 'Name', admin: fromForm },
        { name: 'company', type: 'text', label: 'Firma', admin: fromForm },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'email', type: 'email', required: true, label: 'E-Mail', admin: fromForm },
        { name: 'phone', type: 'text', label: 'Telefon', admin: fromForm },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'eventDate', type: 'text', label: 'Wunschdatum', admin: fromForm },
        { name: 'guests', type: 'text', label: 'Gäste', admin: fromForm },
        { name: 'budget', type: 'text', label: 'Budget', admin: fromForm },
      ],
    },
    { name: 'message', type: 'textarea', required: true, label: 'Nachricht', admin: fromForm },
    { name: 'internalNotes', type: 'textarea', label: 'Interne Notizen', admin: { description: 'Nur fürs Team sichtbar: was besprochen, offeriert, abgemacht wurde.' } },
    {
      name: 'status',
      type: 'select',
      label: 'Status',
      defaultValue: 'new',
      options: INQUIRY_STATUS,
      admin: {
        position: 'sidebar',
        description: '«Auftrag erhalten» = wird nicht automatisch gelöscht.',
        components: { Cell: { path: '@/components/admin/StatusCell#StatusCell', clientProps: { tones: { new: 'blue', open: 'amber', offer: 'amber', won: 'green', done: 'grey', declined: 'grey' } } } },
      },
    },
    { name: 'type', type: 'select', label: 'Art der Anfrage', options: INQUIRY_TYPES, admin: { position: 'sidebar' } },
    {
      name: 'lastContact',
      type: 'date',
      label: 'Letzter Kontakt',
      admin: {
        position: 'sidebar',
        date: { pickerAppearance: 'dayOnly', displayFormat: 'dd.MM.yyyy' },
        description: 'Wird bei Status- oder Notiz-Änderung automatisch gesetzt. Davon hängt die Löschfrist ab.',
      },
    },
    { name: 'source', type: 'text', label: 'Herkunft', admin: { position: 'sidebar', readOnly: true, description: 'Formular, über das die Anfrage kam.' } },
  ],
  timestamps: true,
}

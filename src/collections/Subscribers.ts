import type { CollectionConfig, FieldAccess } from 'payload'
import { APIError } from 'payload'
import { isAdmin } from '../access'

const nobody: FieldAccess = () => false
const internal = (ctx: Record<string, unknown> | undefined) => Boolean(ctx?.newsletterInternal)
/** Einwilligungsnachweis: nur das System schreibt (Local API mit overrideAccess), nie OS oder REST-API. */
const proof = { create: nobody, update: nobody }

/**
 * Newsletter-Abonnenten. Es gibt genau einen Newsletter.
 * Einträge entstehen nur über das Anmeldeformular (Double-Opt-in), nie von Hand:
 * nur so gibt es einen Einwilligungsnachweis. Abmelden löscht den Eintrag.
 */
export const Subscribers: CollectionConfig = {
  slug: 'subscribers',
  labels: { singular: 'Abonnent', plural: 'Abonnenten' },
  admin: {
    useAsTitle: 'email',
    group: 'Newsletter',
    defaultColumns: ['email', 'status', 'firstName', 'source', 'confirmedAt'],
    listSearchableFields: ['email', 'firstName'],
    description:
      'Wer sich auf der Webseite anmeldet und den Link in der Bestätigungsmail klickt, ist «Aktiv» und bekommt den Newsletter. Neue Adressen kommen nur über das Anmeldeformular dazu (Einwilligungsnachweis). Wer sich abmeldet, wird sofort gelöscht. Export der aktiven Adressen (Excel/CSV) für Admins auf der OS-Startseite.',
    pagination: { defaultLimit: 50 },
    hideAPIURL: true,
    // Personendaten: nur Admins (wie der Export). Redaktion sieht die Liste nicht.
    hidden: ({ user }) => user?.role !== 'admin',
  },
  defaultSort: '-createdAt',
  access: { read: isAdmin, create: () => false, update: isAdmin, delete: isAdmin },
  hooks: {
    beforeChange: [
      ({ data, originalDoc, operation, context }) => {
        // «Aktiv» setzt nur die Bestätigung per Mail, nie das OS (Nachweis der Einwilligung)
        if (operation === 'update' && !internal(context) && data.status === 'active' && originalDoc?.status !== 'active') {
          throw new APIError('Aktiv wird eine Adresse nur, wenn die Person den Link in der Bestätigungsmail anklickt.', 400, null, true)
        }
        if (data.status) data.confirmed = data.status === 'active'
        return data
      },
    ],
    afterDelete: [
      async ({ doc, req }) => {
        // Versandprotokoll mit der Adresse ebenfalls löschen (Datensparsamkeit)
        await req.payload.delete({ collection: 'newsletter-deliveries', where: { subscriberId: { equals: doc.id } }, overrideAccess: true, req })
      },
    ],
  },
  fields: [
    { name: 'email', type: 'email', label: 'E-Mail', required: true, unique: true, index: true, access: { update: () => false } },
    { name: 'firstName', type: 'text', label: 'Vorname', maxLength: 80 },
    {
      name: 'status',
      type: 'select',
      label: 'Status',
      required: true,
      defaultValue: 'pending',
      index: true,
      options: [
        { label: 'Wartet auf Bestätigung', value: 'pending' },
        { label: 'Aktiv', value: 'active' },
      ],
      admin: {
        position: 'sidebar',
        description: 'Nur «Aktiv» bekommt den Newsletter. Zum Abmelden einer Person den Eintrag löschen.',
        components: { Cell: { path: '@/components/admin/StatusCell#StatusCell', clientProps: { tones: { pending: 'amber', active: 'green' } } } },
      },
    },
    // Für das Dashboard und alte Auswertungen; wird automatisch aus dem Status gesetzt
    { name: 'confirmed', type: 'checkbox', defaultValue: false, admin: { hidden: true } },
    {
      type: 'collapsible',
      label: 'Einwilligungsnachweis',
      admin: { initCollapsed: false, description: 'Wird automatisch gespeichert und kann nicht geändert werden.' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'requestedAt', access: proof, type: 'date', label: 'Anmeldung am', admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime', displayFormat: 'dd.MM.yyyy HH:mm' } } },
            { name: 'confirmedAt', access: proof, type: 'date', label: 'Bestätigt am', admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime', displayFormat: 'dd.MM.yyyy HH:mm' } } },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'source', access: proof, type: 'text', label: 'Quelle', admin: { readOnly: true, description: 'Wo die Anmeldung stattfand, z. B. footer = Fusszeile.' } },
            { name: 'consentVersion', access: proof, type: 'text', label: 'Version Einwilligungstext', admin: { readOnly: true } },
          ],
        },
        { name: 'consentText', access: proof, type: 'textarea', label: 'Einwilligungstext (wörtlich)', admin: { readOnly: true } },
      ],
    },
    // Technisch, im OS unsichtbar und über die API nicht lesbar
    { name: 'confirmTokenHash', type: 'text', index: true, access: { read: nobody, update: nobody }, admin: { hidden: true } },
    { name: 'confirmExpires', type: 'date', access: { read: nobody, update: nobody }, admin: { hidden: true } },
    { name: 'unsubToken', type: 'text', index: true, access: { read: nobody, update: nobody }, admin: { hidden: true } },
  ],
  timestamps: true,
}

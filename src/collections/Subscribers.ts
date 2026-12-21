import type { CollectionConfig, FieldAccess } from 'payload'
import { isAdmin } from '../access'

const nobody: FieldAccess = () => false
/** Einwilligungsnachweis: nur das System schreibt (Local API mit overrideAccess), nie OS oder REST-API. */
const proof = { create: nobody, update: nobody }

/**
 * Newsletter-Abonnenten. Es gibt genau einen Newsletter.
 * Einträge entstehen nur über das Anmeldeformular (Single-Opt-in mit angehakter Einwilligung), nie von Hand:
 * nur so gibt es einen Einwilligungsnachweis. Wer im Verzeichnis steht, bekommt den Newsletter.
 * Abmelden löscht den Eintrag.
 */
export const Subscribers: CollectionConfig = {
  slug: 'subscribers',
  labels: { singular: 'Abonnent', plural: 'Abonnenten' },
  admin: {
    useAsTitle: 'email',
    group: 'Newsletter',
    defaultColumns: ['email', 'firstName', 'source', 'subscribedAt'],
    listSearchableFields: ['email', 'firstName'],
    description:
      'Alle, die sich auf der Webseite angemeldet haben, bekommen den Newsletter. Neue Adressen kommen nur über das Anmeldeformular dazu (mit Einwilligungsnachweis), nie von Hand. Wer sich abmeldet, wird sofort gelöscht. Zum Abmelden einer Person den Eintrag löschen. Export (Excel/CSV) für Admins auf der OS-Startseite.',
    pagination: { defaultLimit: 50 },
    hideAPIURL: true,
    // Personendaten: nur Admins (wie der Export). Redaktion sieht die Liste nicht.
    hidden: ({ user }) => user?.role !== 'admin',
  },
  defaultSort: '-createdAt',
  access: { read: isAdmin, create: () => false, update: isAdmin, delete: isAdmin },
  hooks: {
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
      type: 'collapsible',
      label: 'Einwilligungsnachweis',
      admin: { initCollapsed: false, description: 'Wird automatisch gespeichert und kann nicht geändert werden.' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'subscribedAt', access: proof, type: 'date', label: 'Angemeldet am', index: true, admin: { readOnly: true, date: { pickerAppearance: 'dayAndTime', displayFormat: 'dd.MM.yyyy HH:mm' } } },
            { name: 'source', access: proof, type: 'text', label: 'Quelle', admin: { readOnly: true, description: 'Wo die Anmeldung stattfand, z. B. footer = Fusszeile.' } },
          ],
        },
        { name: 'consentVersion', access: proof, type: 'text', label: 'Version Einwilligungstext', admin: { readOnly: true } },
        { name: 'consentText', access: proof, type: 'textarea', label: 'Einwilligungstext (wörtlich)', admin: { readOnly: true } },
      ],
    },
    // Technisch, im OS unsichtbar und über die API nicht lesbar
    { name: 'unsubToken', type: 'text', index: true, access: { read: nobody, update: nobody }, admin: { hidden: true } },
  ],
  timestamps: true,
}

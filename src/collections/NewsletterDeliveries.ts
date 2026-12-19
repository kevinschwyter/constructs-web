import type { CollectionConfig } from 'payload'
import { loggedIn } from '../access'

/**
 * Versandprotokoll: eine Zeile pro Ausgabe und Empfänger.
 * Garantiert, dass niemand eine Ausgabe doppelt bekommt (eindeutiger Index),
 * und erlaubt, einen abgebrochenen Versand fortzusetzen. Im Menü versteckt.
 */
export const NewsletterDeliveries: CollectionConfig = {
  slug: 'newsletter-deliveries',
  labels: { singular: 'Zustellung', plural: 'Zustellungen' },
  admin: { hidden: true, useAsTitle: 'email', group: 'Newsletter' },
  access: { read: loggedIn, create: () => false, update: () => false, delete: () => false },
  indexes: [{ fields: ['newsletterId', 'subscriberId'], unique: true }],
  fields: [
    { name: 'newsletterId', type: 'number', required: true, index: true },
    { name: 'subscriberId', type: 'number', required: true, index: true },
    { name: 'email', type: 'text' },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'queued',
      index: true,
      options: [
        { label: 'In der Warteschlange', value: 'queued' },
        { label: 'Wird gesendet', value: 'sending' },
        { label: 'Gesendet', value: 'sent' },
        { label: 'Fehlgeschlagen', value: 'failed' },
        { label: 'Übersprungen (abgemeldet)', value: 'skipped' },
      ],
    },
    { name: 'error', type: 'text' },
    { name: 'sentAt', type: 'date' },
  ],
  timestamps: true,
}

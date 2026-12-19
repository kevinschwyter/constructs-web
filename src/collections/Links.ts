import type { CollectionConfig } from 'payload'
import { loggedIn, validateHref } from '../access'
import { slugField } from '../fields'

/**
 * Smarte Links: constructs.ch/go/<slug> leitet weiter, zählt Klicks und hängt
 * automatisch UTM-Parameter an. Ideal für Instagram-Bio, Flyer-QR-Codes, Stories.
 */
export const Links: CollectionConfig = {
  slug: 'links',
  labels: { singular: 'Smart Link', plural: 'Smart Links' },
  admin: {
    useAsTitle: 'title',
    group: 'Marketing',
    defaultColumns: ['title', 'slug', 'clicks', 'active'],
    description: 'Kurzlinks wie constructs.ch/go/impact-tickets für Bio, QR-Codes und Stories. Ziel jederzeit änderbar, ohne neuen QR-Code.',
  },
  // Nur im OS lesbar: Ziele, UTM-Kampagnen und Klickzahlen sind intern. /go/<slug> liest über die Local API.
  access: { read: loggedIn, create: loggedIn, update: loggedIn, delete: loggedIn },
  fields: [
    { name: 'title', type: 'text', required: true, label: 'Name (intern)' },
    { name: 'destination', type: 'text', required: true, label: 'Ziel-URL', validate: validateHref },
    {
      name: 'event',
      type: 'relationship',
      relationTo: 'events',
      label: 'Oder: Ticket-Link eines Events',
      admin: { description: 'Wenn gesetzt, führt der Link immer zum aktuellen Haupt-Ticketlink dieses Events.' },
    },
    {
      name: 'utm',
      type: 'group',
      label: 'UTM-Tracking',
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'source', type: 'text', defaultValue: 'constructs.ch' },
            { name: 'medium', type: 'text', defaultValue: 'link' },
            { name: 'campaign', type: 'text' },
          ],
        },
      ],
    },
    slugField('title'),
    { name: 'active', type: 'checkbox', defaultValue: true, label: 'Aktiv', admin: { position: 'sidebar' } },
    { name: 'clicks', type: 'number', defaultValue: 0, label: 'Klicks', admin: { position: 'sidebar', readOnly: true } },
  ],
}

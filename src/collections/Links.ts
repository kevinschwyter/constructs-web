import type { CollectionConfig } from 'payload'
import { loggedIn } from '../access'
import { linkField, slugField } from '../fields'
import { keepLinkClicks } from '../hooks/clicks'

/**
 * Smart Links: constructs.ch/go/<slug> leitet weiter, zählt Klicks und hängt
 * automatisch UTM-Parameter an. Ideal für Instagram-Bio, Flyer-QR-Codes, Stories.
 */
export const Links: CollectionConfig = {
  slug: 'links',
  labels: { singular: 'Smart Link', plural: 'Smart Links' },
  admin: {
    useAsTitle: 'title',
    group: 'Marketing',
    defaultColumns: ['title', 'slug', 'clicks', 'active', 'updatedAt'],
    listSearchableFields: ['title', 'slug', 'destination'],
    description: 'Kurzlinks wie constructs.ch/go/impact-tickets für Instagram-Bio, QR-Codes und Stories. Das Ziel kannst du jederzeit ändern, der gedruckte QR-Code bleibt gültig.',
    pagination: { defaultLimit: 25, limits: [10, 25, 50, 100] },
    hideAPIURL: true,
  },
  defaultSort: '-clicks',
  // Nur im OS lesbar: Ziele, UTM-Kampagnen und Klickzahlen sind intern. /go/<slug> liest über die Local API.
  access: { read: loggedIn, create: loggedIn, update: loggedIn, delete: loggedIn },
  hooks: { beforeChange: [keepLinkClicks] },
  fields: [
    { name: 'title', type: 'text', required: true, label: 'Name (nur intern)', admin: { placeholder: 'z. B. Flyer QR Februar' } },
    {
      name: 'shortUrl',
      type: 'ui',
      admin: { components: { Field: '@/components/admin/ShortLink#ShortLink' } },
    },
    linkField({ name: 'destination', required: true, label: 'Ziel', admin: { description: 'Wohin der Link führt: https://… oder eine Seite hier wie /events.' } }),
    {
      name: 'event',
      type: 'relationship',
      relationTo: 'events',
      label: 'Oder: immer zum Ticket-Link dieses Events',
      admin: { description: 'Wenn gesetzt, führt der Link zum aktuellen Haupt-Ticketlink des Events (das Ziel oben gilt dann nur als Ersatz).' },
    },
    {
      name: 'utm',
      type: 'group',
      label: 'Auswertung (UTM-Parameter, optional)',
      admin: { description: 'Damit Google Analytics und der Ticketanbieter sehen, woher die Klicks kommen. Leer lassen geht auch.' },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'source', type: 'text', label: 'Quelle', defaultValue: 'constructs.ch', admin: { placeholder: 'instagram' } },
            { name: 'medium', type: 'text', label: 'Kanal', defaultValue: 'link', admin: { placeholder: 'story, bio, flyer' } },
            { name: 'campaign', type: 'text', label: 'Kampagne', admin: { placeholder: 'impact-rave-2027-02', description: 'Leer = Adresse des Links' } },
          ],
        },
      ],
    },
    slugField('title', { description: 'Der Teil nach constructs.ch/go/. Nach dem Drucken eines QR-Codes nicht mehr ändern.' }),
    { name: 'active', type: 'checkbox', defaultValue: true, label: 'Aktiv', admin: { position: 'sidebar', description: 'Inaktive Links führen auf die Startseite.' } },
    { name: 'clicks', type: 'number', defaultValue: 0, label: 'Klicks bisher', admin: { position: 'sidebar', readOnly: true } },
  ],
}

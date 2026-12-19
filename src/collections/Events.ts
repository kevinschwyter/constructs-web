import type { CollectionConfig } from 'payload'
import { loggedIn, loggedInField, publishedOrLoggedIn, validateHref, validateHttpUrl } from '../access'
import { seoField, slugField } from '../fields'
import { revalidateAfterChange, revalidateAfterDelete } from '../hooks/revalidate'

export const TICKET_PROVIDERS = [
  { label: 'Eventfrog', value: 'eventfrog' },
  { label: 'Resident Advisor', value: 'ra' },
  { label: 'See Tickets', value: 'seetickets' },
  { label: 'Ticketcorner', value: 'ticketcorner' },
  { label: 'Petzi', value: 'petzi' },
  { label: 'Eigener Shop', value: 'own' },
  { label: 'Andere', value: 'other' },
]

export const Events: CollectionConfig = {
  slug: 'events',
  labels: { singular: 'Event', plural: 'Events' },
  admin: {
    useAsTitle: 'title',
    group: 'Events',
    defaultColumns: ['title', 'startDate', 'label', 'ticketStatus', '_status'],
    description: 'Events erscheinen automatisch auf der Startseite, bei «Events», auf der Label-Seite, in der Sitemap und als Google-Event (Rich Result).',
    livePreview: { url: ({ data }) => `${process.env.NEXT_PUBLIC_SERVER_URL || ''}/events/${data?.slug || ''}` },
    preview: (doc) => `${process.env.NEXT_PUBLIC_SERVER_URL || ''}/events/${doc?.slug || ''}`,
  },
  versions: { drafts: { autosave: false }, maxPerDoc: 20 },
  access: { read: publishedOrLoggedIn, create: loggedIn, update: loggedIn, delete: loggedIn },
  defaultSort: 'startDate',
  hooks: { afterChange: [revalidateAfterChange], afterDelete: [revalidateAfterDelete] },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Event',
          fields: [
            { name: 'title', type: 'text', required: true, label: 'Eventname' },
            { name: 'subtitle', type: 'text', label: 'Untertitel / Motto' },
            {
              type: 'row',
              fields: [
                { name: 'startDate', type: 'date', required: true, label: 'Beginn', admin: { date: { pickerAppearance: 'dayAndTime', displayFormat: 'dd.MM.yyyy HH:mm', timeIntervals: 30 } } },
                { name: 'endDate', type: 'date', label: 'Ende', admin: { date: { pickerAppearance: 'dayAndTime', displayFormat: 'dd.MM.yyyy HH:mm', timeIntervals: 30 } } },
              ],
            },
            { name: 'venue', type: 'relationship', relationTo: 'venues', label: 'Location' },
            {
              name: 'lineup',
              type: 'array',
              label: 'Line-up',
              labels: { singular: 'Artist', plural: 'Artists' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'name', type: 'text', required: true },
                    { name: 'note', type: 'text', label: 'Zusatz (z. B. b2b, live, all night long)' },
                    { name: 'link', type: 'text', label: 'Link (Instagram/RA/SoundCloud)', validate: validateHref },
                  ],
                },
              ],
            },
            { name: 'excerpt', type: 'textarea', label: 'Kurztext (Listen, Google, Social)', maxLength: 240 },
            { name: 'description', type: 'richText', label: 'Beschreibung' },
            { name: 'flyer', type: 'upload', relationTo: 'media', label: 'Flyer / Keyvisual' },
          ],
        },
        {
          label: 'Tickets',
          description: 'Ticket-Buttons erscheinen automatisch. Klicks werden gezählt und die Links bekommen UTM-Parameter (für Analytics beim Ticketanbieter).',
          fields: [
            {
              name: 'ticketStatus',
              type: 'select',
              label: 'Ticket-Status',
              defaultValue: 'onsale',
              required: true,
              options: [
                { label: 'Bald erhältlich', value: 'soon' },
                { label: 'Im Verkauf', value: 'onsale' },
                { label: 'Wenige Tickets', value: 'few' },
                { label: 'Ausverkauft', value: 'soldout' },
                { label: 'Nur Abendkasse', value: 'door' },
                { label: 'Gratis / Gästeliste', value: 'free' },
                { label: 'Abgesagt', value: 'cancelled' },
                { label: 'Verschoben', value: 'postponed' },
              ],
            },
            { name: 'presaleStart', type: 'date', label: 'Vorverkauf startet am', admin: { condition: (d) => d?.ticketStatus === 'soon', date: { pickerAppearance: 'dayAndTime' } } },
            {
              type: 'row',
              fields: [
                { name: 'priceFrom', type: 'number', label: 'Preis ab (CHF)' },
                { name: 'ageLimit', type: 'text', label: 'Alter (z. B. 18+)', defaultValue: '18+' },
              ],
            },
            {
              name: 'ticketLinks',
              type: 'array',
              label: 'Ticket-Links',
              labels: { singular: 'Ticket-Link', plural: 'Ticket-Links' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'label', type: 'text', label: 'Button-Text', defaultValue: 'Tickets sichern' },
                    { name: 'provider', type: 'select', options: TICKET_PROVIDERS, defaultValue: 'eventfrog' },
                  ],
                },
                { name: 'url', type: 'text', required: true, label: 'Ticket-URL', validate: validateHttpUrl },
                { name: 'clicks', type: 'number', defaultValue: 0, label: 'Klicks', admin: { readOnly: true }, access: { read: loggedInField } },
              ],
            },
            { name: 'waitlistUrl', type: 'text', label: 'Warteliste / Ticket-Tausch (bei ausverkauft)', validate: validateHttpUrl },
          ],
        },
        {
          label: 'Nach dem Event',
          fields: [
            { name: 'aftermovieUrl', type: 'text', label: 'Aftermovie (YouTube/Instagram-Link)', validate: validateHref },
            { name: 'gallery', type: 'upload', relationTo: 'media', hasMany: true, label: 'Fotos' },
            { name: 'recap', type: 'textarea', label: 'Rückblick (kurz)' },
          ],
        },
        { label: 'SEO', fields: [seoField] },
      ],
    },
    slugField('title'),
    { name: 'label', type: 'relationship', relationTo: 'labels', label: 'Label', admin: { position: 'sidebar' } },
    { name: 'featured', type: 'checkbox', label: 'Hervorheben (Ticker oben)', admin: { position: 'sidebar' } },
  ],
}

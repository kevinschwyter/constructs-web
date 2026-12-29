import type { CollectionConfig } from 'payload'
import { loggedIn, loggedInField, publishedOrLoggedIn } from '../access'
import { linkField, seoField, slugField } from '../fields'
import { previewPath, rowLabel } from '../fields/admin'
import { keepTicketClicks } from '../hooks/clicks'
import { revalidateAfterChange, revalidateAfterDelete } from '../hooks/revalidate'

export const TICKET_PROVIDERS = [
  { label: 'Eventfrog', value: 'eventfrog' },
  { label: 'Beyond Tickets', value: 'beyondtickets' },
  { label: 'Resident Advisor', value: 'ra' },
  { label: 'See Tickets', value: 'seetickets' },
  { label: 'Ticketcorner', value: 'ticketcorner' },
  { label: 'Petzi', value: 'petzi' },
  { label: 'Eigener Shop', value: 'own' },
  { label: 'Andere', value: 'other' },
]

export const TICKET_STATUS = [
  { label: 'Im Verkauf', value: 'onsale' },
  { label: 'Wenige Tickets', value: 'few' },
  { label: 'Ausverkauft', value: 'soldout' },
  { label: 'Bald erhältlich', value: 'soon' },
  { label: 'Nur Abendkasse', value: 'door' },
  { label: 'Gratis / Gästeliste', value: 'free' },
  { label: 'Verschoben', value: 'postponed' },
  { label: 'Abgesagt', value: 'cancelled' },
]

const dateTime = { pickerAppearance: 'dayAndTime' as const, displayFormat: 'dd.MM.yyyy HH:mm', timeFormat: 'HH:mm', timeIntervals: 15 }

export const Events: CollectionConfig = {
  slug: 'events',
  labels: { singular: 'Event', plural: 'Events' },
  admin: {
    useAsTitle: 'title',
    group: 'Events',
    defaultColumns: ['title', 'startDate', 'ticketStatus', 'label', '_status'],
    listSearchableFields: ['title', 'subtitle', 'slug'],
    description:
      'Neue Events zuerst als Entwurf speichern, mit dem Auge-Symbol in der Vorschau prüfen, dann «Änderungen veröffentlichen». Veröffentlichte Events erscheinen automatisch auf der Startseite, unter «Events», auf der Label-Seite und bei Google. Nach dem Datum wandern sie von selbst ins Archiv.',
    livePreview: { url: ({ data }) => previewPath(`/events/${data?.slug || ''}`) },
    preview: (doc) => (doc?.slug ? previewPath(`/events/${doc.slug}`) : null),
    pagination: { defaultLimit: 25, limits: [10, 25, 50, 100] },
    hideAPIURL: true,
  },
  versions: { drafts: { autosave: false, validate: true }, maxPerDoc: 20 },
  access: { read: publishedOrLoggedIn, create: loggedIn, update: loggedIn, delete: loggedIn },
  // Neueste/kommende zuerst, Archiv unten
  defaultSort: '-startDate',
  hooks: { beforeChange: [keepTicketClicks], afterChange: [revalidateAfterChange], afterDelete: [revalidateAfterDelete] },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Event',
          fields: [
            {
              name: 'title',
              type: 'text',
              required: true,
              label: 'Eventname',
              admin: { placeholder: 'z. B. Impact Rave' },
              hooks: { beforeDuplicate: [({ value }) => (value ? `${value} (Kopie)` : value)] },
            },
            { name: 'subtitle', type: 'text', label: 'Untertitel / Motto', admin: { placeholder: 'z. B. Street Parade Afterparty' } },
            {
              type: 'row',
              fields: [
                { name: 'startDate', type: 'date', required: true, label: 'Beginn', timezone: true, admin: { date: dateTime, width: '50%' } },
                {
                  name: 'endDate',
                  type: 'date',
                  label: 'Ende',
                  timezone: true,
                  admin: { date: dateTime, width: '50%', description: 'Optional. Leer = Google nimmt 6 Stunden nach Beginn an.' },
                  validate: (value, { siblingData }) => {
                    const start = (siblingData as { startDate?: string })?.startDate
                    if (value && start && new Date(value).getTime() <= new Date(start).getTime()) return 'Das Ende liegt vor dem Beginn. Bei Partys über Mitternacht den nächsten Tag wählen.'
                    return true
                  },
                },
              ],
            },
            { name: 'venue', type: 'relationship', relationTo: 'venues', label: 'Location', admin: { description: 'Neue Location direkt mit «+» anlegen.' } },
            {
              name: 'lineup',
              type: 'array',
              label: 'Line-up',
              labels: { singular: 'Artist', plural: 'Artists' },
              admin: { initCollapsed: false, components: { RowLabel: rowLabel(['name', 'note'], 'Artist') } },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'name', type: 'text', required: true, label: 'Name' },
                    { name: 'note', type: 'text', label: 'Zusatz', admin: { placeholder: 'b2b, live, all night long …' } },
                    linkField({ name: 'link', label: 'Link (Instagram, RA, SoundCloud)' }),
                  ],
                },
              ],
            },
            { name: 'excerpt', type: 'textarea', label: 'Kurztext', maxLength: 240, admin: { description: 'Ein bis zwei Sätze. Erscheint in Listen, bei Google und beim Teilen.' } },
            { name: 'description', type: 'richText', label: 'Beschreibung' },
          ],
        },
        {
          label: 'Tickets',
          description: 'Der Ticket-Button auf der Seite passt sich dem Ticket-Status (rechts) an. Klicks werden gezählt; die Links bekommen automatisch UTM-Parameter für die Auswertung beim Ticketanbieter.',
          fields: [
            {
              name: 'presaleStart',
              type: 'date',
              label: 'Vorverkauf startet am',
              timezone: true,
              admin: { condition: (d) => d?.ticketStatus === 'soon', date: dateTime, description: 'Erscheint auf dem Button als «VVK ab …».' },
            },
            {
              type: 'row',
              fields: [
                { name: 'priceFrom', type: 'number', label: 'Preis ab (CHF)', min: 0, admin: { width: '50%' } },
                { name: 'ageLimit', type: 'text', label: 'Alter', defaultValue: '18+', admin: { width: '50%', placeholder: '18+' } },
              ],
            },
            {
              name: 'ticketLinks',
              type: 'array',
              label: 'Ticket-Links',
              labels: { singular: 'Ticket-Link', plural: 'Ticket-Links' },
              admin: {
                description: 'Der erste Link ist der Haupt-Button. Weitere Links erscheinen darunter.',
                components: { RowLabel: rowLabel(['label', 'url'], 'Ticket-Link') },
              },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'label', type: 'text', label: 'Button-Text', defaultValue: 'Tickets sichern' },
                    { name: 'provider', type: 'select', label: 'Anbieter', options: TICKET_PROVIDERS, defaultValue: 'eventfrog' },
                  ],
                },
                linkField({ name: 'url', label: 'Ticket-Adresse', required: true, external: true, admin: { placeholder: 'https://eventfrog.ch/…' } }),
                {
                  name: 'clicks',
                  type: 'number',
                  defaultValue: 0,
                  label: 'Klicks bisher',
                  admin: { readOnly: true, description: 'Wird automatisch gezählt und beim Speichern nicht verändert.' },
                  access: { read: loggedInField },
                },
              ],
            },
            linkField({ name: 'waitlistUrl', label: 'Warteliste / Ticket-Tausch', external: true, admin: { description: 'Nur bei «Ausverkauft»: Der Button führt dann hierhin.' } }),
          ],
        },
        {
          label: 'Nach dem Event',
          description: 'Für das Archiv: Fotos, Aftermovie und ein kurzer Rückblick.',
          fields: [
            linkField({ name: 'aftermovieUrl', label: 'Aftermovie (YouTube- oder Instagram-Link)' }),
            { name: 'gallery', type: 'upload', relationTo: 'media', hasMany: true, label: 'Fotos' },
            { name: 'recap', type: 'textarea', label: 'Rückblick (kurz)' },
          ],
        },
        { label: 'Google & Teilen', fields: [seoField] },
      ],
    },
    {
      name: 'ticketStatus',
      type: 'select',
      label: 'Ticket-Status',
      defaultValue: 'onsale',
      required: true,
      options: TICKET_STATUS,
      admin: {
        position: 'sidebar',
        description: 'Ändern und «Änderungen veröffentlichen». Bei «Abgesagt» oder «Verschoben» verschwindet der Ticket-Button.',
        components: {
          Cell: { path: '@/components/admin/StatusCell#StatusCell', clientProps: { tones: { onsale: 'green', few: 'amber', soldout: 'red', soon: 'blue', door: 'grey', free: 'green', postponed: 'amber', cancelled: 'red' } } },
        },
      },
    },
    { name: 'flyer', type: 'upload', relationTo: 'media', label: 'Flyer / Keyvisual', admin: { position: 'sidebar', description: 'Hochformat (4:5) ideal.' } },
    { name: 'label', type: 'relationship', relationTo: 'labels', label: 'Label', admin: { position: 'sidebar' } },
    { name: 'featured', type: 'checkbox', label: 'Hervorheben', admin: { position: 'sidebar', description: 'Steht auf der Startseite zuoberst bei «Nächste Events» (mit Marke «Highlight»). Der Tickets-Knopf oben führt zuerst zu diesem Event, solange der Vorverkauf läuft.' } },
    slugField('title', { withDate: 'startDate' }),
  ],
}

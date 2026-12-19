import type { CollectionConfig, FieldAccess } from 'payload'
import { APIError } from 'payload'
import { isAdmin, loggedIn } from '../access'
import { newsletterEndpoints } from '../endpoints/newsletter'
import { linkField } from '../fields'

const internal = (ctx: Record<string, unknown> | undefined) => Boolean(ctx?.newsletterInternal)
/** Inhalt nur änderbar, solange die Ausgabe nicht verschickt wird/wurde. */
const editable: FieldAccess = ({ doc }) => !doc || !doc.status || doc.status === 'draft'
const never: FieldAccess = () => false
const sys = { create: never, update: never }

const SYSTEM_DEFAULTS = {
  status: 'draft',
  recipients: 0,
  sentCount: 0,
  failedCount: 0,
  skippedCount: 0,
  startedAt: null,
  finishedAt: null,
  heartbeatAt: null,
  stopRequested: false,
  lastError: null,
  sentBy: null,
  snapshotSubject: null,
  snapshotHtml: null,
  snapshotText: null,
}

/**
 * Newsletter-Ausgaben: einfacher Builder (Betreff, Vorschautext, Einleitung, Events, optional Text und Button)
 * mit Live-Vorschau, Testmail und Versand an alle bestätigten Abonnenten (Panel rechts).
 */
export const Newsletters: CollectionConfig = {
  slug: 'newsletters',
  labels: { singular: 'Newsletter', plural: 'Newsletter' },
  admin: {
    useAsTitle: 'subject',
    group: 'Newsletter',
    defaultColumns: ['subject', 'status', 'finishedAt', 'sentCount', 'updatedAt'],
    description: 'Neue Ausgabe anlegen, Events auswählen, rechts die Vorschau prüfen, Testmail an dich schicken, dann «An alle senden». Verschickte Ausgaben bleiben als Archiv; für eine ähnliche Ausgabe «Duplizieren».',
    listSearchableFields: ['subject'],
    hideAPIURL: true,
  },
  defaultSort: '-createdAt',
  access: {
    read: loggedIn,
    create: loggedIn,
    update: loggedIn,
    // Nur Admins dürfen löschen, und nie während des Versands
    delete: isAdmin,
  },
  endpoints: newsletterEndpoints,
  hooks: {
    beforeChange: [
      ({ data, operation, context }) => {
        if (internal(context)) return data
        // Neue Ausgaben (auch «Duplizieren») starten immer als Entwurf ohne Versanddaten
        if (operation === 'create') Object.assign(data, SYSTEM_DEFAULTS)
        return data
      },
    ],
    beforeDelete: [
      async ({ id, req }) => {
        const doc = await req.payload.findByID({ collection: 'newsletters', id, depth: 0, overrideAccess: true })
        if (doc.status === 'sending') throw new APIError('Die Ausgabe wird gerade gesendet. Zuerst anhalten.', 409, null, true)
      },
    ],
    afterDelete: [
      async ({ id, req }) => {
        await req.payload.delete({ collection: 'newsletter-deliveries', where: { newsletterId: { equals: id } }, overrideAccess: true, req })
      },
    ],
  },
  fields: [
    {
      name: 'subject',
      type: 'text',
      label: 'Betreff',
      required: true,
      maxLength: 120,
      access: { update: editable },
      admin: { description: 'Kurz und konkret, z. B. «Impact Rave am 31.01. – Vorverkauf läuft». Erscheint auch als grosse Überschrift in der Mail.' },
    },
    {
      name: 'preheader',
      type: 'text',
      label: 'Vorschautext',
      maxLength: 150,
      access: { update: editable },
      admin: { description: 'Ein Satz, der im Posteingang neben dem Betreff erscheint, z. B. «Line-up, Location und Early-Bird-Tickets».' },
    },
    {
      name: 'intro',
      type: 'textarea',
      label: 'Einleitung',
      maxLength: 2000,
      access: { update: editable },
      admin: { rows: 4, description: 'Ein paar Sätze zum Einstieg. Leerzeile = neuer Absatz. Links (https://…) werden automatisch klickbar. Hat jemand einen Vornamen angegeben, steht davor «Hi Vorname».' },
    },
    {
      name: 'events',
      type: 'relationship',
      relationTo: 'events',
      hasMany: true,
      label: 'Events',
      maxRows: 8,
      access: { update: editable },
      filterOptions: () => ({ _status: { equals: 'published' } }),
      admin: {
        description: 'Events auswählen, die du anpreisen willst (Reihenfolge per Ziehen). Flyer, Datum, Ort, Label, Line-up und der Ticket-Button mit aktuellem Status kommen automatisch aus dem Event.',
        sortOptions: '-startDate',
      },
    },
    {
      type: 'collapsible',
      label: 'Weiterer Text und Button (optional)',
      admin: { initCollapsed: true },
      fields: [
        { name: 'textTitle', type: 'text', label: 'Zwischentitel', maxLength: 120, access: { update: editable } },
        { name: 'text', type: 'textarea', label: 'Text', maxLength: 5000, access: { update: editable }, admin: { rows: 5, description: 'Erscheint unter den Events. Leerzeile = neuer Absatz.' } },
        {
          type: 'row',
          fields: [
            { name: 'ctaLabel', type: 'text', label: 'Button-Text', maxLength: 40, access: { update: editable }, admin: { placeholder: 'Alle Events ansehen', width: '40%' } },
            // gleiche Link-Prüfung wie überall im OS (https:// wird ergänzt, keine javascript:- oder //fremd-Links)
            linkField({ name: 'ctaUrl', label: 'Button-Link', access: { update: editable }, admin: { placeholder: 'https://www.constructs.ch/events', width: '60%' } }),
          ],
        },
      ],
    },

    // Rechte Spalte: Versand, Vorschau
    { name: 'versand', type: 'ui', label: 'Versand', admin: { position: 'sidebar', components: { Field: '@/components/admin/NewsletterPanel#NewsletterPanel' } } },

    // Systemfelder (nur der Versand-Motor schreibt sie)
    {
      name: 'status',
      type: 'select',
      label: 'Status',
      defaultValue: 'draft',
      index: true,
      access: sys,
      options: [
        { label: 'Entwurf', value: 'draft' },
        { label: 'Wird gesendet', value: 'sending' },
        { label: 'Pausiert', value: 'paused' },
        { label: 'Gesendet', value: 'sent' },
        { label: 'Gesendet, mit Fehlern', value: 'partial' },
        { label: 'Fehlgeschlagen', value: 'failed' },
      ],
      admin: {
        position: 'sidebar',
        readOnly: true,
        condition: () => false,
        components: { Cell: { path: '@/components/admin/StatusCell#StatusCell', clientProps: { tones: { draft: 'grey', sending: 'blue', paused: 'amber', sent: 'green', partial: 'amber', failed: 'red' } } } },
      },
    },
    { name: 'finishedAt', type: 'date', label: 'Gesendet am', access: sys, admin: { readOnly: true, condition: () => false, date: { displayFormat: 'dd.MM.yyyy HH:mm' } } },
    { name: 'sentCount', type: 'number', label: 'Zugestellt', defaultValue: 0, access: sys, admin: { readOnly: true, condition: () => false } },
    { name: 'failedCount', type: 'number', label: 'Fehler', defaultValue: 0, access: sys, admin: { readOnly: true, condition: () => false } },
    { name: 'skippedCount', type: 'number', label: 'Übersprungen', defaultValue: 0, access: sys, admin: { readOnly: true, condition: () => false } },
    { name: 'recipients', type: 'number', label: 'Empfänger', defaultValue: 0, access: sys, admin: { readOnly: true, condition: () => false } },
    { name: 'startedAt', type: 'date', label: 'Gestartet am', access: sys, admin: { hidden: true } },
    { name: 'heartbeatAt', type: 'date', access: sys, admin: { hidden: true } },
    { name: 'stopRequested', type: 'checkbox', defaultValue: false, access: sys, admin: { hidden: true } },
    { name: 'lastError', type: 'text', access: sys, admin: { hidden: true } },
    { name: 'sentBy', type: 'text', label: 'Gesendet von', access: sys, admin: { hidden: true } },
    { name: 'snapshotSubject', type: 'text', access: sys, admin: { hidden: true } },
    { name: 'snapshotHtml', type: 'textarea', access: sys, admin: { hidden: true } },
    { name: 'snapshotText', type: 'textarea', access: sys, admin: { hidden: true } },
  ],
  timestamps: true,
}

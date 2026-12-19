import type { CollectionConfig, FieldAccess, TextField } from 'payload'
import { loggedIn, publishedOrLoggedIn } from '../access'
import { pageBlocks } from '../blocks'
import { seoField, slugField } from '../fields'
import { previewPath } from '../fields/admin'
import { PROTECTED_PAGES, protectSystemPages } from '../hooks/deleteGuard'
import { revalidateAfterChange, revalidateAfterDelete } from '../hooks/revalidate'

/** Adresse von Systemseiten (Impressum, Datenschutz …) nicht änderbar: Footer, Cookie-Banner und Mails verlinken darauf. */
const slugEditable: FieldAccess = ({ doc }) => !PROTECTED_PAGES.includes(String(doc?.slug || ''))
const baseSlug = slugField('title') as TextField

/** Freie Seiten & Landingpages (inkl. Impressum, Datenschutz, AGB, Awareness). */
export const Pages: CollectionConfig = {
  slug: 'pages',
  labels: { singular: 'Seite', plural: 'Seiten' },
  admin: {
    useAsTitle: 'title',
    group: 'Website',
    defaultColumns: ['title', 'slug', 'updatedAt', '_status'],
    listSearchableFields: ['title', 'slug'],
    description: 'Jede Seite ist unter constructs.ch/<adresse> erreichbar. Baue Landingpages aus Bausteinen (Titelbild, Text, Events, FAQ, Newsletter …). Rechtstexte und Newsletter-Seiten können bearbeitet, aber nicht gelöscht werden.',
    livePreview: { url: ({ data }) => previewPath(`/${data?.slug || ''}`) },
    preview: (doc) => (doc?.slug ? previewPath(`/${doc.slug}`) : null),
    pagination: { defaultLimit: 25, limits: [10, 25, 50, 100] },
    hideAPIURL: true,
  },
  versions: { drafts: { validate: true }, maxPerDoc: 30 },
  access: { read: publishedOrLoggedIn, create: loggedIn, update: loggedIn, delete: loggedIn },
  hooks: { afterChange: [revalidateAfterChange], afterDelete: [revalidateAfterDelete], beforeDelete: [protectSystemPages] },
  fields: [
    { name: 'title', type: 'text', required: true, label: 'Titel', hooks: { beforeDuplicate: [({ value }) => (value ? `${value} (Kopie)` : value)] } },
    { name: 'intro', type: 'textarea', label: 'Einleitung', admin: { description: 'Ein bis zwei Sätze unter dem Titel.' } },
    { name: 'layout', type: 'blocks', label: 'Inhalt (Bausteine)', labels: { singular: 'Baustein', plural: 'Bausteine' }, blocks: pageBlocks },
    {
      name: 'legalNotice',
      type: 'checkbox',
      label: 'Rechtstext',
      admin: { position: 'sidebar', description: 'Schlichtes Layout mit Stand-Datum.' },
    },
    {
      name: 'legalDate',
      type: 'date',
      label: 'Stand',
      admin: { position: 'sidebar', condition: (d) => Boolean(d?.legalNotice), date: { pickerAppearance: 'dayOnly', displayFormat: 'dd.MM.yyyy' }, description: 'Datum der letzten inhaltlichen Änderung. Bleibt fest (nicht das Speicherdatum), nur bei echten Textänderungen anpassen.' },
    },
    { name: 'showInFooter', type: 'checkbox', label: 'Im Footer verlinken', admin: { position: 'sidebar' } },
    {
      ...baseSlug,
      access: { update: slugEditable },
      admin: { ...baseSlug.admin, description: 'Wird beim ersten Speichern automatisch erzeugt. Bei Rechtstexten und Newsletter-Seiten fest.' },
    },
    seoField,
  ],
}

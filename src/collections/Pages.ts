import type { CollectionConfig } from 'payload'
import { loggedIn, publishedOrLoggedIn } from '../access'
import { pageBlocks } from '../blocks'
import { seoField, slugField } from '../fields'
import { revalidateAfterChange, revalidateAfterDelete } from '../hooks/revalidate'

/** Freie Seiten & Landingpages (inkl. Impressum, Datenschutz, AGB, Awareness). */
export const Pages: CollectionConfig = {
  slug: 'pages',
  labels: { singular: 'Seite', plural: 'Seiten & Landingpages' },
  admin: {
    useAsTitle: 'title',
    group: 'Inhalte',
    defaultColumns: ['title', 'slug', 'updatedAt', '_status'],
    description: 'Jede Seite ist unter constructs.ch/<slug> erreichbar. Baue Landingpages aus Bausteinen (Hero, Text, Events, FAQ, Newsletter …).',
    livePreview: { url: ({ data }) => `${process.env.NEXT_PUBLIC_SERVER_URL || ''}/${data?.slug || ''}` },
    preview: (doc) => `${process.env.NEXT_PUBLIC_SERVER_URL || ''}/${doc?.slug || ''}`,
  },
  versions: { drafts: true, maxPerDoc: 30 },
  access: { read: publishedOrLoggedIn, create: loggedIn, update: loggedIn, delete: loggedIn },
  hooks: { afterChange: [revalidateAfterChange], afterDelete: [revalidateAfterDelete] },
  fields: [
    { name: 'title', type: 'text', required: true, label: 'Titel' },
    { name: 'intro', type: 'textarea', label: 'Lead-Text' },
    { name: 'layout', type: 'blocks', label: 'Inhalt (Bausteine)', blocks: pageBlocks },
    {
      name: 'legalNotice',
      type: 'checkbox',
      label: 'Rechtstext (zeigt Stand-Datum, schlichtes Layout)',
      admin: { position: 'sidebar' },
    },
    { name: 'showInFooter', type: 'checkbox', label: 'Im Footer verlinken', admin: { position: 'sidebar' } },
    slugField('title'),
    seoField,
  ],
}

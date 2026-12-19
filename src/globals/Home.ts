import type { GlobalConfig } from 'payload'
import { loggedIn } from '../access'
import { pageBlocks } from '../blocks'
import { previewPath, rowLabel } from '../fields/admin'
import { revalidateGlobal } from '../hooks/revalidate'

export const Home: GlobalConfig = {
  slug: 'home',
  label: 'Startseite',
  admin: {
    group: 'Website',
    description: 'Texte der Startseite. Events, Labels und Partner erscheinen automatisch, hier nur die festen Texte.',
    livePreview: { url: () => previewPath('/') },
    preview: () => previewPath('/'),
    hideAPIURL: true,
  },
  access: { read: () => true, update: loggedIn },
  hooks: { afterChange: [revalidateGlobal] },
  fields: [
    {
      type: 'collapsible',
      label: 'Kopfbereich',
      fields: [
        { name: 'kicker', type: 'text', label: 'Kleine Zeile über dem Titel', defaultValue: 'Brand experience & event agency · Zürich' },
        { name: 'headline', type: 'text', label: 'Grosser Titel', defaultValue: 'We construct your nightlife experience.' },
      ],
    },
    {
      type: 'collapsible',
      label: 'Labels',
      fields: [
        { name: 'labelsTitle', type: 'text', defaultValue: 'Unsere Labels', label: 'Titel' },
        { name: 'labelsText', type: 'text', label: 'Text', defaultValue: 'Zwei Labels, zwei Sounds, eine Crew hinter der Produktion.' },
      ],
    },
    {
      name: 'services',
      type: 'array',
      label: 'Leistungen (Agentur)',
      labels: { singular: 'Leistung', plural: 'Leistungen' },
      admin: { initCollapsed: true, components: { RowLabel: rowLabel(['title'], 'Leistung') } },
      fields: [
        { name: 'title', type: 'text', required: true, label: 'Titel' },
        { name: 'text', type: 'textarea', label: 'Text' },
      ],
    },
    { name: 'extraBlocks', type: 'blocks', label: 'Zusätzliche Bausteine (unten)', labels: { singular: 'Baustein', plural: 'Bausteine' }, blocks: pageBlocks },
  ],
}

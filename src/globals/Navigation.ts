import type { Field, GlobalConfig } from 'payload'
import { loggedIn } from '../access'
import { linkField } from '../fields'
import { rowLabel } from '../fields/admin'
import { revalidateGlobal } from '../hooks/revalidate'

const linkFields: Field[] = [
  {
    type: 'row',
    fields: [
      { name: 'label', type: 'text', required: true, label: 'Text', admin: { width: '40%', placeholder: 'Events' } },
      linkField({ name: 'href', label: 'Link', required: true, admin: { width: '60%', description: 'Intern: /events · Extern: https://… · Smart Link: /go/name' } }),
    ],
  },
]

export const Navigation: GlobalConfig = {
  slug: 'navigation',
  label: 'Navigation',
  admin: { group: 'Website', description: 'Menü oben auf jeder Seite. Reihenfolge per Ziehen ändern.', hideAPIURL: true },
  access: { read: () => true, update: loggedIn },
  hooks: { afterChange: [revalidateGlobal] },
  fields: [
    {
      name: 'main',
      type: 'array',
      label: 'Hauptmenü',
      labels: { singular: 'Menüpunkt', plural: 'Menüpunkte' },
      maxRows: 8,
      admin: { initCollapsed: true, components: { RowLabel: rowLabel(['label', 'href'], 'Menüpunkt') } },
      fields: [
        ...linkFields,
        {
          name: 'children',
          type: 'array',
          label: 'Untermenü (optional)',
          labels: { singular: 'Unterpunkt', plural: 'Unterpunkte' },
          maxRows: 10,
          admin: { initCollapsed: true, components: { RowLabel: rowLabel(['label', 'href'], 'Unterpunkt') } },
          fields: linkFields,
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'ctaLabel', type: 'text', label: 'Button rechts: Text', defaultValue: 'Tickets', admin: { width: '40%' } },
        linkField({ name: 'ctaHref', label: 'Button rechts: Link', defaultValue: '/events', admin: { width: '60%' } }),
      ],
    },
  ],
}

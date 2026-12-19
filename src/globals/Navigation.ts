import type { GlobalConfig } from 'payload'
import { loggedIn, validateHref } from '../access'
import { revalidateGlobal } from '../hooks/revalidate'

const linkFields = [
  { name: 'label', type: 'text' as const, required: true },
  { name: 'href', type: 'text' as const, required: true, validate: validateHref, admin: { description: 'Intern: /events · Extern: https://… · Smart Link: /go/slug' } },
]

export const Navigation: GlobalConfig = {
  slug: 'navigation',
  label: 'Navigation',
  admin: { group: 'Inhalte' },
  access: { read: () => true, update: loggedIn },
  hooks: { afterChange: [revalidateGlobal] },
  fields: [
    {
      name: 'main',
      type: 'array',
      label: 'Hauptmenü',
      fields: [...linkFields, { name: 'children', type: 'array', label: 'Untermenü', fields: linkFields }],
    },
    { name: 'ctaLabel', type: 'text', label: 'Button rechts (Text)', defaultValue: 'Tickets' },
    { name: 'ctaHref', type: 'text', label: 'Button rechts (Link)', defaultValue: '/events', validate: validateHref },
  ],
}

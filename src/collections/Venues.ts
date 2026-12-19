import type { CollectionConfig, FieldAccess } from 'payload'
import { anyone, loggedIn, validateHttpUrl } from '../access'
import { revalidateAfterChange } from '../hooks/revalidate'

/** Off-Location: Adresse über die öffentliche API erst zeigen, wenn «Adresse später» nicht mehr angehakt ist. */
const hideIfSecret: FieldAccess = ({ req, doc }) => Boolean(req.user) || !doc?.secretLocation

export const Venues: CollectionConfig = {
  slug: 'venues',
  labels: { singular: 'Location', plural: 'Locations' },
  admin: { useAsTitle: 'name', group: 'Events', defaultColumns: ['name', 'city'] },
  access: { read: anyone, create: loggedIn, update: loggedIn, delete: loggedIn },
  hooks: { afterChange: [revalidateAfterChange] },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      type: 'row',
      fields: [
        { name: 'street', type: 'text', label: 'Strasse', access: { read: hideIfSecret } },
        { name: 'zip', type: 'text', label: 'PLZ', admin: { width: '20%' } },
        { name: 'city', type: 'text', label: 'Ort', defaultValue: 'Zürich' },
      ],
    },
    { name: 'country', type: 'text', defaultValue: 'CH', label: 'Land (ISO)' },
    { name: 'website', type: 'text', validate: validateHttpUrl },
    { name: 'mapsUrl', type: 'text', label: 'Google-Maps-Link (optional)', admin: { description: 'Leer = wird aus der Adresse erzeugt.' }, validate: validateHttpUrl, access: { read: hideIfSecret } },
    { name: 'secretLocation', type: 'checkbox', label: 'Off-Location: Adresse erst später bekanntgeben' },
  ],
}

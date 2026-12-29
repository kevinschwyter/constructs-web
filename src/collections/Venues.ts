import type { CollectionConfig, FieldAccess } from 'payload'
import { anyone, loggedIn } from '../access'
import { linkField } from '../fields'
import { preventDeleteIfUsed } from '../hooks/deleteGuard'
import { revalidateAfterChange, revalidateAfterDelete } from '../hooks/revalidate'

/**
 * Off-Location: Strasse, PLZ, Website und Karte über die öffentliche API erst zeigen, wenn «Adresse später» nicht mehr angehakt ist.
 * Ohne Dokument (Filter/Sortierung per `where`/`sort`) prüft Payload nur das Feld, nicht den Eintrag: dann für Besucher
 * immer verweigern, sonst liesse sich die geheime Adresse mit `where[street][like]=…` Buchstabe für Buchstabe erraten.
 */
const hideIfSecret: FieldAccess = ({ req, doc }) => Boolean(req.user) || (doc && doc.secretLocation !== undefined ? !doc.secretLocation : false)

export const Venues: CollectionConfig = {
  slug: 'venues',
  labels: { singular: 'Location', plural: 'Locations' },
  admin: {
    useAsTitle: 'name',
    group: 'Events',
    defaultColumns: ['name', 'city', 'secretLocation'],
    listSearchableFields: ['name', 'city', 'street'],
    description: 'Clubs und Orte, an denen Events stattfinden. Die Adresse erscheint auf der Eventseite, im Kalender-Eintrag und bei Google.',
    hideAPIURL: true,
  },
  access: { read: anyone, create: loggedIn, update: loggedIn, delete: loggedIn },
  defaultSort: 'name',
  forceSelect: { secretLocation: true },
  hooks: {
    afterChange: [revalidateAfterChange],
    afterDelete: [revalidateAfterDelete],
    beforeDelete: [preventDeleteIfUsed('Diese Location', [{ collection: 'events', where: (id) => ({ venue: { equals: id } }), label: 'Events' }])],
  },
  fields: [
    { name: 'name', type: 'text', required: true, label: 'Name', admin: { placeholder: 'z. B. Komplex 457' } },
    {
      type: 'row',
      fields: [
        { name: 'street', type: 'text', label: 'Strasse', access: { read: hideIfSecret } },
        { name: 'zip', type: 'text', label: 'PLZ', access: { read: hideIfSecret }, admin: { width: '20%' } },
        { name: 'city', type: 'text', label: 'Ort', defaultValue: 'Zürich' },
      ],
    },
    { name: 'country', type: 'text', defaultValue: 'CH', label: 'Land', admin: { description: 'Länderkürzel, z. B. CH, DE.', width: '30%' } },
    { ...linkField({ name: 'website', label: 'Website', external: true }), access: { read: hideIfSecret } },
    { ...linkField({ name: 'mapsUrl', label: 'Google-Maps-Link (optional)', external: true, admin: { description: 'Leer = wird aus der Adresse erzeugt.' } }), access: { read: hideIfSecret } },
    {
      name: 'secretLocation',
      type: 'checkbox',
      label: 'Off-Location: Adresse erst später bekanntgeben',
      admin: { description: 'Angehakt = Strasse, PLZ, Website und Karte bleiben öffentlich verborgen. Name und Ort werden gezeigt: Bei geheimen Orten als Namen nur «Off-Location» eintragen.' },
    },
  ],
}

import type { GlobalConfig } from 'payload'
import { loggedIn } from '../access'
import { pageBlocks } from '../blocks'
import { revalidateGlobal } from '../hooks/revalidate'

export const Home: GlobalConfig = {
  slug: 'home',
  label: 'Startseite',
  admin: {
    group: 'Inhalte',
    livePreview: { url: () => `${process.env.NEXT_PUBLIC_SERVER_URL || ''}/` },
  },
  access: { read: () => true, update: loggedIn },
  hooks: { afterChange: [revalidateGlobal] },
  fields: [
    { name: 'kicker', type: 'text', defaultValue: 'Brand experience & event agency · Zürich' },
    { name: 'headline', type: 'text', defaultValue: 'We construct your nightlife experience.' },
    { name: 'labelsTitle', type: 'text', defaultValue: 'Unsere Labels', label: 'Titel Labels' },
    { name: 'labelsText', type: 'text', defaultValue: 'Vier Crowds, vier Sounds, eine Crew hinter der Produktion.' },
    {
      name: 'services',
      type: 'array',
      label: 'Leistungen (Agentur)',
      fields: [
        { name: 'title', type: 'text', required: true },
        { name: 'text', type: 'textarea' },
      ],
    },
    { name: 'extraBlocks', type: 'blocks', label: 'Zusätzliche Bausteine (unten)', blocks: pageBlocks },
  ],
}

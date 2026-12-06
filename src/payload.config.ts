import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { de } from '@payloadcms/translations/languages/de'
import path from 'path'
import { buildConfig } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { Events } from './collections/Events'
import { Inquiries } from './collections/Inquiries'
import { Labels } from './collections/Labels'
import { Links } from './collections/Links'
import { Media } from './collections/Media'
import { Pages } from './collections/Pages'
import { Partners } from './collections/Partners'
import { Projects } from './collections/Projects'
import { Subscribers } from './collections/Subscribers'
import { Team } from './collections/Team'
import { Users } from './collections/Users'
import { Venues } from './collections/Venues'
import { exportEndpoint } from './endpoints/export'
import { Home } from './globals/Home'
import { Navigation } from './globals/Navigation'
import { Settings } from './globals/Settings'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const dbUri = process.env.DATABASE_URI || 'file:./constructs.db'
const db = dbUri.startsWith('postgres')
  ? postgresAdapter({ pool: { connectionString: dbUri } })
  : sqliteAdapter({ client: { url: dbUri } })

const email = process.env.SMTP_HOST
  ? nodemailerAdapter({
      defaultFromAddress: process.env.SMTP_FROM || 'info@constructs.ch',
      defaultFromName: 'CONSTRUCTS',
      transportOptions: {
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      },
    })
  : undefined

export default buildConfig({
  serverURL: process.env.NEXT_PUBLIC_SERVER_URL || '',
  routes: { admin: '/os' },
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
      importMapFile: path.resolve(dirname, 'app/(payload)/os/importMap.js'),
    },
    meta: {
      titleSuffix: ' · CONSTRUCTS OS',
      icons: [{ rel: 'icon', type: 'image/svg+xml', url: '/favicon.svg' }],
    },
    components: {
      graphics: { Logo: '@/components/admin/Logo#Logo', Icon: '@/components/admin/Icon#Icon' },
      beforeDashboard: ['@/components/admin/Dashboard#Dashboard'],
    },
    livePreview: {
      breakpoints: [
        { label: 'Handy', name: 'mobile', width: 390, height: 844 },
        { label: 'Tablet', name: 'tablet', width: 834, height: 1112 },
        { label: 'Desktop', name: 'desktop', width: 1440, height: 900 },
      ],
    },
    dateFormat: 'dd.MM.yyyy HH:mm',
  },
  i18n: { supportedLanguages: { de }, fallbackLanguage: 'de' },
  collections: [Events, Labels, Venues, Pages, Projects, Team, Partners, Media, Links, Inquiries, Subscribers, Users],
  globals: [Home, Navigation, Settings],
  endpoints: [exportEndpoint],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db,
  email,
  sharp,
  graphQL: { disable: true },
  upload: { limits: { fileSize: 50_000_000 } },
})

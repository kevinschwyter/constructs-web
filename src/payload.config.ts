import { sqliteAdapter } from '@payloadcms/db-sqlite'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
import { FixedToolbarFeature, lexicalEditor } from '@payloadcms/richtext-lexical'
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
import { NewsletterDeliveries } from './collections/NewsletterDeliveries'
import { Newsletters } from './collections/Newsletters'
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
import { scheduleRetention } from './hooks/retention'
import { UPLOAD_MAX_BYTES, UPLOAD_TOO_BIG } from './lib/uploadLimit'

// Speicher sparen (Render Free: 512 MB): libvips-Cache aus, höchstens 2 Bild-Threads.
// Gilt für Uploads im OS und den Next-Bildoptimierer (gleiche sharp-Instanz).
sharp.cache(false)
sharp.concurrency(2)

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

const dbUri = process.env.DATABASE_URI || 'file:./constructs.db'
const db = dbUri.startsWith('postgres')
  ? postgresAdapter({ pool: { connectionString: dbUri } })
  : sqliteAdapter({ client: { url: dbUri } })

// Mailversand (Newsletter, Anfragen). Ohne SMTP_HOST wird nichts verschickt; das OS zeigt das an.
const email = process.env.SMTP_HOST
  ? nodemailerAdapter({
      defaultFromAddress: process.env.SMTP_FROM || 'info@constructs.ch',
      defaultFromName: 'CONSTRUCTS',
      skipVerify: process.env.NODE_ENV !== 'production',
      transportOptions: {
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: Number(process.env.SMTP_PORT) === 465,
        // Login nur, wenn ein Benutzer gesetzt ist (sonst scheitert jeder Versand an «Missing credentials»)
        ...(process.env.SMTP_USER ? { auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } } : {}),
        // Verbindung für den Newsletter-Versand wiederverwenden statt pro Mail neu aufzubauen
        pool: true,
        maxConnections: 1,
        maxMessages: 100,
      } as never, // Pool-Optionen fehlen im Typ von transportOptions
    })
  : undefined

// Erlaubte Herkünfte für Cookie-Login (CSRF-Schutz). Fehlt die Server-URL, nur warnen (Build darf nicht brechen).
const serverUrl = (process.env.NEXT_PUBLIC_SERVER_URL || process.env.RENDER_EXTERNAL_URL || '').replace(/\/$/, '')
if (!serverUrl && process.env.NODE_ENV === 'production') {
  console.warn('\n  WARNUNG: NEXT_PUBLIC_SERVER_URL ist nicht gesetzt. CSRF-Schutz des OS erlaubt nur constructs.ch; Mail-Links zeigen auf www.constructs.ch.\n')
}
const csrf = [...new Set([serverUrl, 'https://constructs.ch', 'https://www.constructs.ch'].filter(Boolean))]

export default buildConfig({
  serverURL: process.env.NEXT_PUBLIC_SERVER_URL || '',
  routes: { admin: '/os' },
  csrf,
  maxDepth: 4,
  admin: {
    user: Users.slug,
    avatar: 'default', // kein Gravatar (sonst gehen E-Mail-Hashes an Dritte)
    importMap: {
      baseDir: path.resolve(dirname),
      importMapFile: path.resolve(dirname, 'app/(payload)/os/importMap.js'),
    },
    meta: {
      titleSuffix: ' · CONSTRUCTS OS',
      description: 'Admin-Bereich der CONSTRUCTS Webseite',
      icons: [{ rel: 'icon', type: 'image/svg+xml', url: '/favicon.svg' }],
    },
    components: {
      graphics: { Logo: '@/components/admin/Logo#Logo', Icon: '@/components/admin/Icon#Icon' },
      beforeDashboard: ['@/components/admin/Dashboard#Dashboard'],
      beforeLogin: ['@/components/admin/BeforeLogin#BeforeLogin'],
      // Hinweis «Testversion, Daten flüchtig» nur mit EPHEMERAL_DATA=1 (Render)
      header: ['@/components/admin/EnvBanner#EnvBanner'],
    },
    livePreview: {
      breakpoints: [
        { label: 'Handy', name: 'mobile', width: 390, height: 844 },
        { label: 'Tablet', name: 'tablet', width: 834, height: 1112 },
        { label: 'Desktop', name: 'desktop', width: 1440, height: 900 },
      ],
    },
    dateFormat: 'dd.MM.yyyy HH:mm',
    // Alle Zeiten in Zürcher Zeit (Sommer-/Winterzeit automatisch), egal wo der Server läuft
    timezones: { supportedTimezones: [{ label: 'Zürich', value: 'Europe/Zurich' }], defaultTimezone: 'Europe/Zurich' },
  },
  i18n: {
    supportedLanguages: { de },
    fallbackLanguage: 'de',
    // Verständlichere Texte als die Payload-Standards
    translations: {
      de: {
        error: { userLocked: 'Zu viele falsche Versuche: Das Konto ist für 15 Minuten gesperrt. Danach erneut versuchen oder eine Person mit Admin-Zugang fragen.' },
        general: { payloadSettings: 'Persönliche Einstellungen' },
        // Ohne Mail-Server (SMTP_HOST leer) ehrlich sagen, dass keine Reset-Mail kommt
        authentication: process.env.SMTP_HOST
          ? { checkYourEmailForPasswordReset: 'Falls die Adresse zu einem Konto gehört, kommt gleich eine Mail mit einem Link zum Zurücksetzen. Bitte auch im Spam-Ordner nachsehen.' }
          : {
              forgotPasswordEmailInstructions: 'Passwort-Mails sind noch nicht eingerichtet. Eine Person mit Admin-Zugang kann dir unter «Benutzer» ein neues Passwort setzen.',
              emailSent: 'Keine Mail verschickt',
              checkYourEmailForPasswordReset: 'Passwort-Mails sind noch nicht eingerichtet. Bitte eine Person mit Admin-Zugang bitten, dir unter «Benutzer» ein neues Passwort zu setzen.',
            },
      },
    },
  },
  // Reihenfolge = Reihenfolge der Gruppen im Menü: Events · Website · Medien · Kontakte · Newsletter · Marketing · System
  collections: [Events, Labels, Venues, Pages, Projects, Team, Partners, Media, Inquiries, Newsletters, Subscribers, NewsletterDeliveries, Links, Users],
  globals: [Home, Navigation, Settings],
  endpoints: [exportEndpoint],
  // Feste Werkzeugleiste: Fett, Listen, Links sind sichtbar statt nur beim Markieren
  editor: lexicalEditor({ features: ({ defaultFeatures }) => [...defaultFeatures, FixedToolbarFeature()] }),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db,
  email,
  sharp,
  graphQL: { disable: true },
  // Löschfristen (Newsletter 30 Tage, Anfragen 24 Monate) täglich im Serverprozess durchsetzen
  onInit: (payload) => scheduleRetention(payload),
  // Grösser: Payload bricht ab und meldet UPLOAD_TOO_BIG (statt englischem Standardtext)
  upload: { limits: { fileSize: UPLOAD_MAX_BYTES }, responseOnLimit: UPLOAD_TOO_BIG },
})

import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import { CookieConsent } from '../../components/site/CookieConsent'
import { Effects } from '../../components/site/Effects'
import { Footer } from '../../components/site/Footer'
import { Header } from '../../components/site/Header'
import { JsonLd } from '../../components/site/JsonLd'
import { Preloader, PRELOADER_SCRIPT } from '../../components/site/Preloader'
import { Tracking } from '../../components/site/Tracking'
import { SITE_URL } from '../../lib/format'
import { getHome, getLabels, getSettings } from '../../lib/payload'
import { organizationSchema, websiteSchema } from '../../lib/schema'
import './styles.css'

const kanit = localFont({
  src: [
    { path: '../../fonts/kanit-200-latin.woff2', weight: '200' },
    { path: '../../fonts/kanit-300-latin.woff2', weight: '300' },
    { path: '../../fonts/kanit-500-latin.woff2', weight: '500' },
    { path: '../../fonts/kanit-600-latin.woff2', weight: '600' },
  ],
  display: 'swap',
  // Eigene Ersatzschrift pro Schnitt (styles.css, «Kanit Ersatz»): next/font rechnet nur einen Wert für alle Schnitte, Titel sprangen beim Laden
  adjustFontFallback: false,
  variable: '--font-kanit',
  fallback: ['Kanit Ersatz', 'Helvetica Neue', 'Arial', 'sans-serif'],
})

export const revalidate = 300

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings()
  const name = s.siteName || 'CONSTRUCTS'
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: `${name} – Eventagentur & Techno-Raves in Zürich`, template: `%s | ${name}` },
    description: s.description || undefined,
    applicationName: name,
    creator: s.company?.legalName || 'CONSTRUCTS GmbH',
    publisher: s.company?.legalName || 'CONSTRUCTS GmbH',
    category: 'Events',
    authors: [{ name: s.company?.legalName || 'CONSTRUCTS GmbH' }],
    formatDetection: { telephone: false },
    icons: { icon: [{ url: '/favicon.svg', type: 'image/svg+xml' }, { url: '/favicon-32.png', sizes: '32x32' }], apple: '/apple-touch-icon.png' },
    manifest: '/manifest.webmanifest',
    verification: {
      google: s.googleSiteVerification || undefined,
      other: s.bingSiteVerification ? { 'msvalidate.01': s.bingSiteVerification } : undefined,
    },
  }
}

export const viewport: Viewport = { themeColor: '#0a0a0a', colorScheme: 'dark', width: 'device-width', initialScale: 1, viewportFit: 'cover' }

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [s, labels, home] = await Promise.all([getSettings(), getLabels(), getHome()])
  return (
    <html lang="de-CH" className={kanit.variable} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        {/* Preloader nur beim ersten Laden pro Besuch (läuft vor dem ersten Bild, speichert nichts) */}
        <script dangerouslySetInnerHTML={{ __html: PRELOADER_SCRIPT }} />
        <JsonLd data={organizationSchema(s, { labels, home })} />
        <JsonLd data={websiteSchema(s)} />
      </head>
      <body>
        <a className="skip" href="#main">Zum Inhalt springen</a>
        <Preloader />
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <CookieConsent
          version={s.consentVersion || 1}
          text={s.consentText || ''}
          hasStats={Boolean(s.ga4Id || s.gtmId)}
          hasMarketing={Boolean(s.metaPixelId || s.tiktokPixelId || s.googleAdsId)}
          marketingTools={[s.metaPixelId && 'Meta-Pixel', s.tiktokPixelId && 'TikTok-Pixel', s.googleAdsId && 'Google Ads'].filter(Boolean) as string[]}
        />
        <Tracking version={s.consentVersion || 1} ga4Id={s.ga4Id} gtmId={s.gtmId} metaPixelId={s.metaPixelId} tiktokPixelId={s.tiktokPixelId} googleAdsId={s.googleAdsId} />
        <Effects />
      </body>
    </html>
  )
}

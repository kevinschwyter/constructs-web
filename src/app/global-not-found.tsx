import type { Metadata } from 'next'
import RootLayout from './(frontend)/layout'
export { viewport } from './(frontend)/layout'
import NotFound from './(frontend)/not-found'

/**
 * 404 für Adressen, die zu keiner Route passen (z. B. /gibts/nicht/x). Ohne diese Datei zeigt Next
 * wegen der zwei Root-Layouts (Webseite und OS) seine englische Standardseite ohne Sprache und Design.
 * Nutzt dasselbe Layout und denselben Inhalt wie die normale 404 der Webseite.
 */
export const metadata: Metadata = {
  title: 'Seite nicht gefunden | CONSTRUCTS',
  robots: { index: false },
  icons: { icon: [{ url: '/favicon.svg', type: 'image/svg+xml' }, { url: '/favicon-32.png', sizes: '32x32' }], apple: '/apple-touch-icon.png' },
}

export default function GlobalNotFound() {
  return (
    <RootLayout>
      <NotFound />
    </RootLayout>
  )
}

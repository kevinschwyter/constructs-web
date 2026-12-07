import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

// Render setzt RENDER_EXTERNAL_URL automatisch (Testversion ohne eigene Domain)
if (!process.env.NEXT_PUBLIC_SERVER_URL && process.env.RENDER_EXTERNAL_URL) {
  process.env.NEXT_PUBLIC_SERVER_URL = process.env.RENDER_EXTERNAL_URL
}

const __filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(__filename)

const security = [
  // HTTPS erzwingen (inkl. Subdomains), sobald SSL aktiv ist
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  // Basis-CSP: kein Einbetten auf fremden Seiten, keine Plugins, kein <base>-Hijacking,
  // Formulare nur an die eigene Domain. (Skript-Regeln bewusst offen wegen Tracking/three.js.)
  { key: 'Content-Security-Policy', value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'" },
]

const nextConfig: NextConfig = {
  poweredByHeader: false,
  compress: true,
  images: {
    formats: ['image/avif', 'image/webp'],
    localPatterns: [{ pathname: '/api/media/file/**' }, { pathname: '/**' }],
    minimumCacheTTL: 60 * 60 * 24 * 30,
  },
  async headers() {
    return [
      { source: '/:path*', headers: security },
      { source: '/api/media/file/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=86400' }] },
    ]
  },
  async redirects() {
    return [
      { source: '/admin', destination: '/os', permanent: false },
      { source: '/legal', destination: '/impressum', permanent: true },
      { source: '/labels/sidequest', destination: '/events', permanent: false },
      { source: '/labels/students-zh', destination: '/events', permanent: false },
      { source: '/team', destination: '/ueber-uns#team', permanent: true },
      { source: '/partners', destination: '/ueber-uns#partner', permanent: true },
      { source: '/about', destination: '/ueber-uns', permanent: true },
      { source: '/projects', destination: '/projekte', permanent: true },
      { source: '/contact', destination: '/kontakt', permanent: true },
    ]
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }
    return webpackConfig
  },
  turbopack: { root: path.resolve(dirname) },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })

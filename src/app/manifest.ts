import type { MetadataRoute } from 'next'
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'CONSTRUCTS – Eventagentur & Techno-Raves in Zürich',
    short_name: 'CONSTRUCTS',
    description: 'Eventagentur aus Zürich: Hard-Techno-, Trance- und Bounce-Raves mit eigenen Labels, Eventproduktion und Brand Experiences.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#0a0a0a',
    theme_color: '#0a0a0a',
    lang: 'de-CH',
    dir: 'ltr',
    categories: ['entertainment', 'music', 'events'],
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/logo-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    ],
    shortcuts: [
      { name: 'Events & Tickets', url: '/events' },
      { name: 'Kontakt', url: '/kontakt' },
    ],
  }
}

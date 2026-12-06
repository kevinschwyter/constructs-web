import type { Metadata } from 'next'
import { abs, mediaUrl } from './format'
import { getSettings } from './payload'

type SeoInput = { title?: string | null; description?: string | null; image?: unknown; noindex?: boolean | null } | null | undefined

/** Einheitliche Meta-Tags: Titel, Beschreibung, Canonical, Open Graph, Twitter. */
export async function buildMetadata(opts: { title: string; description?: string | null; path: string; image?: unknown; seo?: SeoInput; type?: 'website' | 'article' }): Promise<Metadata> {
  const s = await getSettings()
  const title = opts.seo?.title || opts.title
  const description = (opts.seo?.description || opts.description || s.description || '').slice(0, 170)
  const img = mediaUrl(opts.seo?.image, 'og') || mediaUrl(opts.image, 'og') || mediaUrl(s.ogImage, 'og') || '/og-default.jpg'
  return {
    title,
    description,
    alternates: { canonical: abs(opts.path) },
    robots: opts.seo?.noindex ? { index: false, follow: true } : undefined,
    openGraph: {
      type: opts.type || 'website',
      locale: 'de_CH',
      siteName: s.siteName || 'CONSTRUCTS',
      title,
      description,
      url: abs(opts.path),
      images: [{ url: abs(img), width: 1200, height: 630 }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [abs(img)] },
  }
}

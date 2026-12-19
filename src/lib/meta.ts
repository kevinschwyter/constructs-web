import type { Metadata } from 'next'
import { abs, clip, isMedia, mediaUrl } from './format'
import { getSettings } from './payload'

type SeoInput = { title?: string | null; description?: string | null; image?: unknown; noindex?: boolean | null } | null | undefined

/**
 * Einheitliche Meta-Tags: Titel, Beschreibung, Canonical, hreflang, Robots, Open Graph, Twitter.
 * Titel ohne Markenzusatz übergeben; das Layout hängt « | CONSTRUCTS» an (Template).
 */
export async function buildMetadata(opts: {
  title: string
  description?: string | null
  path: string
  image?: unknown
  imageAlt?: string | null
  seo?: SeoInput
  type?: 'website' | 'article'
  /** Titel ohne « | CONSTRUCTS» (z. B. Startseite) */
  absoluteTitle?: boolean
}): Promise<Metadata> {
  const s = await getSettings()
  const site = s.siteName || 'CONSTRUCTS'
  const title = opts.seo?.title || opts.title
  const description = clip(opts.seo?.description || opts.description || s.description || '', 160)
  const media = [opts.seo?.image, opts.image, s.ogImage].find((m) => mediaUrl(m, 'og'))
  const img = media ? mediaUrl(media, 'og')! : '/og-default.jpg'
  const alt: string = (isMedia(media) ? media.alt : '') || opts.imageAlt || `${site} – Eventagentur & Techno-Raves in Zürich`
  const url = abs(opts.path)
  return {
    title: opts.absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: url, languages: { 'de-CH': url, 'x-default': url } },
    robots: process.env.NOINDEX === '1'
      ? { index: false, follow: false }
      : opts.seo?.noindex
      ? { index: false, follow: true }
      : { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 } },
    openGraph: {
      type: opts.type || 'website',
      locale: 'de_CH',
      siteName: site,
      title,
      description,
      url,
      images: [{ url: abs(img), width: 1200, height: 630, alt }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [{ url: abs(img), alt }] },
  }
}

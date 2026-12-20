import type { MetadataRoute } from 'next'
import { abs, mediaUrl } from '../lib/format'
import { isPastEvent } from '../lib/eventTime'
import { payloadClient } from '../lib/payload'

export const revalidate = 3600

/**
 * Alle indexierbaren URLs: nur veröffentlichte Inhalte, ohne «noindex», ohne Weiterleitungen (/go/…),
 * mit echtem Änderungsdatum und Bildern (Google Bilder-Sitemap).
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const p = await payloadClient()
  const pub = { _status: { equals: 'published' } } as const
  const idx = { 'seo.noindex': { not_equals: true } } as const
  const [events, labels, projects, pages, home, settings] = await Promise.all([
    p.find({ collection: 'events', where: { and: [pub, idx] }, sort: '-startDate', limit: 1000, depth: 1, select: { slug: true, updatedAt: true, startDate: true, endDate: true, flyer: true } }),
    p.find({ collection: 'labels', where: idx, sort: 'order', limit: 100, depth: 1, select: { slug: true, updatedAt: true, heroImage: true } }),
    p.find({ collection: 'projects', where: { and: [pub, idx] }, limit: 500, depth: 1, select: { slug: true, updatedAt: true, cover: true, gallery: true } }),
    p.find({ collection: 'pages', where: { and: [pub, idx] }, limit: 200, depth: 0, select: { slug: true, updatedAt: true } }),
    p.findGlobal({ slug: 'home', depth: 0 }),
    p.findGlobal({ slug: 'settings', depth: 0 }),
  ])
  const now = new Date()
  const latest = (...d: (string | null | undefined)[]) => {
    const t = d.filter(Boolean).map((x) => new Date(x!).getTime())
    return t.length ? new Date(Math.max(...t)) : undefined
  }
  const imgs = (...m: unknown[]) => [...new Set(m.map((x) => mediaUrl(x, 'hero') || mediaUrl(x)).filter((x): x is string => !!x).map((x) => abs(x)))]
  const evMod = latest(...events.docs.map((d) => d.updatedAt))
  const prMod = latest(...projects.docs.map((d) => d.updatedAt))
  const lbMod = latest(...labels.docs.map((d) => d.updatedAt))

  return [
    { url: abs('/'), lastModified: latest(home.updatedAt, settings.updatedAt, evMod?.toISOString(), lbMod?.toISOString()), changeFrequency: 'daily', priority: 1 },
    { url: abs('/events'), lastModified: evMod, changeFrequency: 'daily', priority: 0.9 },
    ...labels.docs.map((d) => ({
      url: abs(`/labels/${d.slug}`),
      lastModified: latest(d.updatedAt, evMod?.toISOString()),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
      images: imgs(d.heroImage),
    })),
    ...events.docs
      .filter((d) => d.slug)
      .map((d) => {
        const upcoming = !isPastEvent(d, now.getTime())
        return {
          url: abs(`/events/${d.slug}`),
          lastModified: new Date(d.updatedAt),
          changeFrequency: upcoming ? ('daily' as const) : ('yearly' as const),
          priority: upcoming ? 0.9 : 0.4,
          images: imgs(d.flyer),
        }
      }),
    { url: abs('/ueber-uns'), lastModified: latest(home.updatedAt), changeFrequency: 'monthly', priority: 0.6 },
    { url: abs('/projekte'), lastModified: prMod, changeFrequency: 'monthly', priority: 0.6 },
    ...projects.docs
      .filter((d) => d.slug)
      .map((d) => ({ url: abs(`/projekte/${d.slug}`), lastModified: new Date(d.updatedAt), changeFrequency: 'yearly' as const, priority: 0.5, images: imgs(d.cover, ...(d.gallery || [])) })),
    { url: abs('/kontakt'), lastModified: latest(settings.updatedAt), changeFrequency: 'yearly', priority: 0.5 },
    { url: abs('/newsletter'), lastModified: latest(settings.updatedAt), changeFrequency: 'yearly', priority: 0.4 },
    ...pages.docs.filter((d) => d.slug).map((d) => ({ url: abs(`/${d.slug}`), lastModified: new Date(d.updatedAt), changeFrequency: 'yearly' as const, priority: 0.3 })),
  ]
}

import type { MetadataRoute } from 'next'
import { abs } from '../lib/format'
import { payloadClient } from '../lib/payload'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const p = await payloadClient()
  const pub = { _status: { equals: 'published' } } as const
  const [events, labels, projects, pages] = await Promise.all([
    p.find({ collection: 'events', where: pub, limit: 1000, depth: 0, select: { slug: true, updatedAt: true, startDate: true } }),
    p.find({ collection: 'labels', limit: 100, depth: 0, select: { slug: true, updatedAt: true } }),
    p.find({ collection: 'projects', where: pub, limit: 500, depth: 0, select: { slug: true, updatedAt: true } }),
    p.find({ collection: 'pages', where: { and: [pub, { 'seo.noindex': { not_equals: true } }] }, limit: 200, depth: 0, select: { slug: true, updatedAt: true } }),
  ])
  const now = new Date()
  return [
    { url: abs('/'), lastModified: now, changeFrequency: 'daily', priority: 1 },
    { url: abs('/events'), lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: abs('/projekte'), changeFrequency: 'monthly', priority: 0.6 },
    { url: abs('/ueber-uns'), changeFrequency: 'monthly', priority: 0.6 },
    { url: abs('/kontakt'), changeFrequency: 'yearly', priority: 0.5 },
    ...labels.docs.map((d) => ({ url: abs(`/labels/${d.slug}`), lastModified: new Date(d.updatedAt), changeFrequency: 'weekly' as const, priority: 0.8 })),
    ...events.docs.map((d) => ({ url: abs(`/events/${d.slug}`), lastModified: new Date(d.updatedAt), changeFrequency: 'weekly' as const, priority: new Date(d.startDate!) > now ? 0.9 : 0.4 })),
    ...projects.docs.map((d) => ({ url: abs(`/projekte/${d.slug}`), lastModified: new Date(d.updatedAt), priority: 0.5 })),
    ...pages.docs.map((d) => ({ url: abs(`/${d.slug}`), lastModified: new Date(d.updatedAt), priority: 0.3 })),
  ]
}

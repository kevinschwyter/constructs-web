import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { cache } from 'react'
import type { Event, Label, Page } from '../payload-types'

export const payloadClient = cache(async () => getPayload({ config: configPromise }))

export const getSettings = cache(async () => (await payloadClient()).findGlobal({ slug: 'settings', depth: 1 }))
export const getNavigation = cache(async () => (await payloadClient()).findGlobal({ slug: 'navigation', depth: 0 }))
export const getHome = cache(async () => (await payloadClient()).findGlobal({ slug: 'home', depth: 2 }))

const nowIso = () => new Date(Date.now() - 6 * 3600 * 1000).toISOString() // Events bleiben bis 6h nach Beginn «upcoming»

export const getUpcomingEvents = cache(async (limit = 20, labelId?: number | string) => {
  const p = await payloadClient()
  const res = await p.find({
    collection: 'events',
    where: {
      and: [
        { _status: { equals: 'published' } },
        { startDate: { greater_than: nowIso() } },
        ...(labelId ? [{ label: { equals: labelId } }] : []),
      ],
    },
    sort: 'startDate',
    limit,
    depth: 2,
  })
  return res.docs as Event[]
})

export const getPastEvents = cache(async (limit = 24, labelId?: number | string) => {
  const p = await payloadClient()
  const res = await p.find({
    collection: 'events',
    where: {
      and: [
        { _status: { equals: 'published' } },
        { startDate: { less_than_equal: nowIso() } },
        ...(labelId ? [{ label: { equals: labelId } }] : []),
      ],
    },
    sort: '-startDate',
    limit,
    depth: 2,
  })
  return res.docs as Event[]
})

export const getEvent = cache(async (slug: string, draft = false) => {
  const p = await payloadClient()
  const res = await p.find({
    collection: 'events',
    // Öffentlich nur veröffentlichte Events (sonst wären Entwürfe per URL sichtbar)
    where: draft ? { slug: { equals: slug } } : { and: [{ slug: { equals: slug } }, { _status: { equals: 'published' } }] },
    limit: 1,
    depth: 2,
    draft,
    overrideAccess: draft,
  })
  return (res.docs[0] as Event) || null
})

export const getLabels = cache(async () => (await (await payloadClient()).find({ collection: 'labels', sort: 'order', limit: 50, depth: 1 })).docs as Label[])
export const getLabel = cache(async (slug: string) => {
  const res = await (await payloadClient()).find({ collection: 'labels', where: { slug: { equals: slug } }, limit: 1, depth: 2 })
  return (res.docs[0] as Label) || null
})

export const getProjects = cache(async () => (await (await payloadClient()).find({ collection: 'projects', where: { _status: { equals: 'published' } }, sort: '-date', limit: 100, depth: 1 })).docs)
export const getProject = cache(async (slug: string) => {
  const res = await (await payloadClient()).find({ collection: 'projects', where: { and: [{ slug: { equals: slug } }, { _status: { equals: 'published' } }] }, limit: 1, depth: 2 })
  return res.docs[0] || null
})
export const getTeam = cache(async () => (await (await payloadClient()).find({ collection: 'team', sort: 'order', limit: 100, depth: 1 })).docs)
export const getPartners = cache(async () => (await (await payloadClient()).find({ collection: 'partners', sort: 'order', limit: 100, depth: 1 })).docs)

export const getPage = cache(async (slug: string, draft = false) => {
  const p = await payloadClient()
  const res = await p.find({
    collection: 'pages',
    where: draft ? { slug: { equals: slug } } : { and: [{ slug: { equals: slug } }, { _status: { equals: 'published' } }] },
    limit: 1,
    depth: 2,
    draft,
    overrideAccess: draft,
  })
  return (res.docs[0] as Page) || null
})
export const getFooterPages = cache(async () => (await (await payloadClient()).find({ collection: 'pages', where: { and: [{ showInFooter: { equals: true } }, { _status: { equals: 'published' } }] }, limit: 20, depth: 0, select: { title: true, slug: true } })).docs)

import type { Event, Setting } from '../payload-types'
import { abs, isVenue, mediaUrl } from './format'
import { SCHEMA_AVAILABILITY } from './tickets'

export function organizationSchema(s: Setting) {
  const c = s.company || {}
  return {
    '@context': 'https://schema.org',
    '@type': ['Organization', 'EntertainmentBusiness'],
    '@id': abs('/#organization'),
    name: c.legalName || 'CONSTRUCTS GmbH',
    alternateName: s.siteName || 'CONSTRUCTS',
    url: abs('/'),
    logo: abs('/logo-512.png'),
    image: mediaUrl(s.ogImage, 'og') ? abs(mediaUrl(s.ogImage, 'og')!) : abs('/og-default.jpg'),
    description: s.description || undefined,
    email: c.email || undefined,
    telephone: c.phone || undefined,
    foundingDate: c.foundingYear || undefined,
    taxID: c.uid || undefined,
    vatID: c.uid ? `${c.uid} MWST` : undefined,
    address: {
      '@type': 'PostalAddress',
      streetAddress: c.street || undefined,
      postalCode: c.zip || undefined,
      addressLocality: c.city || undefined,
      addressRegion: c.region || undefined,
      addressCountry: c.country || 'CH',
    },
    areaServed: c.areaServed || 'Zürich, Schweiz',
    sameAs: [...(s.socials || []).map((x) => x.url), s.googleBusinessUrl].filter(Boolean),
  }
}

export function websiteSchema(s: Setting) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': abs('/#website'),
    url: abs('/'),
    name: s.siteName || 'CONSTRUCTS',
    inLanguage: 'de-CH',
    publisher: { '@id': abs('/#organization') },
  }
}

export function eventSchema(e: Event) {
  const v = isVenue(e.venue) ? e.venue : null
  const img = mediaUrl(e.flyer, 'og') || mediaUrl(e.flyer)
  const status =
    e.ticketStatus === 'cancelled' ? 'https://schema.org/EventCancelled' : e.ticketStatus === 'postponed' ? 'https://schema.org/EventPostponed' : 'https://schema.org/EventScheduled'
  const offerUrl = e.ticketLinks?.[0]?.url
  return {
    '@context': 'https://schema.org',
    '@type': 'MusicEvent',
    name: e.title,
    description: e.excerpt || e.subtitle || undefined,
    startDate: e.startDate,
    endDate: e.endDate || undefined,
    eventStatus: status,
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    url: abs(`/events/${e.slug}`),
    image: img ? [abs(img)] : undefined,
    typicalAgeRange: e.ageLimit || undefined,
    location: v
      ? {
          '@type': 'Place',
          name: v.name,
          address: {
            '@type': 'PostalAddress',
            streetAddress: v.secretLocation ? undefined : v.street || undefined,
            postalCode: v.zip || undefined,
            addressLocality: v.city || 'Zürich',
            addressCountry: v.country || 'CH',
          },
        }
      : undefined,
    performer: (e.lineup || []).map((a) => ({ '@type': 'PerformingGroup', name: a.name })),
    organizer: { '@id': abs('/#organization') },
    offers: offerUrl
      ? {
          '@type': 'Offer',
          url: offerUrl,
          price: e.priceFrom ?? undefined,
          priceCurrency: 'CHF',
          availability: SCHEMA_AVAILABILITY[e.ticketStatus || 'onsale'] || 'https://schema.org/InStock',
          validFrom: e.presaleStart || undefined,
        }
      : undefined,
  }
}

export function breadcrumbSchema(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: abs(it.path) })),
  }
}

export function faqSchema(items: { question: string; answer: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((q) => ({ '@type': 'Question', name: q.question, acceptedAnswer: { '@type': 'Answer', text: q.answer } })),
  }
}

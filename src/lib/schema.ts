import type { Event, Label, Media, Setting, Team } from '../payload-types'
import { abs, isMedia, isVenue, isoZurich, mediaUrl } from './format'
import { SCHEMA_AVAILABILITY } from './tickets'
import { isGroupPhoto } from './team'

/**
 * Strukturierte Daten (schema.org, JSON-LD) für Google, Bing und KI-Antwortmaschinen.
 * Grundsätze: nur echte Angaben aus dem OS, nichts erfinden; leere Felder fallen weg.
 * Jeder Block ist in sich vollständig (Google löst @id-Verweise zwischen getrennten
 * <script>-Blöcken nicht zuverlässig auf), verweist aber per @id auf die Organisation.
 */

const ORG_ID = () => abs('/#organization')
const SITE_ID = () => abs('/#website')

type Home = { services?: { title: string; text?: string | null }[] | null } | null | undefined

/** Plain Text aus Lexical-Richtext (für Beschreibungen in JSON-LD und llms.txt). */
export function richTextToPlain(rt: unknown): string {
  const out: string[] = []
  const walk = (n: unknown) => {
    if (!n || typeof n !== 'object') return
    const node = n as { type?: string; text?: string; children?: unknown[] }
    if (typeof node.text === 'string') out.push(node.text)
    if (Array.isArray(node.children)) node.children.forEach(walk)
    if (node.type && ['paragraph', 'heading', 'listitem', 'quote'].includes(node.type)) out.push('\n')
  }
  walk((rt as { root?: unknown } | null)?.root)
  return out.join('').replace(/[ \t]+\n/g, '\n').replace(/\n{2,}/g, '\n').trim()
}

/** Kompakter Verweis auf die Organisation (mit Name/URL, damit er auch allein gültig ist). */
export function orgRef(s?: Setting | null) {
  return { '@type': 'Organization', '@id': ORG_ID(), name: s?.siteName || 'CONSTRUCTS', url: abs('/') }
}

const imgObj = (m: unknown, size?: 'og' | 'hero' | 'card') => {
  if (!isMedia(m)) return undefined
  const u = mediaUrl(m, size) || mediaUrl(m)
  if (!u) return undefined
  const s = size ? (m as Media).sizes?.[size] : null
  return {
    '@type': 'ImageObject',
    url: abs(u),
    width: s?.width || (m as Media).width || undefined,
    height: s?.height || (m as Media).height || undefined,
    caption: (m as Media).alt || undefined,
  }
}

export function organizationSchema(s: Setting, opts: { labels?: Label[]; home?: Home } = {}) {
  const c = s.company || {}
  const founders = (c.managers || '')
    .split(/,|\bund\b/)
    .map((x) => x.trim())
    .filter(Boolean)
  const labelSocials = (opts.labels || []).flatMap((l) => (l.socials || []).map((x) => x.url))
  const sameAs = [...new Set([...(s.socials || []).map((x) => x.url), s.googleBusinessUrl, ...labelSocials].filter((x): x is string => !!x && /^https?:\/\//.test(x)))]
  const services = (opts.home?.services || []).filter((x) => x.title)
  return {
    '@context': 'https://schema.org',
    // EntertainmentBusiness = LocalBusiness-Untertyp (Google: Unternehmensdaten, Einzugsgebiet)
    '@type': ['Organization', 'EntertainmentBusiness'],
    '@id': ORG_ID(),
    name: s.siteName || 'CONSTRUCTS',
    legalName: c.legalName || 'CONSTRUCTS GmbH',
    alternateName: c.legalName && c.legalName !== s.siteName ? c.legalName : undefined,
    slogan: s.claim || undefined,
    url: abs('/'),
    logo: { '@type': 'ImageObject', url: abs('/logo-512.png'), width: 512, height: 512 },
    image: mediaUrl(s.ogImage, 'og') ? abs(mediaUrl(s.ogImage, 'og')!) : abs('/og-default.jpg'),
    description: s.description || undefined,
    email: c.email || undefined,
    telephone: c.phone || undefined,
    foundingDate: c.foundingYear || undefined,
    founder: founders.length ? founders.map((name) => ({ '@type': 'Person', name })) : undefined,
    identifier: c.uid ? { '@type': 'PropertyValue', propertyID: 'UID (CH)', value: c.uid } : undefined,
    address: {
      '@type': 'PostalAddress',
      streetAddress: c.street || undefined,
      postalCode: c.zip || undefined,
      addressLocality: c.city || undefined,
      addressRegion: c.region || undefined,
      addressCountry: c.country || 'CH',
    },
    areaServed: [
      { '@type': 'City', name: 'Zürich', sameAs: 'https://www.wikidata.org/wiki/Q72' },
      ...(c.areaServed && !/^zürich(,? schweiz)?$/i.test(c.areaServed.trim()) ? [c.areaServed] : []),
    ],
    contactPoint: c.email
      ? { '@type': 'ContactPoint', contactType: 'customer service', email: c.email, telephone: c.phone || undefined, availableLanguage: ['de'], areaServed: 'CH' }
      : undefined,
    knowsAbout: [
      ...new Set([
        ...(opts.labels || []).flatMap((l) => (l.genre ? l.genre.split(/\s*(?:&|,|\bund\b)\s*/) : [])),
        'Techno-Raves',
        'Clubnächte',
        ...services.map((x) => x.title),
      ]),
    ].filter(Boolean),
    brand: (opts.labels || []).map((l) => ({ '@type': 'Brand', name: l.name, url: abs(`/labels/${l.slug}`) })),
    hasOfferCatalog: services.length
      ? {
          '@type': 'OfferCatalog',
          name: 'Leistungen für Brands und Venues',
          itemListElement: services.map((x) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: x.title, description: x.text || undefined, areaServed: 'Zürich, Schweiz' } })),
        }
      : undefined,
    sameAs: sameAs.length ? sameAs : undefined,
  }
}

export function websiteSchema(s: Setting) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': SITE_ID(),
    url: abs('/'),
    name: s.siteName || 'CONSTRUCTS',
    alternateName: s.company?.legalName || undefined,
    description: s.description || undefined,
    inLanguage: 'de-CH',
    publisher: { '@id': ORG_ID() },
  }
}

/** Platzhalter im Line-up, die keine echten Acts sind. */
const NOT_A_PERFORMER = /^(locals?|tba|tbc|tba\.?|special guests?|surprise( guest)?|resident(s)?)$/i

export function eventSchema(e: Event, s?: Setting | null) {
  const v = isVenue(e.venue) ? e.venue : null
  const label = e.label && typeof e.label === 'object' ? (e.label as Label) : null
  const url = abs(`/events/${e.slug}`)
  const images = [mediaUrl(e.flyer, 'og'), mediaUrl(e.flyer), mediaUrl(e.seo?.image, 'og'), label ? mediaUrl(label.heroImage, 'og') : null, s ? mediaUrl(s.ogImage, 'og') : null, '/og-default.jpg']
    .filter((x): x is string => !!x)
    .map((x) => abs(x))
  const status =
    e.ticketStatus === 'cancelled' ? 'https://schema.org/EventCancelled' : e.ticketStatus === 'postponed' ? 'https://schema.org/EventPostponed' : 'https://schema.org/EventScheduled'
  const ticketUrl = e.ticketLinks?.[0]?.url
  const offer =
    e.ticketStatus === 'cancelled'
      ? undefined
      : {
          '@type': 'Offer',
          url: ticketUrl || url,
          price: e.ticketStatus === 'free' && e.priceFrom == null ? 0 : (e.priceFrom ?? undefined),
          priceCurrency: 'CHF',
          availability: SCHEMA_AVAILABILITY[e.ticketStatus || 'onsale'] || 'https://schema.org/InStock',
          validFrom: e.presaleStart ? isoZurich(e.presaleStart) : undefined,
        }
  const where = v ? `${v.name}${v.city ? `, ${v.city}` : ''}` : 'Zürich'
  const performers = (e.lineup || []).filter((a) => a.name && !NOT_A_PERFORMER.test(a.name.trim()))
  return {
    '@context': 'https://schema.org',
    '@type': 'MusicEvent',
    '@id': `${url}#event`,
    name: e.title,
    description: e.excerpt || `${[e.title, e.subtitle].filter(Boolean).join(': ')}. ${label?.genre ? `${label.genre} von ${label.name}` : 'Ein Event von CONSTRUCTS'} in ${where}.`,
    startDate: isoZurich(e.startDate),
    endDate: e.endDate ? isoZurich(e.endDate) : undefined,
    eventStatus: status,
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    url,
    image: [...new Set(images)],
    inLanguage: 'de-CH',
    typicalAgeRange: e.ageLimit || undefined,
    isAccessibleForFree: e.ticketStatus === 'free' ? true : undefined,
    location: v
      ? {
          '@type': 'Place',
          name: v.secretLocation ? `${v.name} (genaue Adresse folgt)` : v.name,
          url: v.secretLocation ? undefined : v.website || undefined,
          address: {
            '@type': 'PostalAddress',
            streetAddress: v.secretLocation ? undefined : v.street || undefined,
            postalCode: v.secretLocation ? undefined : v.zip || undefined,
            addressLocality: v.city || 'Zürich',
            addressCountry: v.country || 'CH',
          },
        }
      : { '@type': 'Place', name: 'Zürich', address: { '@type': 'PostalAddress', addressLocality: 'Zürich', addressCountry: 'CH' } },
    performer: performers.length
      ? performers.flatMap((a) => {
          // «A b2b B» sind zwei Acts; ein Link gehört nur dann sicher zum Namen, wenn es einer ist
          const names = a.name.split(/\s+b2b\s+/i).map((x) => x.trim()).filter(Boolean)
          return names.map((name) => ({ '@type': 'PerformingGroup', name, sameAs: names.length === 1 && a.link && /^https?:\/\//.test(a.link) ? a.link : undefined }))
        })
      : undefined,
    organizer: orgRef(s),
    offers: offer,
  }
}

/** Liste von Event-URLs (Startseite, Label-Seiten): zeigt Google die Reihenfolge, ohne Inhalte zu doppeln. */
export function eventListSchema(events: Event[], name: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name,
    itemListOrder: 'https://schema.org/ItemListOrderAscending',
    numberOfItems: events.length,
    itemListElement: events.map((e, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(`/events/${e.slug}`), name: e.title })),
  }
}

/**
 * Seit wann wir veranstalten: ältestes Jahr aus dem Fakt «Seit» der Labels.
 * Nicht das Gründungsjahr der GmbH (`company.foundingYear`), die Labels sind älter als die Firma.
 */
export function activeSince(labels: Label[]): string | null {
  const years = labels.flatMap((l) => l.facts || []).filter((f) => /^seit$/i.test(f.label) && /^\d{4}$/.test(f.value)).map((f) => f.value)
  return years.sort()[0] || null
}

export function labelSchema(l: Label, s?: Setting | null) {
  const since = l.facts?.find((f) => /^seit$/i.test(f.label))?.value
  const img = imgObj(l.heroImage, 'og')
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': abs(`/labels/${l.slug}#label`),
    name: l.name,
    url: abs(`/labels/${l.slug}`),
    slogan: l.tagline || undefined,
    description: richTextToPlain(l.description) || l.tagline || undefined,
    image: img,
    foundingDate: since && /^\d{4}$/.test(since) ? since : undefined,
    knowsAbout: l.genre || undefined,
    areaServed: { '@type': 'City', name: 'Zürich' },
    parentOrganization: orgRef(s),
    sameAs: (l.socials || []).map((x) => x.url).filter((x) => /^https?:\/\//.test(x)),
  }
}

export function aboutPageSchema(s: Setting, team: Team[]) {
  const people = team.filter((t) => t.name && !isGroupPhoto(t))
  return {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    '@id': abs('/ueber-uns#page'),
    url: abs('/ueber-uns'),
    name: `Über ${s.siteName || 'CONSTRUCTS'}`,
    inLanguage: 'de-CH',
    isPartOf: { '@id': SITE_ID() },
    about: orgRef(s),
    mainEntity: {
      ...orgRef(s),
      employee: people.map((p) => ({
        '@type': 'Person',
        name: p.name,
        jobTitle: p.role || undefined,
        image: mediaUrl(p.photo, 'card') ? abs(mediaUrl(p.photo, 'card')!) : undefined,
        sameAs: p.instagram && /^https?:\/\//.test(p.instagram) ? p.instagram : undefined,
        worksFor: { '@id': ORG_ID() },
      })),
    },
  }
}

export function contactPageSchema(s: Setting) {
  const c = s.company || {}
  return {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    '@id': abs('/kontakt#page'),
    url: abs('/kontakt'),
    name: `Kontakt ${s.siteName || 'CONSTRUCTS'}`,
    inLanguage: 'de-CH',
    isPartOf: { '@id': SITE_ID() },
    mainEntity: {
      ...orgRef(s),
      legalName: c.legalName || undefined,
      email: c.email || undefined,
      telephone: c.phone || undefined,
      address: { '@type': 'PostalAddress', streetAddress: c.street || undefined, postalCode: c.zip || undefined, addressLocality: c.city || undefined, addressRegion: c.region || undefined, addressCountry: c.country || 'CH' },
    },
  }
}

export function collectionSchema(opts: { path: string; name: string; description?: string; items: { name: string; path: string }[] }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    url: abs(opts.path),
    name: opts.name,
    description: opts.description,
    inLanguage: 'de-CH',
    isPartOf: { '@id': SITE_ID() },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: opts.items.length,
      itemListElement: opts.items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, url: abs(it.path), name: it.name })),
    },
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

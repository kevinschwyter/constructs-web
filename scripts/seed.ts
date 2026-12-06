/**
 * Erstbefüllung des CONSTRUCTS OS mit allen bestehenden Inhalten.
 * Aufruf: npm run seed   (läuft nur, wenn noch kein Benutzer existiert; --force überschreibt nicht, sondern ergänzt)
 */
import 'dotenv/config'
import crypto from 'crypto'
import fs from 'fs'
import path from 'path'
import { getPayload } from 'payload'
import { convertMarkdownToLexical, editorConfigFactory } from '@payloadcms/richtext-lexical'
import config from '../src/payload.config'

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const md = (f: string) => fs.readFileSync(path.join(root, 'seed/legal', f), 'utf8')

async function run() {
  const payload = await getPayload({ config })
  const users = await payload.count({ collection: 'users' })
  if (users.totalDocs > 0 && !process.argv.includes('--force')) {
    payload.logger.info('Es gibt schon Benutzer – Seed übersprungen (mit --force erzwingen).')
    process.exit(0)
  }
  const editorConfig = await editorConfigFactory.default({ config: payload.config })
  const rt = (markdown: string) => convertMarkdownToLexical({ editorConfig, markdown })

  // Admin
  const email = process.env.SEED_ADMIN_EMAIL || 'info@constructs.ch'
  const password = process.env.SEED_ADMIN_PASSWORD || crypto.randomBytes(9).toString('base64url')
  if (users.totalDocs === 0) {
    await payload.create({ collection: 'users', data: { email, password, name: 'CONSTRUCTS Admin', role: 'admin' } })
    console.log(`\n  OS-Login: ${email} / ${password}\n  (Passwort nach dem ersten Login ändern)\n`)
  }

  // Bilder (SEO-Dateinamen)
  const img = async (file: string, alt: string) =>
    payload.create({ collection: 'media', data: { alt }, filePath: path.join(root, 'seed/images', file) })
  const groupPhoto = await img('constructs-gmbh-eventagentur-team-zuerich.jpg', 'CONSTRUCTS GmbH Team, Eventagentur Zürich, Gruppenbild im Studio')
  const portraits = []
  for (let i = 1; i <= 9; i++) portraits.push(await img(`constructs-team-portrait-0${i}.jpg`, `CONSTRUCTS Team Portrait ${i}, Eventagentur Zürich`))

  // Einstellungen
  await payload.updateGlobal({
    slug: 'settings',
    data: {
      siteName: 'CONSTRUCTS',
      claim: 'We construct your nightlife experience.',
      description: 'CONSTRUCTS ist eine Eventagentur aus Zürich: Hardtechno-, Trance- und Studi-Raves mit eigenen Labels sowie Eventproduktion und Brand Experiences für Venues und Brands.',
      company: {
        legalName: 'CONSTRUCTS GmbH', street: 'Altbadstrasse 3', zip: '8725', city: 'Ernetschwil', region: 'SG', country: 'CH',
        email: 'info@constructs.ch', uid: 'CHE-434.190.171', register: 'Handelsregister des Kantons St. Gallen', seat: 'Gommiswald SG',
        managers: 'Kevin Schwyter, Loris Soldato, David Hahn', foundingYear: '2023', areaServed: 'Zürich und Deutschschweiz',
      },
      socials: [
        { label: 'Impact Rave', url: 'https://www.instagram.com/impact_rave/' },
        { label: 'Mode17', url: 'https://www.instagram.com/mode17.zurich/' },
        { label: 'Sidequest', url: 'https://www.instagram.com/sidequest.zurich/' },
        { label: 'Students.zh', url: 'https://www.instagram.com/student.zh/' },
      ],
      consentVersion: 1,
    },
  })
  await payload.updateGlobal({
    slug: 'navigation',
    data: {
      main: [
        { label: 'Events', href: '/events', children: [] },
        { label: 'Labels', href: '/labels/impact-rave', children: [
          { label: 'Impact Rave', href: '/labels/impact-rave' }, { label: 'Mode17', href: '/labels/mode17' },
          { label: 'Sidequest', href: '/labels/sidequest' }, { label: 'Students.zh', href: '/labels/students-zh' },
        ] },
        { label: 'Über uns', href: '/ueber-uns', children: [
          { label: 'Info', href: '/ueber-uns' }, { label: 'Team', href: '/ueber-uns#team' }, { label: 'Partner', href: '/ueber-uns#partner' },
        ] },
        { label: 'Projekte', href: '/projekte', children: [] },
        { label: 'Kontakt', href: '/kontakt', children: [] },
      ],
      ctaLabel: 'Tickets',
      ctaHref: '/events',
    },
  })
  await payload.updateGlobal({
    slug: 'home',
    data: {
      kicker: 'Brand experience & event agency, Zürich',
      headline: 'We construct your nightlife experience.',
      labelsTitle: 'Unsere Labels',
      labelsText: 'Vier Crowds, vier Sounds, eine Crew hinter der Produktion.',
      services: [
        { title: 'Eventproduktion', text: 'Konzept, Bewilligungen, Planung, technische Koordination und Ablauf am Abend.' },
        { title: 'Artist Booking', text: 'Internationale und lokale Line-ups: Angebote, Rider, Reisen, Hotel und Hospitality.' },
        { title: 'Stage & Lichtdesign', text: 'Bühnen- und Setbau, eigene Lichtkonstruktionen und Shows, programmiert auf die Musik.' },
        { title: 'Bar & Hospitality', text: 'Barkonzepte, Equipment, Personal und Service für Clubs, Off-Locations und Brand Events.' },
        { title: 'Brand Experience', text: 'Activations und Events für Brands, die ein Nightlife-Publikum erreichen wollen.' },
        { title: 'Marketing & Design', text: 'Flyer, Kampagnen, Content und Ticketing vom ersten Teaser bis zum Sold-out-Post.' },
      ],
    },
  })

  // Labels
  const L = async (data: Record<string, unknown>) => payload.create({ collection: 'labels', data: data as never })
  const impact = await L({
    name: 'Impact Rave', order: 1, genre: 'Hard Techno', audience: '18+',
    tagline: 'Hard Techno. Unsere Flagship-Nächte in Clubs und an Off-Locations.',
    description: rt('Impact Rave ist das Hauptlabel von CONSTRUCTS und steht seit 2023 für Hard Techno in Zürich. Clubnächte, Street-Parade-Afterpartys und Off-Location-Shows, bei denen die Location selbst Teil der Nacht ist.\n\nDer Fokus liegt auf einem klaren Sound, einer starken lokalen Szene und ausgewählten internationalen Namen.'),
    facts: [{ label: 'Sound', value: 'Hard Techno' }, { label: 'Seit', value: '2023' }, { label: 'Gäste pro Event', value: '600–1000' }, { label: 'Alter', value: '18+' }],
    socials: [{ platform: 'instagram', url: 'https://www.instagram.com/impact_rave/' }],
  })
  const mode17 = await L({
    name: 'Mode17', order: 2, genre: 'Trance & Bounce', audience: '18+',
    tagline: "Trance und Bounce. It's all about the music.",
    description: rt('Mode17 baut in Zürich die Szene für Trance und Bounce auf. Weniger Show, mehr Sound: lokale b2b-Line-ups und ausgewählte Headliner.'),
    facts: [{ label: 'Sound', value: 'Trance, Bounce' }, { label: 'Motto', value: "It's all about the music" }],
    socials: [{ platform: 'instagram', url: 'https://www.instagram.com/mode17.zurich/' }],
  })
  const sidequest = await L({
    name: 'Sidequest', order: 3, genre: 'Club', audience: '16+',
    tagline: 'Partys für die 16+ Crowd.',
    description: rt('Sidequest sind Partys für alle ab 16 Jahren: mit klaren Regeln, Awareness-Team und einem Line-up aus der lokalen Szene.'),
    facts: [{ label: 'Alter', value: '16+' }],
    socials: [{ platform: 'instagram', url: 'https://www.instagram.com/sidequest.zurich/' }],
  })
  const students = await L({
    name: 'Students.zh', order: 4, genre: 'Student Nights', audience: 'Studierende UZH & ETH',
    tagline: 'Studi-Nights für UZH und ETH, rund 1000 Gäste pro Nacht.',
    description: rt('Students.zh organisiert Partys für Studierende der Universität Zürich und der ETH. Freitags, gross und mit rund 1000 Gästen pro Abend.'),
    facts: [{ label: 'Publikum', value: 'Studierende UZH & ETH' }, { label: 'Gäste pro Event', value: 'ca. 1000' }],
    socials: [{ platform: 'instagram', url: 'https://www.instagram.com/student.zh/' }],
  })

  // Locations
  const V = async (data: Record<string, unknown>) => payload.create({ collection: 'venues', data: data as never })
  const dynamo = await V({ name: 'Dynamo', street: 'Wasserwerkstrasse 21', zip: '8006', city: 'Zürich' })
  const tram = await V({ name: 'Tram Depot', city: 'Zürich', zip: '' })
  const maex = await V({ name: 'MÄX', city: 'Zürich' })
  const komplex = await V({ name: 'Komplex 457', street: 'Hohlstrasse 457', zip: '8048', city: 'Zürich' })

  // Events
  const E = async (data: Record<string, unknown>) => payload.create({ collection: 'events', data: { _status: 'published', ...data } as never })
  await E({
    title: 'Mode17', subtitle: 'Trance & Bounce, full local', label: mode17.id, venue: dynamo.id,
    startDate: '2026-12-26T21:00:00.000Z', endDate: '2026-12-27T03:00:00.000Z', ageLimit: '18+', ticketStatus: 'onsale', featured: true,
    excerpt: 'Mode17 am 26. Dezember im Dynamo Zürich: Trance und Bounce mit lokalen b2b-Sets.',
    ticketLinks: [{ label: 'Tickets sichern', provider: 'eventfrog', url: 'https://eventfrog.ch/mode17' }],
  })
  await E({
    title: 'Impact Rave', subtitle: 'Off-Location im Tram Depot', label: impact.id, venue: tram.id,
    startDate: '2027-02-13T21:00:00.000Z', endDate: '2027-02-14T05:00:00.000Z', ageLimit: '18+', ticketStatus: 'soon',
    lineup: [{ name: 'ECZODIA' }, { name: 'KAAI' }, { name: 'Locals' }],
    excerpt: 'Impact Rave im Tram Depot Zürich: Hard Techno an einer Off-Location mit ECZODIA, KAAI und Locals.',
  })
  await E({ title: 'Pencil All Night Long', subtitle: 'Impact Rave', label: impact.id, venue: maex.id, startDate: '2026-11-27T22:00:00.000Z', ticketStatus: 'soldout', lineup: [{ name: 'Pencil', note: 'all night long' }], recap: 'Hängende 3D-Lichtkonstruktion und eine Lightshow, programmiert auf Pencils Tracks.' })
  await E({ title: 'Sidequest', label: sidequest.id, venue: dynamo.id, startDate: '2026-08-22T20:00:00.000Z', ageLimit: '16+', ticketStatus: 'soldout', lineup: [{ name: 'CRC' }, { name: 'Echoo' }, { name: 'Schrecki' }] })
  await E({ title: 'Impact Rave · Street Parade Afterparty', label: impact.id, venue: komplex.id, startDate: '2026-08-08T20:00:00.000Z', ticketStatus: 'soldout' })

  // Projekte
  const P = async (data: Record<string, unknown>) => payload.create({ collection: 'projects', data: { _status: 'published', ...data } as never })
  await P({ title: 'Pencil All Night Long', date: '2026-11-27', location: 'MÄX, Zürich', services: ['production', 'stage', 'booking'], summary: 'Hängende 3D-Lichtkonstruktion und eine Lightshow, programmiert auf Pencils Tracks.' })
  await P({ title: 'Lucky Punch × Red Bull', dateLabel: '2026', location: 'Europaallee, Zürich', client: 'Lucky Punch, Red Bull', services: ['bar', 'stage', 'brand'], summary: "Barmanagement und Bühnenbau, Konzept «Training Ground meets Nightlife»." })
  await P({ title: 'Impact Rave · Street Parade Afterparty', date: '2026-08-08', location: 'Komplex 457, Zürich', services: ['production', 'booking'], summary: 'Die offizielle Afterparty zur Street Parade.' })
  await P({ title: 'Sidequest', date: '2026-08-22', location: 'Dynamo, Zürich', services: ['production'], summary: 'Party für die 16+ Crowd.' })
  await P({ title: 'Impact Rave', date: '2026-04-03', location: 'MÄX, Zürich', services: ['production', 'booking'], summary: 'Hard-Techno-Nacht im MÄX.' })

  // Team
  await payload.create({ collection: 'team', data: { name: 'CONSTRUCTS Crew', role: 'Gruppenbild', photo: groupPhoto.id, order: 0 } })
  for (let i = 0; i < portraits.length; i++) await payload.create({ collection: 'team', data: { name: '', role: '', photo: portraits[i].id, order: i + 1 } as never })

  // Partner
  for (const [i, n] of ['MÄX', 'Dynamo', 'Komplex 457', 'Kaufleuten', 'Tram Depot', 'Red Bull', 'Lucky Punch', 'Eventfrog'].entries())
    await payload.create({ collection: 'partners', data: { name: n, order: i } })

  // Rechtstexte & Seiten
  const page = async (title: string, slug: string, file: string | null, extra: Record<string, unknown> = {}) =>
    payload.create({
      collection: 'pages',
      data: { title, slug, _status: 'published', ...(file ? { layout: [{ blockType: 'text', body: rt(md(file)) }] } : {}), ...extra } as never,
    })
  await page('Impressum', 'impressum', 'impressum.md', { legalNotice: true, showInFooter: true })
  await page('Datenschutz', 'datenschutz', 'datenschutz.md', { legalNotice: true, showInFooter: true })
  await page('AGB', 'agb', 'agb.md', { legalNotice: true, showInFooter: true })
  await page('Cookies', 'cookies', 'cookies.md', { legalNotice: true, showInFooter: true })
  await page('Awareness', 'awareness', null, {
    showInFooter: true,
    intro: 'Alle auf unseren Floors sollen sicher loslassen können.',
    layout: [
      { blockType: 'text', heading: 'Unsere Haltung', body: rt('Wir dulden keine Belästigung, Diskriminierung oder Gewalt, weder auf dem Floor noch an der Bar oder backstage.') },
      { blockType: 'text', heading: 'An unseren Events', body: rt('- Unser Awareness-Team ist vor Ort und leicht zu finden. Sprich es an, die Security oder jemanden vom Personal.\n- Gratis Wasser gibt es an jeder Bar.\n- Keine Fotos von Personen, die das nicht wollen.\n- Wer eine Grenze überschreitet, geht. Ohne Diskussion.') },
      { blockType: 'faq', heading: 'Häufige Fragen', items: [
        { question: 'Wie erkenne ich das Awareness-Team?', answer: 'Das Awareness-Team trägt gut sichtbare Kennzeichnung und ist während des ganzen Events auf dem Gelände unterwegs. Frag sonst an der Bar oder bei der Security.' },
        { question: 'Kann ich nach dem Event etwas melden?', answer: 'Ja. Schreib an info@constructs.ch. Wir lesen jede Nachricht und behandeln sie vertraulich.' },
        { question: 'Gibt es Gratis-Wasser?', answer: 'Ja, an jeder Bar gibt es kostenlos Trinkwasser.' },
      ] },
    ],
  })
  await page('Anmeldung bestätigt', 'newsletter-bestaetigt', null, { intro: 'Danke! Deine Anmeldung ist bestätigt. Du hörst von uns, sobald das nächste Event ansteht.', seo: { noindex: true }, layout: [{ blockType: 'events', heading: 'Nächste Events', limit: 4 }] })
  await page('Abgemeldet', 'newsletter-abgemeldet', null, { intro: 'Du bist vom Newsletter abgemeldet und wir haben deine Daten gelöscht.', seo: { noindex: true } })

  // Smart Links (Beispiele)
  await payload.create({ collection: 'links', data: { title: 'Instagram Bio', slug: 'bio', destination: '/events', utm: { source: 'instagram', medium: 'bio', campaign: 'bio' }, active: true } })
  await payload.create({ collection: 'links', data: { title: 'Mode17 Tickets (Story)', slug: 'mode17-tickets', destination: 'https://eventfrog.ch/mode17', utm: { source: 'instagram', medium: 'story', campaign: 'mode17-2026-12' }, active: true } })

  payload.logger.info('Seed fertig.')
  process.exit(0)
}

run().catch((e) => { console.error(e); process.exit(1) })

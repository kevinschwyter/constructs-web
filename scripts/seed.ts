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
import { CONSENT_TEXT } from '../src/globals/Settings'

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
    if (process.env.SEED_ADMIN_PASSWORD) console.log(`\n  OS-Login: ${email} (Passwort aus SEED_ADMIN_PASSWORD)\n`)
    else console.log(`\n  OS-Login: ${email} / ${password}\n  Einmal-Passwort: wird nur jetzt angezeigt. Nach dem ersten Login unter «Konto» ändern.\n`)
  }

  // Bilder (SEO-Dateinamen)
  const img = async (file: string, alt: string, focus?: { focalX: number; focalY: number }) =>
    payload.create({ collection: 'media', data: { alt, ...focus }, filePath: path.join(root, 'seed/images', file) })
  const groupPhoto = await img('constructs-gmbh-eventagentur-team-zuerich.jpg', 'CONSTRUCTS GmbH Team, Eventagentur Zürich, Gruppenbild im Studio')
  // Reihenfolge = Portrait-Datei 01–09
  const crew = [
    { name: 'Noëmie Furrer', role: 'Social Media' },
    { name: 'Kevin Schwyter', role: 'Founder / Projektleiter' },
    { name: 'Loris Soldato', role: 'Founder / Projektleiter' },
    { name: 'David Hahn', role: 'Founder / Projektleiter' },
    { name: 'Stefan Bleiker', role: 'Allrounder' },
    { name: 'Leandro Caflisch', role: 'Junior Projektleiter' },
    { name: 'Linus Gubler', role: 'Marketing / Kasse' },
    { name: 'Richard Frick', role: 'Barmanagement' },
    { name: 'Janik Abplanalp', role: 'Marketing / Awareness' },
  ]
  const portraits = []
  for (let i = 0; i < crew.length; i++) portraits.push(await img(`constructs-team-portrait-0${i + 1}.jpg`, `${crew[i].name}, ${crew[i].role}, CONSTRUCTS Eventagentur Zürich`))

  // Flyer (Post-Format 4:5). Impact Rave: im Alt-Text nur «Off-Location», der Ort bleibt geheim
  // Fokus oben: Das Bild beim Teilen (1200×630) zeigt Schriftzug und Motiv statt eines angeschnittenen Line-ups
  const flyerMode17 = await img('mode17-23-01-2027-flyer.jpg', 'Flyer Mode17, 23. Januar 2027, Werk 21 Zürich', { focalX: 50, focalY: 23 })
  const flyerImpact = await img('impact-rave-13-02-2027-flyer.jpg', 'Flyer Impact Rave, 13. Februar 2027, Off-Location Zürich', { focalX: 50, focalY: 27 })

  // Einstellungen
  await payload.updateGlobal({
    slug: 'settings',
    data: {
      siteName: 'CONSTRUCTS',
      claim: 'We construct your nightlife experience.',
      description: 'CONSTRUCTS ist eine Eventagentur aus Zürich: Hard-Techno- und Trance-Raves mit eigenen Labels sowie Eventproduktion und Brand Experiences für Venues und Brands.',
      company: {
        legalName: 'CONSTRUCTS GmbH', street: 'Altbadstrasse 3', zip: '8725', city: 'Ernetschwil', region: 'SG', country: 'CH',
        email: 'info@constructs.ch', uid: 'CHE-434.190.171', register: 'Handelsregister des Kantons St. Gallen', seat: 'Gommiswald SG',
        managers: 'Loris Soldato, David Hahn, Kevin Schwyter', foundingYear: '2026', areaServed: 'Zürich und Deutschschweiz',
      },
      socials: [
        { label: 'Impact Rave', url: 'https://www.instagram.com/impact_rave/' },
        { label: 'Mode17', url: 'https://www.instagram.com/mode17.zurich/' },
      ],
      consentVersion: 1,
      consentText: CONSENT_TEXT,
    },
  })
  await payload.updateGlobal({
    slug: 'navigation',
    data: {
      main: [
        { label: 'Events', href: '/events', children: [] },
        { label: 'Labels', href: '/labels/impact-rave', children: [
          { label: 'Impact Rave', href: '/labels/impact-rave' }, { label: 'Mode17', href: '/labels/mode17' },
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
      labelsText: 'Zwei Labels, zwei Sounds, eine Crew hinter der Produktion.',
      services: [
        { title: 'Eventproduktion', text: 'Konzept, Bewilligungen, Planung, technische Koordination und Ablauf am Abend.' },
        { title: 'Artist Booking', text: 'Internationale und lokale Line-ups: Angebote, Rider, Reisen, Hotel und Hospitality.' },
        { title: 'Stage & Lichtdesign', text: 'Bühnen- und Setbau, eigene Lichtkonstruktionen und Shows, programmiert auf die Musik.' },
        { title: 'Bar & Hospitality', text: 'Barkonzepte, Equipment, Personal und Service für Clubs, Off-Locations und Brand Events.' },
        { title: 'Brand Experience', text: 'Activations und Events für Brands, die ein Nightlife-Publikum erreichen wollen.' },
        { title: 'Marketing & Design', text: 'Flyer, Kampagnen, Content und Ticketing vom ersten Teaser bis zum Sold-out-Post.' },
      ],
      extraBlocks: [
        { blockType: 'faq', heading: 'Häufige Fragen', items: [
          { question: 'Wo finden die Raves von CONSTRUCTS statt?', answer: 'In Zürcher Clubs wie Dynamo, MÄX und Komplex 457 sowie an Off-Locations. Die Location steht auf der Eventseite; bei geheimen Off-Locations geben wir die Adresse später bekannt.' },
          { question: 'Wo kaufe ich Tickets?', answer: 'Tickets gibt es online über den Ticket-Button auf der Eventseite. Er führt dich zum Ticketanbieter des Events, zum Beispiel Eventfrog oder Beyond Tickets.' },
          { question: 'Ab welchem Alter darf ich rein?', answer: 'Die meisten Events sind ab 18 Jahren. Das Mindestalter steht auf jeder Eventseite. Bring einen gültigen Ausweis mit.' },
          { question: 'Welche Musik läuft bei Impact Rave und Mode17?', answer: 'Impact Rave steht für Hard Techno, Mode17 für Trance und Bounce.' },
          { question: 'Kann ich CONSTRUCTS für mein Event oder meine Brand buchen?', answer: 'Ja. Wir übernehmen Konzept, Artist Booking, Bühne, Licht, Bar und Crew oder einzelne Teile davon. Schreib uns über das Kontaktformular oder an info@constructs.ch.' },
        ] },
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
    seo: { description: 'Impact Rave ist das Hard-Techno-Label von CONSTRUCTS: Clubnächte und Off-Location-Raves in Zürich seit 2023, 600 bis 1000 Gäste, ab 18. Alle Daten und Tickets.' },
  })
  const mode17 = await L({
    name: 'Mode17', order: 2, genre: 'Trance & Bounce', audience: '18+',
    tagline: "Trance und Bounce. It's all about the music.",
    description: rt('Mode17 baut in Zürich die Szene für Trance und Bounce auf. Weniger Show, mehr Sound: lokale b2b-Line-ups und ausgewählte Headliner.'),
    facts: [{ label: 'Sound', value: 'Trance, Bounce' }, { label: 'Motto', value: "It's all about the music" }],
    socials: [{ platform: 'instagram', url: 'https://www.instagram.com/mode17.zurich/' }],
    seo: { description: 'Mode17 ist das Trance- und Bounce-Label von CONSTRUCTS in Zürich: lokale b2b-Line-ups und ausgewählte Headliner, ab 18. Nächste Daten, Line-ups und Tickets.' },
  })

  // Locations
  const V = async (data: Record<string, unknown>) => payload.create({ collection: 'venues', data: data as never })
  await V({ name: 'Dynamo', street: 'Wasserwerkstrasse 21', zip: '8006', city: 'Zürich' })
  // Werk 21: Club im Dynamo, gleiche Adresse
  const werk21 = await V({ name: 'Werk 21', street: 'Wasserwerkstrasse 21', zip: '8006', city: 'Zürich' })
  // Off-Location: Ort bleibt geheim (Entscheid Kevin 29.12.2026), öffentlich steht nur «Off-Location, Zürich»
  const offLocation = await V({ name: 'Off-Location', city: 'Zürich', secretLocation: true })
  const maex = await V({ name: 'MÄX', city: 'Zürich' })
  const komplex = await V({ name: 'Komplex 457', street: 'Hohlstrasse 457', zip: '8048', city: 'Zürich' })

  // Events
  const E = async (data: Record<string, unknown>) => payload.create({ collection: 'events', data: { _status: 'published', ...data } as never })
  const evMode17 = await E({
    title: 'Mode17', subtitle: 'Trance & Bounce, full local', label: mode17.id, venue: werk21.id,
    startDate: '2027-01-23T21:00:00.000Z', endDate: '2027-01-24T03:00:00.000Z', ageLimit: '18+', ticketStatus: 'onsale', featured: true, flyer: flyerMode17.id,
    lineup: [{ name: 'Nivin b2b Veska' }, { name: 'Bully b2b Sose' }, { name: 'Dekerim b2b Galopp' }, { name: 'Bina b2b Eladin' }],
    excerpt: 'Mode17 am 23. Januar 2027 im Werk 21 Zürich: Trance und Bounce mit lokalen b2b-Sets. Neues Datum, verschoben vom 26. Dezember.',
    ticketLinks: [{ label: 'Tickets sichern', provider: 'eventfrog', url: 'https://eventfrog.ch/mode17' }],
  })
  const evImpact = await E({
    title: 'Impact Rave', subtitle: 'Off-Location', label: impact.id, venue: offLocation.id,
    startDate: '2027-02-13T21:00:00.000Z', endDate: '2027-02-14T05:00:00.000Z', ageLimit: '18+', ticketStatus: 'onsale', flyer: flyerImpact.id,
    ticketLinks: [{ label: 'Tickets sichern', provider: 'beyondtickets', url: 'https://events.beyond-tickets.com/events/impact-rave-off-location-mxbz5156' }],
    lineup: [{ name: 'ECZODIA' }, { name: 'KAAI' }, { name: 'Locals' }],
    excerpt: 'Impact Rave am 13. Februar 2027 an einer Off-Location in Zürich: Hard Techno mit ECZODIA, KAAI und Locals.',
  })
  await E({ title: 'Pencil All Night Long', subtitle: 'Impact Rave', label: impact.id, venue: maex.id, startDate: '2026-11-27T22:00:00.000Z', ticketStatus: 'soldout', lineup: [{ name: 'Pencil', note: 'all night long' }], recap: 'Hängende 3D-Lichtkonstruktion und eine Lightshow, programmiert auf Pencils Tracks.' })
  await E({ title: 'Impact Rave · Street Parade Afterparty', label: impact.id, venue: komplex.id, startDate: '2026-08-08T20:00:00.000Z', ticketStatus: 'soldout' })

  // Projekte
  const P = async (data: Record<string, unknown>) => payload.create({ collection: 'projects', data: { _status: 'published', ...data } as never })
  await P({ title: 'Pencil All Night Long', date: '2026-11-27', location: 'MÄX, Zürich', services: ['production', 'stage', 'booking'], summary: 'Hängende 3D-Lichtkonstruktion und eine Lightshow, programmiert auf Pencils Tracks.' })
  await P({ title: 'Lucky Punch × Red Bull', dateLabel: '2026', location: 'Europaallee, Zürich', client: 'Lucky Punch, Red Bull', services: ['bar', 'stage', 'brand'], summary: "Barmanagement und Bühnenbau, Konzept «Training Ground meets Nightlife»." })
  await P({ title: 'Impact Rave · Street Parade Afterparty', date: '2026-08-08', location: 'Komplex 457, Zürich', services: ['production', 'booking'], summary: 'Die offizielle Afterparty zur Street Parade.' })
  await P({ title: 'Impact Rave', date: '2026-04-03', location: 'MÄX, Zürich', services: ['production', 'booking'], summary: 'Hard-Techno-Nacht im MÄX.' })

  // Team
  await payload.create({ collection: 'team', data: { name: 'CONSTRUCTS Crew', role: 'Gruppenbild', isGroupPhoto: true, photo: groupPhoto.id, order: 0 } })
  for (let i = 0; i < portraits.length; i++) await payload.create({ collection: 'team', data: { name: crew[i].name, role: crew[i].role, photo: portraits[i].id, order: i + 1 } as never })

  // Partner
  for (const [i, n] of ['MÄX', 'Dynamo', 'Komplex 457', 'Kaufleuten', 'Red Bull', 'Lucky Punch', 'Eventfrog'].entries())
    await payload.create({ collection: 'partners', data: { name: n, order: i } })

  // Rechtstexte & Seiten
  const page = async (title: string, slug: string, file: string | null, extra: Record<string, unknown> = {}) =>
    payload.create({
      collection: 'pages',
      data: { title, slug, _status: 'published', ...(file ? { layout: [{ blockType: 'text', body: rt(md(file)) }] } : {}), ...extra } as never,
    })
  await page('Impressum', 'impressum', 'impressum.md', { legalNotice: true, legalDate: '2026-12-29T12:00:00.000Z', showInFooter: true, seo: { description: 'Impressum der CONSTRUCTS GmbH, Eventagentur für Raves und Brand Experiences: Altbadstrasse 3, 8725 Ernetschwil, UID CHE-434.190.171, Kontakt info@constructs.ch.' } })
  await page('Datenschutz', 'datenschutz', 'datenschutz.md', { legalNotice: true, legalDate: '2026-12-29T12:00:00.000Z', showInFooter: true, seo: { description: 'Datenschutzerklärung der CONSTRUCTS GmbH: welche Daten wir bei Webseite, Newsletter, Kontaktformular und Ticketkauf bearbeiten und welche Rechte du hast.' } })
  await page('AGB', 'agb', 'agb.md', { legalNotice: true, legalDate: '2026-12-29T12:00:00.000Z', showInFooter: true, seo: { description: 'AGB der CONSTRUCTS GmbH: Regeln für den Besuch unserer Events (Tickets, Einlass, Alter, Verhalten) und für Agentur- und Produktionsleistungen.' } })
  await page('Cookies', 'cookies', 'cookies.md', { legalNotice: true, legalDate: '2026-12-19T12:00:00.000Z', showInFooter: true, seo: { description: 'Cookie-Richtlinie von constructs.ch: notwendige Cookies, Statistik und Marketing nur mit deiner Zustimmung, jederzeit änderbar.' } })
  await page('Awareness', 'awareness', null, {
    showInFooter: true,
    intro: 'Alle auf unseren Floors sollen sicher loslassen können.',
    seo: { description: 'Awareness an CONSTRUCTS Events in Zürich: keine Toleranz für Belästigung, Diskriminierung oder Gewalt. Wer dir hilft und wie du etwas meldest.' },
    layout: [
      { blockType: 'text', heading: 'Unsere Haltung', body: rt('Wir dulden keine Belästigung, Diskriminierung oder Gewalt, weder auf dem Floor noch an der Bar oder backstage.') },
      { blockType: 'text', heading: 'An unseren Events', body: rt('- Du fühlst dich unwohl oder brauchst Hilfe? Sprich die Security oder jemanden vom Personal an.\n- Keine Fotos von Personen, die das nicht wollen.\n- Wer eine Grenze überschreitet, geht. Ohne Diskussion.') },
      { blockType: 'text', heading: 'Nach dem Event', body: rt('Du willst etwas melden? Schreib an [info@constructs.ch](mailto:info@constructs.ch). Wir lesen jede Nachricht und behandeln sie vertraulich.') },
    ],
  })
  // Newsletter: Status-/Abmeldeseiten sind feste Seiten unter /newsletter/… (src/app/(frontend)/newsletter)
  // Beispiel-Ausgabe als Entwurf, damit der Builder im OS nicht leer ist
  await payload.create({
    collection: 'newsletters',
    data: {
      subject: 'Mode17 im Werk 21 und Impact Rave an der Off-Location',
      preheader: 'Zwei Nächte, zwei Sounds: Trance & Bounce am 23.1., Hard Techno an der Off-Location im Februar.',
      intro: 'Das neue Jahr startet laut. Am 23. Januar holt Mode17 Trance und Bounce ins Werk 21, und im Februar geht Impact Rave zurück an eine Off-Location.\n\nDer Vorverkauf läuft für beide Nächte.',
      events: [evMode17.id, evImpact.id],
      ctaLabel: 'Alle Events ansehen',
      ctaUrl: '/events',
    },
  })

  // Smart Links (Beispiele)
  await payload.create({ collection: 'links', data: { title: 'Instagram Bio', slug: 'bio', destination: '/events', utm: { source: 'instagram', medium: 'bio', campaign: 'bio' }, active: true } })
  await payload.create({ collection: 'links', data: { title: 'Mode17 Tickets (Story)', slug: 'mode17-tickets', destination: 'https://eventfrog.ch/mode17', utm: { source: 'instagram', medium: 'story', campaign: 'mode17-2027-01' }, active: true } })

  payload.logger.info('Seed fertig.')
  process.exit(0)
}

run().catch((e) => { console.error(e); process.exit(1) })

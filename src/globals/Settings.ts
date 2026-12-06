import type { GlobalConfig } from 'payload'
import { isAdmin, loggedIn } from '../access'
import { revalidateGlobal } from '../hooks/revalidate'

export const Settings: GlobalConfig = {
  slug: 'settings',
  label: 'Einstellungen',
  admin: { group: 'System', description: 'Firmendaten, Social Links, Tracking-IDs und Google-Verknüpfungen.' },
  access: { read: () => true, update: isAdmin },
  hooks: { afterChange: [revalidateGlobal] },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Firma',
          fields: [
            { name: 'siteName', type: 'text', defaultValue: 'CONSTRUCTS', required: true },
            { name: 'claim', type: 'text', label: 'Claim', defaultValue: 'We construct your nightlife experience.' },
            { name: 'description', type: 'textarea', label: 'Standard-Beschreibung (SEO)', maxLength: 170 },
            {
              name: 'company',
              type: 'group',
              label: 'Firmendaten (Impressum, Schema.org, Footer)',
              fields: [
                { name: 'legalName', type: 'text', defaultValue: 'CONSTRUCTS GmbH' },
                { type: 'row', fields: [{ name: 'street', type: 'text' }, { name: 'zip', type: 'text' }, { name: 'city', type: 'text' }] },
                { name: 'region', type: 'text', label: 'Kanton', defaultValue: 'SG' },
                { name: 'country', type: 'text', defaultValue: 'CH' },
                { type: 'row', fields: [{ name: 'email', type: 'email' }, { name: 'phone', type: 'text' }] },
                { type: 'row', fields: [{ name: 'uid', type: 'text', label: 'UID' }, { name: 'register', type: 'text', label: 'Handelsregister' }, { name: 'seat', type: 'text', label: 'Sitz' }] },
                { name: 'managers', type: 'text', label: 'Gesellschafter / Geschäftsführung' },
                { name: 'foundingYear', type: 'text', label: 'Gegründet' },
                { name: 'areaServed', type: 'text', label: 'Einzugsgebiet', defaultValue: 'Zürich, Schweiz' },
              ],
            },
            {
              name: 'socials',
              type: 'array',
              label: 'Social Links',
              fields: [
                { type: 'row', fields: [{ name: 'label', type: 'text', required: true }, { name: 'url', type: 'text', required: true }] },
              ],
            },
            { name: 'whatsappCommunity', type: 'text', label: 'WhatsApp-Community-Link' },
          ],
        },
        {
          label: 'Tracking & Pixel',
          description: 'IDs eintragen = Tracking aktiv. Skripte laden erst, wenn Besuchende im Cookie-Banner zustimmen (revDSG/DSGVO).',
          fields: [
            { name: 'ga4Id', type: 'text', label: 'Google Analytics 4 Mess-ID (G-XXXXXXX)' },
            { name: 'gtmId', type: 'text', label: 'Google Tag Manager ID (GTM-XXXX, optional)' },
            { name: 'metaPixelId', type: 'text', label: 'Meta (Facebook/Instagram) Pixel-ID' },
            { name: 'tiktokPixelId', type: 'text', label: 'TikTok Pixel-ID' },
            { name: 'googleAdsId', type: 'text', label: 'Google Ads Conversion-ID (AW-XXXX, optional)' },
          ],
        },
        {
          label: 'Google & Suche',
          fields: [
            { name: 'googleSiteVerification', type: 'text', label: 'Google Search Console: Verifizierungscode (nur der content-Wert)' },
            { name: 'bingSiteVerification', type: 'text', label: 'Bing Webmaster: Verifizierungscode' },
            { name: 'googleBusinessUrl', type: 'text', label: 'Google Business Profile: Link (maps.app.goo.gl/…)' },
            { name: 'googleReviewUrl', type: 'text', label: 'Google-Bewertungslink' },
            { name: 'googlePlaceId', type: 'text', label: 'Google Place ID (optional)' },
            { name: 'ogImage', type: 'upload', relationTo: 'media', label: 'Standard-Social-Bild (1200×630)' },
          ],
        },
        {
          label: 'Rechtliches',
          fields: [
            {
              name: 'legalReviewed',
              type: 'checkbox',
              label: 'Rechtstexte (Impressum, Datenschutz, AGB, Cookies) wurden von einer Fachperson geprüft',
              admin: { description: 'Solange nicht angehakt, zeigt das Dashboard eine Warnung. Die Texte sind fundierte Entwürfe, ersetzen aber keine Rechtsberatung.' },
            },
          ],
        },
        {
          label: 'Cookie-Banner',
          fields: [
            { name: 'consentVersion', type: 'number', defaultValue: 1, label: 'Version', admin: { description: 'Erhöhen, wenn neue Dienste dazukommen: Banner erscheint dann bei allen erneut.' } },
            { name: 'consentText', type: 'textarea', label: 'Banner-Text', defaultValue: 'Wir nutzen notwendige Cookies, damit die Seite funktioniert. Mit deiner Zustimmung messen wir anonymisiert die Nutzung (Statistik) und zeigen dir relevantere Werbung auf Social Media (Marketing). Du kannst deine Wahl jederzeit im Footer ändern.' },
          ],
        },
      ],
    },
  ],
}

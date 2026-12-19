import type { GlobalConfig } from 'payload'
import { isAdmin, loggedIn, validateHref, validateHttpUrl, validatePattern } from '../access'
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
                { type: 'row', fields: [{ name: 'label', type: 'text', required: true }, { name: 'url', type: 'text', required: true, validate: validateHref }] },
              ],
            },
            { name: 'whatsappCommunity', type: 'text', label: 'WhatsApp-Community-Link', validate: validateHttpUrl },
          ],
        },
        {
          label: 'Tracking & Pixel',
          description: 'IDs eintragen = Tracking aktiv. Skripte laden erst, wenn Besuchende im Cookie-Banner zustimmen (revDSG/DSGVO).',
          fields: [
            { name: 'ga4Id', type: 'text', label: 'Google Analytics 4 Mess-ID (G-XXXXXXX)', validate: validatePattern(/^G-[A-Z0-9]{4,16}$/, 'G-AB12CD34EF') },
            { name: 'gtmId', type: 'text', label: 'Google Tag Manager ID (GTM-XXXX, optional)', validate: validatePattern(/^GTM-[A-Z0-9]{4,12}$/, 'GTM-AB12CD3') },
            { name: 'metaPixelId', type: 'text', label: 'Meta (Facebook/Instagram) Pixel-ID', validate: validatePattern(/^\d{6,20}$/, '123456789012345') },
            { name: 'tiktokPixelId', type: 'text', label: 'TikTok Pixel-ID', validate: validatePattern(/^[A-Za-z0-9]{8,32}$/, 'C1A2B3C4D5E6F7G8H9I0') },
            { name: 'googleAdsId', type: 'text', label: 'Google Ads Conversion-ID (AW-XXXX, optional)', validate: validatePattern(/^AW-\d{6,14}$/, 'AW-123456789') },
          ],
        },
        {
          label: 'Google & Suche',
          fields: [
            { name: 'googleSiteVerification', type: 'text', label: 'Google Search Console: Verifizierungscode (nur der content-Wert)' },
            { name: 'bingSiteVerification', type: 'text', label: 'Bing Webmaster: Verifizierungscode' },
            { name: 'googleBusinessUrl', type: 'text', label: 'Google Business Profile: Link (maps.app.goo.gl/…)', validate: validateHttpUrl },
            { name: 'googleReviewUrl', type: 'text', label: 'Google-Bewertungslink', validate: validateHttpUrl },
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

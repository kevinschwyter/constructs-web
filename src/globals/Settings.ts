import type { GlobalConfig } from 'payload'
import { isAdmin, validatePattern } from '../access'
import { linkField } from '../fields'
import { rowLabel } from '../fields/admin'
import { revalidateGlobal } from '../hooks/revalidate'

/** Standard-Text des Cookie-Banners (Stand Rechtsprüfung, ohne «anonymisiert»; nennt USA und China). */
export const CONSENT_TEXT =
  'Wir verwenden notwendige Speicher, damit die Seite funktioniert. Mit deiner Zustimmung messen wir zusätzlich, wie die Seite genutzt wird (Statistik), und messen den Erfolg unserer Werbung auf Instagram, Facebook, TikTok und Google (Marketing). Dabei können Daten an Google, Meta und TikTok gehen, auch in die USA und, bei TikTok, nach China. Du kannst deine Wahl jederzeit unter «Cookie-Einstellungen» im Footer ändern.'

export const Settings: GlobalConfig = {
  slug: 'settings',
  label: 'Einstellungen',
  admin: {
    group: 'System',
    description: 'Firmendaten, Social Links, Tracking-IDs und Google-Verknüpfungen. Nur für Admins.',
    hidden: ({ user }) => user?.role !== 'admin',
    hideAPIURL: true,
  },
  access: { read: () => true, update: isAdmin },
  hooks: { afterChange: [revalidateGlobal] },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Firma',
          fields: [
            { name: 'siteName', type: 'text', label: 'Name der Webseite', defaultValue: 'CONSTRUCTS', required: true },
            { name: 'claim', type: 'text', label: 'Claim (Slogan)', defaultValue: 'We construct your nightlife experience.' },
            { name: 'description', type: 'textarea', label: 'Standard-Beschreibung für Google', maxLength: 170, admin: { description: 'Gilt für Seiten ohne eigene Beschreibung. Höchstens 170 Zeichen.' } },
            {
              name: 'company',
              type: 'group',
              label: 'Firmendaten (Impressum, Schema.org, Footer)',
              fields: [
                { name: 'legalName', type: 'text', label: 'Firmenname laut Handelsregister', defaultValue: 'CONSTRUCTS GmbH' },
                { type: 'row', fields: [{ name: 'street', type: 'text', label: 'Strasse' }, { name: 'zip', type: 'text', label: 'PLZ', admin: { width: '20%' } }, { name: 'city', type: 'text', label: 'Ort' }] },
                { name: 'region', type: 'text', label: 'Kanton', defaultValue: 'SG' },
                { name: 'country', type: 'text', label: 'Land', defaultValue: 'CH', admin: { description: 'Länderkürzel, z. B. CH.' } },
                { type: 'row', fields: [{ name: 'email', type: 'email', label: 'E-Mail' }, { name: 'phone', type: 'text', label: 'Telefon' }] },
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
              labels: { singular: 'Social Link', plural: 'Social Links' },
              admin: { initCollapsed: true, components: { RowLabel: rowLabel(['label', 'url'], 'Link') } },
              fields: [
                { type: 'row', fields: [{ name: 'label', type: 'text', required: true, label: 'Name', admin: { width: '35%', placeholder: 'Instagram' } }, linkField({ name: 'url', label: 'Link', required: true, admin: { width: '65%' } })] },
              ],
            },
            linkField({ name: 'whatsappCommunity', label: 'WhatsApp-Community-Link', external: true }),
          ],
        },
        {
          label: 'Tracking & Pixel',
          description: 'IDs eintragen = Tracking aktiv. Skripte laden erst, wenn Besuchende im Cookie-Banner zustimmen (revDSG/DSGVO).',
          fields: [
            { name: 'ga4Id', type: 'text', label: 'Google Analytics 4 Mess-ID (G-XXXXXXX)', validate: validatePattern(/^G-[A-Z0-9]{4,16}$/, 'G-AB12CD34EF') },
            {
              name: 'gtmId',
              type: 'text',
              label: 'Google Tag Manager ID (GTM-XXXX, optional)',
              validate: validatePattern(/^GTM-[A-Z0-9]{4,12}$/, 'GTM-AB12CD3'),
              admin: { description: 'Achtung: Der Tag Manager lädt alles, was in ihm eingerichtet ist. Jedes Tag im GTM muss den Consent Mode beachten (Einwilligungsprüfung aktiv), sonst wird ohne Zustimmung getrackt. Im Zweifel leer lassen und nur die IDs oben nutzen.' },
            },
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
            linkField({ name: 'googleBusinessUrl', label: 'Google Business Profile: Link (maps.app.goo.gl/…)', external: true }),
            linkField({ name: 'googleReviewUrl', label: 'Google-Bewertungslink', external: true }),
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
              admin: { description: 'Solange nicht angehakt, zeigt das Dashboard eine Warnung und die Rechtsseiten oben den Hinweis «Entwurf: Dieser Text wird noch von einer Fachperson geprüft.». Die Texte sind fundierte Entwürfe, ersetzen aber keine Rechtsberatung.' },
            },
          ],
        },
        {
          label: 'Cookie-Banner',
          fields: [
            { name: 'consentVersion', type: 'number', defaultValue: 1, label: 'Version', admin: { description: 'Erhöhen, wenn neue Dienste dazukommen: Banner erscheint dann bei allen erneut.' } },
            { name: 'consentText', type: 'textarea', label: 'Banner-Text', defaultValue: CONSENT_TEXT, admin: { description: 'Erscheint nur, wenn oben unter «Tracking & Pixel» eine ID eingetragen ist.' } },
          ],
        },
      ],
    },
  ],
}

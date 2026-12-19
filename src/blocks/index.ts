import type { Block } from 'payload'
import { linkField } from '../fields'
import { rowLabel } from '../fields/admin'

export const HeroBlock: Block = {
  slug: 'hero',
  labels: { singular: 'Titelbild mit Text', plural: 'Titelbilder mit Text' },
  fields: [
    { name: 'kicker', type: 'text', label: 'Kleine Zeile oben' },
    { name: 'title', type: 'text', required: true, label: 'Titel' },
    { name: 'text', type: 'textarea', label: 'Text' },
    { name: 'image', type: 'upload', relationTo: 'media', label: 'Hintergrundbild oder -video' },
    {
      type: 'row',
      fields: [
        { name: 'ctaLabel', type: 'text', label: 'Button-Text', admin: { width: '40%', placeholder: 'Tickets sichern' } },
        linkField({ name: 'ctaHref', label: 'Button-Link', admin: { width: '60%', description: 'z. B. /events, /go/tickets oder https://…' } }),
      ],
    },
  ],
}
export const TextBlock: Block = {
  slug: 'text',
  labels: { singular: 'Text', plural: 'Texte' },
  fields: [
    { name: 'heading', type: 'text', label: 'Überschrift' },
    { name: 'body', type: 'richText', required: true, label: 'Text' },
  ],
}
export const EventsBlock: Block = {
  slug: 'events',
  labels: { singular: 'Event-Liste', plural: 'Event-Listen' },
  fields: [
    { name: 'heading', type: 'text', label: 'Überschrift', defaultValue: 'Nächste Events' },
    {
      type: 'row',
      fields: [
        { name: 'label', type: 'relationship', relationTo: 'labels', label: 'Nur Events von diesem Label (optional)' },
        { name: 'limit', type: 'number', label: 'Wie viele Events', defaultValue: 6, min: 1, max: 24, admin: { width: '30%' } },
      ],
    },
  ],
}
export const CtaBlock: Block = {
  slug: 'cta',
  labels: { singular: 'Aufruf mit Button', plural: 'Aufrufe mit Button' },
  fields: [
    { name: 'title', type: 'text', required: true, label: 'Titel' },
    { name: 'text', type: 'textarea', label: 'Text' },
    {
      type: 'row',
      fields: [
        { name: 'buttonLabel', type: 'text', required: true, label: 'Button-Text', admin: { width: '40%' } },
        linkField({ name: 'buttonHref', label: 'Button-Link', required: true, admin: { width: '60%' } }),
      ],
    },
  ],
}
export const GalleryBlock: Block = {
  slug: 'gallery',
  labels: { singular: 'Galerie', plural: 'Galerien' },
  fields: [
    { name: 'heading', type: 'text', label: 'Überschrift' },
    { name: 'images', type: 'upload', relationTo: 'media', hasMany: true, required: true, label: 'Bilder' },
  ],
}
export const FaqBlock: Block = {
  slug: 'faq',
  labels: { singular: 'Häufige Fragen (FAQ)', plural: 'Häufige Fragen (FAQ)' },
  fields: [
    { name: 'heading', type: 'text', label: 'Überschrift', defaultValue: 'Häufige Fragen' },
    {
      name: 'items',
      type: 'array',
      required: true,
      label: 'Fragen',
      labels: { singular: 'Frage', plural: 'Fragen' },
      admin: {
        description: 'Wird zusätzlich als FAQ-Schema ausgegeben: gut für Google und KI-Antworten.',
        initCollapsed: true,
        components: { RowLabel: rowLabel(['question'], 'Frage') },
      },
      fields: [
        { name: 'question', type: 'text', required: true, label: 'Frage' },
        { name: 'answer', type: 'textarea', required: true, label: 'Antwort' },
      ],
    },
  ],
}
export const NewsletterBlock: Block = {
  slug: 'newsletter',
  labels: { singular: 'Newsletter-Anmeldung', plural: 'Newsletter-Anmeldungen' },
  fields: [
    { name: 'title', type: 'text', label: 'Titel', defaultValue: 'Nie wieder einen Rave verpassen.' },
    { name: 'text', type: 'textarea', label: 'Text' },
  ],
}
export const pageBlocks = [HeroBlock, TextBlock, EventsBlock, CtaBlock, GalleryBlock, FaqBlock, NewsletterBlock]

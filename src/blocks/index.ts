import type { Block } from 'payload'

export const HeroBlock: Block = {
  slug: 'hero',
  labels: { singular: 'Hero', plural: 'Heros' },
  fields: [
    { name: 'kicker', type: 'text', label: 'Kleine Zeile oben' },
    { name: 'title', type: 'text', required: true, label: 'Titel' },
    { name: 'text', type: 'textarea', label: 'Text' },
    { name: 'image', type: 'upload', relationTo: 'media', label: 'Hintergrundbild/-video' },
    { name: 'ctaLabel', type: 'text', label: 'Button-Text' },
    { name: 'ctaHref', type: 'text', label: 'Button-Link (z. B. /events oder /go/tickets)' },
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
    { name: 'heading', type: 'text', defaultValue: 'Upcoming' },
    { name: 'label', type: 'relationship', relationTo: 'labels', label: 'Nur Events von Label (optional)' },
    { name: 'limit', type: 'number', defaultValue: 6 },
  ],
}
export const CtaBlock: Block = {
  slug: 'cta',
  labels: { singular: 'Call to Action', plural: 'Calls to Action' },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'text', type: 'textarea' },
    { name: 'buttonLabel', type: 'text', required: true },
    { name: 'buttonHref', type: 'text', required: true },
  ],
}
export const GalleryBlock: Block = {
  slug: 'gallery',
  labels: { singular: 'Galerie', plural: 'Galerien' },
  fields: [
    { name: 'heading', type: 'text' },
    { name: 'images', type: 'upload', relationTo: 'media', hasMany: true, required: true },
  ],
}
export const FaqBlock: Block = {
  slug: 'faq',
  labels: { singular: 'FAQ', plural: 'FAQs' },
  fields: [
    { name: 'heading', type: 'text', defaultValue: 'Häufige Fragen' },
    {
      name: 'items',
      type: 'array',
      required: true,
      admin: { description: 'Wird zusätzlich als FAQ-Schema ausgegeben: gut für Google und KI-Antworten (GEO).' },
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
    { name: 'title', type: 'text', defaultValue: 'Nie wieder einen Rave verpassen.' },
    { name: 'text', type: 'textarea' },
  ],
}
export const pageBlocks = [HeroBlock, TextBlock, EventsBlock, CtaBlock, GalleryBlock, FaqBlock, NewsletterBlock]

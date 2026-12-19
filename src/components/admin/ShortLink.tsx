'use client'
import { useDocumentInfo, useFormFields } from '@payloadcms/ui'
import { useEffect, useState } from 'react'

/** Zeigt die fertige Kurz-Adresse mit Kopieren-Knopf (Smart Links). */
export function ShortLink() {
  const slug = useFormFields(([fields]) => fields?.slug?.value as string | undefined)
  const { id } = useDocumentInfo()
  const [copied, setCopied] = useState(false)
  const [origin, setOrigin] = useState('')
  useEffect(() => setOrigin(window.location.origin), [])
  const url = slug ? `${origin}/go/${slug}` : ''
  return (
    <div className="cx-shortlink">
      <div className="cx-shortlink__label">Dein Kurzlink</div>
      {url && id && origin ? (
        <div className="cx-shortlink__row">
          <code>{url}</code>
          <button
            type="button"
            className="btn btn--style-secondary btn--size-small"
            onClick={async () => {
              await navigator.clipboard?.writeText(url)
              setCopied(true)
              setTimeout(() => setCopied(false), 1800)
            }}
          >
            {copied ? 'Kopiert ✓' : 'Kopieren'}
          </button>
        </div>
      ) : (
        <p className="cx-muted">Erscheint nach dem ersten Speichern.</p>
      )}
    </div>
  )
}

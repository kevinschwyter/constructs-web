'use client'
import { useFormFields } from '@payloadcms/ui'

/** Schnellaktionen in einer Anfrage: direkt per Mail antworten oder anrufen. */
export function InquiryActions() {
  const email = useFormFields(([f]) => f?.email?.value as string | undefined)
  const name = useFormFields(([f]) => f?.name?.value as string | undefined)
  const phone = useFormFields(([f]) => f?.phone?.value as string | undefined)
  if (!email) return null
  const first = (name || '').split(' ')[0]
  const subject = encodeURIComponent('Deine Anfrage bei CONSTRUCTS')
  const body = encodeURIComponent(`Hallo ${first}\n\nDanke für deine Anfrage.\n\n\nLiebe Grüsse\nCONSTRUCTS`)
  return (
    <div className="cx-actions">
      <a className="btn btn--style-primary btn--size-medium" href={`mailto:${email}?subject=${subject}&body=${body}`}>
        Per Mail antworten
      </a>
      {phone && (
        <a className="btn btn--style-secondary btn--size-medium" href={`tel:${phone.replace(/[^+\d]/g, '')}`}>
          Anrufen
        </a>
      )}
      <span className="cx-muted">Danach den Status nachführen.</span>
    </div>
  )
}

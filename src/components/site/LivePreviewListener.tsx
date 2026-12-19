'use client'
import { RefreshRouteOnSave } from '@payloadcms/live-preview-react'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

/**
 * Nur im Entwurfsmodus (Vorschau aus dem OS): lädt die Seite nach jedem Speichern neu
 * und zeigt unten links eine kleine «Vorschau»-Plakette mit Ausstieg.
 */
export function LivePreviewListener() {
  const router = useRouter()
  const pathname = usePathname()
  const [origin, setOrigin] = useState('')
  const [inFrame, setInFrame] = useState(true)
  useEffect(() => {
    setOrigin(window.location.origin)
    setInFrame(window.self !== window.top)
  }, [])
  if (!origin) return null
  return (
    <>
      <RefreshRouteOnSave refresh={() => router.refresh()} serverURL={origin} />
      {!inFrame && (
        <a
          href={`/preview/exit?path=${encodeURIComponent(pathname || '/')}`}
          style={{
            position: 'fixed',
            left: 12,
            bottom: 12,
            zIndex: 9999,
            padding: '8px 14px',
            borderRadius: 999,
            background: '#ffd400',
            color: '#000',
            font: '500 13px/1.2 system-ui, sans-serif',
            textDecoration: 'none',
            boxShadow: '0 4px 16px rgba(0,0,0,.4)',
          }}
        >
          Vorschau · Entwürfe sichtbar · Beenden ✕
        </a>
      )}
    </>
  )
}

'use client'
import { useEffect, useRef, useState } from 'react'

export function ShareButton({ title, url }: { title: string; url: string }) {
  const [done, setDone] = useState(false)
  const t = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(t.current), [])
  // Beide Texte liegen übereinander: Der Knopf ist immer so breit wie der längere, nichts rückt nach
  return (
    <button
      type="button"
      className="tool"
      onClick={async () => {
        try {
          if (navigator.share) await navigator.share({ title, url })
          else { await navigator.clipboard.writeText(url); setDone(true); clearTimeout(t.current); t.current = setTimeout(() => setDone(false), 2000) }
        } catch {}
      }}
    >
      <span className="swap"><span data-off={done || undefined}>Teilen</span><span data-off={!done || undefined} aria-hidden="true">Link kopiert</span></span>
      <span className="sr" role="status">{done ? 'Link kopiert' : ''}</span>
    </button>
  )
}

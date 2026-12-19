'use client'
import { useState } from 'react'

export function ShareButton({ title, url }: { title: string; url: string }) {
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      className="tool"
      onClick={async () => {
        try {
          if (navigator.share) await navigator.share({ title, url })
          else { await navigator.clipboard.writeText(url); setDone(true); setTimeout(() => setDone(false), 2000) }
        } catch {}
      }}
    >
      {done ? 'Link kopiert' : 'Teilen'}
    </button>
  )
}

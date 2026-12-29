'use client'
import { useEffect, useRef, type ReactNode } from 'react'

/** Flyer gross ansehen: natives <dialog> (Fokusfalle, Escape, Fokus zurück) mit Klick auf den Hintergrund zum Schliessen.
 * Bis das Original geladen ist, steht das schon sichtbare Bild als Platzhalter in der richtigen Grösse. */
export function FlyerZoom({ src, alt, width, height, children }: { src: string; alt: string; width?: number | null; height?: number | null; children: ReactNode }) {
  const dlg = useRef<HTMLDialogElement>(null)
  // Browser-Zurück bei offenem Flyer: Das <dialog> verschwindet ohne `close`, die Scrollsperre muss trotzdem weg
  useEffect(() => () => document.documentElement.classList.remove('dlg-open'), [])
  const open = (e: React.MouseEvent) => {
    const thumb = e.currentTarget.querySelector('img')?.currentSrc
    const big = dlg.current?.querySelector('img')
    if (thumb && big) big.style.backgroundImage = `url("${thumb}")`
    dlg.current?.showModal(); document.documentElement.classList.add('dlg-open')
  }
  const close = () => dlg.current?.close()
  return (
    <>
      <button type="button" className="fz-open" onClick={open} aria-haspopup="dialog">
        {children}
        <span className="fz-hint">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" /></svg>
          <span className="sr">Flyer vergrössern</span>
        </span>
      </button>
      <dialog ref={dlg} className="fz" aria-label="Flyer" onClose={() => document.documentElement.classList.remove('dlg-open')}
        onClick={(e) => { if (e.target === e.currentTarget) close() }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} loading="lazy" decoding="async" style={width && height ? ({ '--ar': width / height } as React.CSSProperties) : undefined} />
        <button type="button" className="btn fz-close" onClick={close} autoFocus>Schliessen</button>
      </dialog>
    </>
  )
}

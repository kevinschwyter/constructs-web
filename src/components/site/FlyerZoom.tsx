'use client'
import { useRef, type ReactNode } from 'react'

/** Flyer gross ansehen: natives <dialog> (Fokusfalle, Escape, Fokus zurück) mit Klick auf den Hintergrund zum Schliessen. */
export function FlyerZoom({ src, alt, children }: { src: string; alt: string; children: ReactNode }) {
  const dlg = useRef<HTMLDialogElement>(null)
  const open = () => { dlg.current?.showModal(); document.documentElement.classList.add('dlg-open') }
  const close = () => dlg.current?.close()
  return (
    <>
      <button type="button" className="fz-open" onClick={open} aria-haspopup="dialog">
        {children}
        <span className="fz-hint">Flyer vergrössern</span>
      </button>
      <dialog ref={dlg} className="fz" aria-label="Flyer" onClose={() => document.documentElement.classList.remove('dlg-open')}
        onClick={(e) => { if (e.target === e.currentTarget) close() }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} loading="lazy" decoding="async" />
        <button type="button" className="btn fz-close" onClick={close} autoFocus>Schliessen</button>
      </dialog>
    </>
  )
}

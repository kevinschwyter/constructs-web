'use client'
import { useEffect, useState, type ReactNode } from 'react'

/** Mobile: Ticket-Leiste unten, sobald der Haupt-Button aus dem Bild gescrollt ist. */
export function StickyCta({ children }: { children: ReactNode }) {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const t = document.getElementById('evp-cta')
    if (!t) return
    const io = new IntersectionObserver(([e]) => setShow(!e.isIntersecting && e.boundingClientRect.top < 0))
    io.observe(t)
    return () => io.disconnect()
  }, [])
  return <div className={`sticky-cta${show ? '' : ' hide'}`} inert={!show}>{children}</div>
}

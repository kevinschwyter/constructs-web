'use client'
import { useEffect, useState, type ReactNode } from 'react'

/**
 * Mobile Ticket-Leiste: erscheint nach ca. 60 % Viewport-Scroll, verschwindet, sobald die Ticket-Sektion
 * sichtbar ist oder das Newsletter-Formular im Footer ins Bild kommt (und bleibt darunter aus, bis ganz unten),
 * und nie gleichzeitig mit dem Cookie-Banner oder dem offenen Menü.
 */
export function StickyCta({ children }: { children: ReactNode }) {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const target = document.getElementById('evp-cta')
    const foot = () => document.querySelector('.site-footer .nl, .site-footer .form-ok') as HTMLElement | null // Formular nie verdecken
    const root = document.documentElement
    let ctaVisible = true
    const update = () => {
      const f = foot()
      const footVisible = !!f && f.getBoundingClientRect().top < innerHeight - 40
      const past = scrollY > innerHeight * 0.6
      const blocked = root.classList.contains('cc-open') || root.classList.contains('menu-open')
      setShow(past && !ctaVisible && !footVisible && !blocked)
    }
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.target === target) ctaVisible = e.isIntersecting })
      update()
    })
    if (target) io.observe(target)
    const mo = new MutationObserver(update)
    mo.observe(root, { attributes: true, attributeFilter: ['class'] })
    addEventListener('scroll', update, { passive: true })
    update()
    return () => { io.disconnect(); mo.disconnect(); removeEventListener('scroll', update) }
  }, [])
  return <div className={`sticky-cta${show ? ' on' : ''}`} inert={!show} aria-hidden={!show}>{children}</div>
}

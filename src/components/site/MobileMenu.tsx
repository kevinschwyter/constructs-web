'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import type { NavItem } from './Header'

/**
 * Mobile-Menü als modales Overlay: Fokusfalle, Escape, Fokus zurück zum Knopf, Hintergrund inert
 * und nicht scrollbar. Knopf-Text rollt von «Menü» zu «Schliessen», Grosslinks fahren gestaffelt ein.
 * Bleibt im DOM (CSS-Übergänge, jederzeit umkehrbar); zu ist es per `visibility` für Tab und Screenreader weg.
 */
export function MobileMenu({ items, cta }: { items: NavItem[]; cta: { label: string; href: string } | null }) {
  const [open, setOpen] = useState(false)
  const path = usePathname()
  const btn = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (panel.current) panel.current.dataset.now = '' // nach Seitenwechsel ohne Abgang schliessen
    setOpen(false)
  }, [path])
  useEffect(() => {
    if (!open) return
    const root = document.documentElement
    const bg = [document.getElementById('main'), document.querySelector('.site-footer'), document.querySelector('.skip'), document.querySelector('.site-header .mark')].filter(Boolean) as HTMLElement[]
    delete panel.current?.dataset.now
    root.classList.add('menu-open')
    bg.forEach((n) => n.setAttribute('inert', ''))
    const first = panel.current?.querySelector<HTMLElement>('a')
    requestAnimationFrame(() => first?.focus({ preventScroll: true }))
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); return }
      if (e.key !== 'Tab' || !panel.current) return
      const f = [btn.current!, ...panel.current.querySelectorAll<HTMLElement>('a')]
      const i = f.indexOf(document.activeElement as HTMLElement)
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus() }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus() }
    }
    const mq = matchMedia('(min-width: 861px)')
    const wide = () => mq.matches && setOpen(false)
    addEventListener('keydown', key); mq.addEventListener('change', wide)
    return () => {
      root.classList.remove('menu-open')
      bg.forEach((n) => n.removeAttribute('inert'))
      removeEventListener('keydown', key); mq.removeEventListener('change', wide)
    }
  }, [open])
  let n = 0
  return (
    <>
      <button ref={btn} className={`burger${open ? ' is-open' : ''}`} type="button" aria-expanded={open} aria-controls="mob" aria-label={open ? 'Menü schliessen' : 'Menü öffnen'} onClick={() => setOpen(!open)}>
        <span className="roll" aria-hidden="true"><span>Menü</span><span>Schliessen</span></span>
      </button>
      <div id="mob" ref={panel} className={`mob${open ? ' open' : ''}`} role="dialog" aria-modal="true" aria-label="Menü"
        onClick={(e) => { // Link auf die Seite, auf der man schon ist: der Pfad ändert sich nicht, also hier schliessen
          const a = (e.target as HTMLElement).closest('a')
          if (a && new URL(a.href).pathname === location.pathname) setOpen(false)
        }}>
        <nav aria-label="Mobile Navigation">
          <ul className="mob-list">
            {items.map((i) => {
              // Gruppe: Ist ein Unterpunkt nur die Übersicht (z. B. «Info» = /ueber-uns), wird der Grosslink dorthin
              // verlinkt und der Unterpunkt weggelassen. Sonst ist der Gruppenname reiner Titel. So gibt es kein Ziel doppelt.
              const overview = i.children.find((c) => c.href === i.href && /^(info|übersicht|alle)/i.test(c.label))
              const subs = i.children.filter((c) => c !== overview)
              const style = { '--d': `${40 + n++ * 35}ms` } as React.CSSProperties
              return (
                <li key={i.label} style={style}>
                  {!i.children.length || overview
                    ? <Link href={i.href} className="mob-big" aria-current={path === i.href ? 'page' : undefined}>{i.label}</Link>
                    : <span className="mob-big mob-group">{i.label}</span>}
                  {subs.length > 0 && (
                    <span className="mob-sub">
                      {subs.map((c) => <Link key={c.href} href={c.href} aria-current={path === c.href ? 'page' : undefined}>{c.label}</Link>)}
                    </span>
                  )}
                </li>
              )
            })}
          </ul>
          {cta && <div className="mob-foot" style={{ '--d': `${40 + n * 35}ms` } as React.CSSProperties}><Link className="btn btn-ink btn-lg mob-cta" href={cta.href}>{cta.label}</Link></div>}
        </nav>
      </div>
    </>
  )
}

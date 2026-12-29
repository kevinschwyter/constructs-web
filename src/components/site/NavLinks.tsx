'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import type { NavItem } from './Header'

/** Desktop-Navigation in der Pille. Untermenüs öffnen bei Hover und per Klick/Tastatur; Escape schliesst beides. */
export function NavLinks({ items }: { items: NavItem[] }) {
  const path = usePathname()
  const active = (h: string) => (h === '/' ? path === '/' : path === h.split('#')[0] || path.startsWith(h.split('#')[0] + '/'))
  const [open, setOpen] = useState<string | null>(null)
  // Mit der Maus geöffnet, aber geschlossen (Escape, Knopf, Wahl): bleibt zu, bis die Maus weggeht
  const [shut, setShut] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => { setOpen(null); setShut(true) }, [path])
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setShut(true) }
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  }, [])
  useEffect(() => {
    if (!open) return
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      const btn = root.current?.querySelector<HTMLButtonElement>(`[data-dd="${open}"]`)
      setOpen(null); btn?.focus()
    }
    const out = (e: PointerEvent) => { if (!(e.target as HTMLElement).closest('.dd')) setOpen(null) }
    addEventListener('keydown', key); addEventListener('pointerdown', out)
    return () => { removeEventListener('keydown', key); removeEventListener('pointerdown', out) }
  }, [open])
  return (
    <div className="pill-links" ref={root}>
      {items.map((i) =>
        i.children.length ? (
          <div className={`dd${open === i.label ? ' open' : ''}${shut ? ' shut' : ''}`} key={i.label}
            onPointerEnter={() => setShut(false)}
            onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpen((o) => (o === i.label ? null : o)) }}>
            <button type="button" data-dd={i.label} data-scramble aria-expanded={open === i.label} aria-controls={`dd-${i.label}`}
              className={i.children.some((c) => active(c.href)) ? 'on' : undefined}
              onClick={() => { setShut(open === i.label); setOpen(open === i.label ? null : i.label) }}>
              {i.label}
            </button>
            <div className="menu" id={`dd-${i.label}`}>
              {i.children.map((c) => (
                <Link key={c.href} href={c.href} aria-current={path === c.href ? 'page' : undefined}>{c.label}</Link>
              ))}
            </div>
          </div>
        ) : (
          <Link key={i.href} href={i.href} data-scramble aria-current={active(i.href) ? 'page' : undefined}>{i.label}</Link>
        ),
      )}
    </div>
  )
}

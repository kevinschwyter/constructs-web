'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

type Item = { label: string; href: string; children: { label: string; href: string }[] }

export function MobileMenu({ items, cta }: { items: Item[]; cta: { label: string; href: string } | null }) {
  const [open, setOpen] = useState(false)
  const path = usePathname()
  useEffect(() => setOpen(false), [path])
  useEffect(() => {
    document.documentElement.classList.toggle('menu-open', open)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [open])
  const flat = items.flatMap((i) => (i.children.length ? i.children : [i]))
  return (
    <>
      <button className="burger" type="button" aria-expanded={open} aria-controls="mob" onClick={() => setOpen(!open)}>
        {open ? 'Schliessen' : 'Menü'}
      </button>
      <nav id="mob" className={`mob${open ? ' open' : ''}`} aria-label="Mobile Navigation" hidden={!open}>
        {flat.map((i, n) => (
          <Link key={i.href} href={i.href} style={{ transitionDelay: `${n * 40}ms` }}>{i.label}</Link>
        ))}
        {cta && <a className="btn btn-ink mob-cta" href={cta.href}>{cta.label}</a>}
      </nav>
    </>
  )
}

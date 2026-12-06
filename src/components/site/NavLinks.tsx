'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

type Item = { label: string; href: string; children: { label: string; href: string }[] }

export function NavLinks({ items }: { items: Item[] }) {
  const path = usePathname()
  const active = (h: string) => (h === '/' ? path === '/' : path.startsWith(h))
  return (
    <>
      {items.map((i) =>
        i.children.length ? (
          <div className="dd" key={i.label}>
            <button type="button" aria-haspopup="true" aria-current={i.children.some((c) => active(c.href)) ? 'page' : undefined}>
              {i.label}
            </button>
            <div className="menu">
              {i.children.map((c) => (
                <Link key={c.href} href={c.href} aria-current={active(c.href) ? 'page' : undefined}>{c.label}</Link>
              ))}
            </div>
          </div>
        ) : (
          <Link key={i.href} href={i.href} aria-current={active(i.href) ? 'page' : undefined}>{i.label}</Link>
        ),
      )}
    </>
  )
}

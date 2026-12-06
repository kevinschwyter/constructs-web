'use client'
import { useEffect, useRef, type ReactNode } from 'react'

/** Desktop: Flyer des Events folgt dem Cursor über der Liste. */
export function FlyerHover({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null)
  const img = useRef<HTMLImageElement>(null)
  useEffect(() => {
    const el = root.current, im = img.current
    if (!el || !im || !matchMedia('(hover:hover) and (pointer:fine)').matches) return
    let x = 0, y = 0, cx = 0, cy = 0, raf = 0, shown = false
    const loop = () => {
      cx += (x - cx) * 0.18; cy += (y - cy) * 0.18
      im.style.transform = `translate3d(${cx}px,${cy}px,0) translate(-50%,-50%) rotate(${(x - cx) * 0.04}deg)`
      raf = requestAnimationFrame(loop)
    }
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      x = e.clientX - r.left; y = e.clientY - r.top
      const row = (e.target as HTMLElement).closest('[data-flyer]') as HTMLElement | null
      const src = row?.dataset.flyer
      if (src) {
        if (im.getAttribute('src') !== src) im.src = src
        if (!shown) { cx = x; cy = y; shown = true }
        im.classList.add('on')
      } else { im.classList.remove('on') }
    }
    const leave = () => { im.classList.remove('on'); shown = false }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave) }
  }, [])
  return (
    <div className="flyer-hover" ref={root}>
      {children}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={img} className="flyer-float" alt="" aria-hidden="true" />
    </div>
  )
}

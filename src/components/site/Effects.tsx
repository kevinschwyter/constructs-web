'use client'
import { useEffect } from 'react'

/** Smooth Scroll (Lenis) + eigener Cursor auf Desktop. Beides aus bei «Bewegung reduzieren». */
export function Effects() {
  useEffect(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    const fine = matchMedia('(hover:hover) and (pointer:fine)').matches
    let lenis: { raf: (t: number) => void; destroy: () => void } | null = null
    let raf = 0
    if (!reduce) {
      import('lenis').then(({ default: Lenis }) => {
        lenis = new Lenis({ lerp: 0.12, wheelMultiplier: 1 })
        const loop = (t: number) => { lenis?.raf(t); raf = requestAnimationFrame(loop) }
        raf = requestAnimationFrame(loop)
      })
    }
    // Cursor
    let cur: HTMLDivElement | null = null
    const cleanup: (() => void)[] = []
    if (fine && !reduce) {
      cur = document.createElement('div')
      cur.className = 'cursor'
      document.body.appendChild(cur)
      let x = -100, y = -100, cx = -100, cy = -100, craf = 0
      const move = (e: PointerEvent) => { x = e.clientX; y = e.clientY }
      const over = (e: PointerEvent) => {
        const t = e.target as HTMLElement
        cur!.classList.toggle('hot', !!t.closest('a,button,[role=button],label,input,textarea,select'))
        cur!.classList.toggle('view', !!t.closest('[data-flyer]'))
      }
      const loop = () => { cx += (x - cx) * 0.25; cy += (y - cy) * 0.25; cur!.style.transform = `translate3d(${cx}px,${cy}px,0)`; craf = requestAnimationFrame(loop) }
      addEventListener('pointermove', move, { passive: true })
      addEventListener('pointerover', over, { passive: true })
      craf = requestAnimationFrame(loop)
      document.documentElement.classList.add('has-cursor')
      cleanup.push(() => { cancelAnimationFrame(craf); removeEventListener('pointermove', move); removeEventListener('pointerover', over); cur?.remove(); document.documentElement.classList.remove('has-cursor') })
    }
    // Preloader nur beim ersten Besuch pro Sitzung
    try { sessionStorage.setItem('cx_seen', '1') } catch {}
    return () => { cancelAnimationFrame(raf); lenis?.destroy(); cleanup.forEach((f) => f()) }
  }, [])
  return null
}

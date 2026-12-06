'use client'
import { useEffect, useRef } from 'react'

/** Vertikales «UPCOMING»: Schriftgrösse passt sich der Höhe der Event-Liste an (Desktop). */
export function FitSide({ text, id }: { text: string; id: string }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    const h = ref.current
    const list = h?.parentElement?.querySelector('[data-fit-target] .list, [data-fit-target] .empty') as HTMLElement | null
    if (!h || !list) return
    const fit = () => {
      if (innerWidth <= 700) { h.style.fontSize = ''; return }
      h.style.fontSize = '100px'
      const k = list.offsetHeight / h.offsetHeight
      h.style.fontSize = Math.min(160, Math.max(56, 100 * k * 0.98)) + 'px'
    }
    const ro = new ResizeObserver(fit)
    ro.observe(list)
    document.fonts?.ready.then(fit)
    fit()
    return () => ro.disconnect()
  }, [])
  return <h2 className="side" id={id} ref={ref}>{text}</h2>
}

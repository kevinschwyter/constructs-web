'use client'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'

const SKIP = /^\/(go|os|api|forms)(\/|$)|\.ics$/

/**
 * Wenige, präzise Bewegungen, die auf Handlungen antworten. Alles aus bei «Bewegung reduzieren».
 * - Lenis: weiches Scrollen mit Maus/Trackpad (pausiert, solange ein modales Overlay offen ist); Touch scrollt nativ, dort wird Lenis gar nicht geladen
 * - Seitenübergang über die View Transitions API bei interner Navigation (nie beim ersten Laden)
 * - Text-Scramble bei Hover auf [data-scramble] (Navigation, Footer), Breite fix, Originaltext bleibt zugänglich
 */
export function Effects() {
  const router = useRouter()
  const path = usePathname()
  const pending = useRef<(() => void) | null>(null)

  // Seitenwechsel abgeschlossen: Übergang freigeben
  useEffect(() => {
    pending.current?.()
    pending.current = null
  }, [path])

  useEffect(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) return
    const cleanup: (() => void)[] = []

    // Lenis
    let lenis: { raf: (t: number) => void; destroy: () => void; stop: () => void; start: () => void } | null = null
    let raf = 0
    const root = document.documentElement
    const fine = matchMedia('(hover:hover) and (pointer:fine)').matches
    let gone = false
    const syncLock = () => (/(menu-open|dlg-open)/.test(root.className) ? lenis?.stop() : lenis?.start())
    if (fine) import('lenis').then(({ default: Lenis }) => {
      if (gone) return
      lenis = new Lenis({ lerp: 0.12, wheelMultiplier: 1, anchors: true, stopInertiaOnNavigate: true, prevent: (n: HTMLElement) => !!n.closest?.('.mob, dialog, .cc') })
      const loop = (t: number) => { lenis?.raf(t); raf = requestAnimationFrame(loop) }
      raf = requestAnimationFrame(loop)
      syncLock()
    })
    const mo = new MutationObserver(syncLock)
    mo.observe(root, { attributes: true, attributeFilter: ['class'] })
    cleanup.push(() => { gone = true; cancelAnimationFrame(raf); lenis?.destroy(); mo.disconnect() })

    // Seitenübergang
    const doc = document as Document & { startViewTransition?: (cb: () => Promise<void>) => { ready: Promise<void>; finished: Promise<void>; skipTransition: () => void } }
    if (doc.startViewTransition) {
      const onClick = (e: MouseEvent) => {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
        const a = (e.target as HTMLElement).closest?.('a')
        if (!a || !a.href || (a.target && a.target !== '_self') || a.hasAttribute('download')) return
        const url = new URL(a.href, location.href)
        if (url.origin !== location.origin || SKIP.test(url.pathname) || url.pathname === location.pathname) return
        e.preventDefault()
        const href = url.pathname + url.search + url.hash
        pending.current?.() // neuer Klick während eines Wechsels: der alte wartet nicht weiter
        let done = false
        const vt = doc.startViewTransition!(() => new Promise<void>((res) => {
          pending.current = () => { done = true; res() }
          router.push(href)
        }))
        // Während der Browser auf die neue Seite wartet, ist das Bild eingefroren: nach 600 ms ohne Übergang weiter
        setTimeout(() => { if (!done) vt.skipTransition() }, 600)
        // Abgebrochene Übergänge (schneller zweiter Klick) sind normal und kein Fehler
        vt.ready.catch(() => {})
        vt.finished.catch(() => {})
      }
      document.addEventListener('click', onClick, true)
      cleanup.push(() => document.removeEventListener('click', onClick, true))
    }

    // Text-Scramble (nur Maus)
    if (fine) {
      const busy = new WeakSet<HTMLElement>()
      const over = (e: PointerEvent) => {
        const el = (e.target as HTMLElement).closest?.('[data-scramble]') as HTMLElement | null
        // nur reine Textknoten: der Knoten bleibt derselbe (React behält seine Referenz)
        const node = el?.firstChild
        if (!el || busy.has(el) || el.childNodes.length !== 1 || !node || node.nodeType !== 3) return
        const txt = node.nodeValue || ''
        if (!txt.trim()) return
        busy.add(el)
        const pool = txt.replace(/\s/g, '')
        el.style.width = `${el.getBoundingClientRect().width}px`
        el.setAttribute('aria-label', txt)
        const t0 = performance.now(), dur = 260
        const step = (t: number) => {
          const p = Math.min(1, (t - t0) / dur)
          const keep = Math.floor(p * txt.length)
          node.nodeValue = txt.split('').map((ch, i) => (i < keep || ch === ' ' ? ch : pool[(Math.random() * pool.length) | 0])).join('')
          if (p < 1) requestAnimationFrame(step)
          else { node.nodeValue = txt; el.style.width = ''; el.removeAttribute('aria-label'); busy.delete(el) }
        }
        requestAnimationFrame(step)
      }
      addEventListener('pointerover', over, { passive: true })
      cleanup.push(() => removeEventListener('pointerover', over))
    }

    return () => cleanup.forEach((f) => f())
  }, [router])

  return null
}

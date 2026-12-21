/**
 * Ruft `cb` auf, sobald der Preloader (components/site/Preloader.tsx) durch ist, sofort, wenn keiner läuft.
 * Für Dinge, die sonst unsichtbar unter ihm erschienen (Cookie-Banner). Gibt eine Aufräumfunktion zurück.
 */
export function afterPreloader(cb: () => void): () => void {
  const pl = document.querySelector('.pl')
  const busy = pl?.getAnimations().some((a) => a.playState === 'running' && (a as CSSAnimation).animationName === 'plGone')
  if (!pl || !busy) {
    cb()
    return () => {}
  }
  let done = false
  const stop = () => {
    done = true
    pl.removeEventListener('animationend', onEnd)
    clearTimeout(t)
  }
  const onEnd = (e: Event) => {
    if ((e as AnimationEvent).animationName === 'plGone' && !done) { stop(); cb() }
  }
  pl.addEventListener('animationend', onEnd)
  // Sicherheitsnetz (z. B. Tab im Hintergrund: Animationen laufen dort nicht)
  const t = setTimeout(() => { if (!done) { stop(); cb() } }, 2500)
  return stop
}

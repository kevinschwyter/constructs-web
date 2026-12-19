'use client'
import { useEffect, useState } from 'react'

const parts = (ms: number) => {
  const m = Math.max(0, Math.floor(ms / 60000))
  return { d: Math.floor(m / 1440), h: Math.floor((m % 1440) / 60), m: m % 60 }
}

/**
 * Countdown zum Einlass (nur bei Events in weniger als 30 Tagen). Server rendert den Startwert,
 * der Client aktualisiert jede halbe Minute – kein «00»-Flackern, keine Live-Ansage für Screenreader.
 */
export function Countdown({ start, initial }: { start: string; initial: number }) {
  const [ms, setMs] = useState(initial)
  useEffect(() => {
    const t0 = Date.parse(start)
    const tick = () => setMs(t0 - Date.now())
    tick()
    const id = setInterval(tick, 30000)
    return () => clearInterval(id)
  }, [start])
  if (ms <= 0) return null
  const p = parts(ms)
  const cells: [number, string][] = [[p.d, p.d === 1 ? 'Tag' : 'Tage'], [p.h, 'Std.'], [p.m, 'Min.']]
  return (
    <div className="cd" role="timer" aria-live="off" aria-label={`Noch ${p.d} Tage, ${p.h} Stunden und ${p.m} Minuten bis Einlass`}>
      {cells.map(([n, l]) => (
        <span className="cd-c" key={l} aria-hidden="true"><b>{String(n).padStart(2, '0')}</b><small>{l}</small></span>
      ))}
    </div>
  )
}

import { Mark } from './Mark'

/**
 * Gestaltetes Plakat, solange kein Flyer hochgeladen ist: Label-Name als Outline-Typo, Datum, Zeichen.
 * Wirkt wie ein Teil des Designs statt wie ein fehlendes Bild. Rein dekorativ (Infos stehen daneben im Text).
 */
export function FlyerArt({ word, date }: { word: string; date?: string }) {
  // Mehrteilige Namen Wort für Wort stapeln; Schriftgrösse nach dem längsten Wort, damit nichts abgeschnitten wird
  const parts = word.toUpperCase().split(/\s+/).filter(Boolean)
  const lines = Array.from({ length: 4 }, (_, i) => parts[i % parts.length])
  const longest = Math.max(...parts.map((p) => p.length), 4)
  return (
    <div className="fart" aria-hidden="true" style={{ '--fs': `${Math.min(26, 148 / longest)}cqw` } as React.CSSProperties}>
      <div className="fart-words">
        {lines.map((l, i) => <span key={i} className={i === 1 ? 'fart-solid' : undefined}>{l}</span>)}
      </div>
      {date && <span className="fart-date">{date}</span>}
      <Mark className="fart-mark" />
    </div>
  )
}

import { CHROME_STOPS, LOGO_PATH } from '../../lib/logo'

/**
 * Entscheidet vor dem ersten Bild (Inline-Skript im <head>), ob der Preloader läuft. Ohne Speicher im Browser:
 * - aus bei Neuladen, Vor/Zurück (z. B. vom Ticketanbieter zurück), Ankunft von einer eigenen Seite (Link aus dem OS,
 *   neuer Tab, Formular-Weiterleitung), in einem iframe (Live-Vorschau im OS) und auf den Newsletter-Statusseiten
 * - Startseite: Zeichen sitzt deckungsgleich auf dem Hero-Zeichen und wird zu ihm (Klasse pl-home)
 * Navigation innerhalb der Seite lädt nichts neu: Das Skript läuft nicht nochmals, die Animation ist längst durch.
 */
export const PRELOADER_SCRIPT =
  "(function(){var d=document.documentElement,c='pl-off';try{var l=location,n=performance.getEntriesByType('navigation')[0],t=n&&n.type,r=document.referrer;" +
  "if(!(t==='reload'||t==='back_forward'||(r&&new URL(r).origin===l.origin)||window.top!==window.self||/^\\/newsletter\\/./.test(l.pathname)))c=l.pathname==='/'?'pl-home':'pl-on'}catch(e){}d.classList.add(c)})()"

function Drawn({ id }: { id: string }) {
  return (
    <>
      <svg viewBox="0 0 100 100" focusable="false">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0.35" y2="1">
            {CHROME_STOPS.map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}
          </linearGradient>
        </defs>
        <path d={LOGO_PATH} pathLength={1} fill={`url(#${id})`} />
      </svg>
      <span className="pl-word">CONSTRUCTS</span>
    </>
  )
}

/**
 * Ein Moment beim ersten Laden: Das Zeichen wird als Linie gezeichnet, füllt sich mit Chrom, darunter erscheint
 * die Wortmarke; dann öffnet sich die Seite nach oben. Reines CSS (styles.css, Abschnitt «Preloader»), 1,25 s.
 * Der Inhalt darunter wird ganz normal gemalt (kein Verstecken, kein Warten), die Ebene fängt keine Klicks und keinen Fokus.
 * Steht im Layout direkt am Anfang von <body>, damit der Vorhang vor allem anderen da ist.
 */
export function Preloader() {
  return (
    <div className="pl" aria-hidden="true">
      <div className="pl-mark"><Drawn id="cx-pl-chrome" /></div>
    </div>
  )
}

/**
 * Startseite: dasselbe Zeichen, deckungsgleich auf dem Hero-Zeichen (Anchor Positioning auf .stage-fallback).
 * Steht im HTML direkt nach dem Hero, damit sein Anker beim ersten Bild schon da ist (sonst springt es).
 * Ersetzt dort das zentrierte Zeichen aus <Preloader/>; ohne JS oder ohne Anchor Positioning bleibt jenes.
 */
export function PreloaderHero() {
  return (
    <div className="pl-hero" aria-hidden="true"><Drawn id="cx-plh-chrome" /></div>
  )
}

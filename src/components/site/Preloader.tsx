import { LOGO_PATH } from '../../lib/logo'

/** Ein orchestrierter Moment beim ersten Laden: Zeichen wird gezeichnet, dann öffnet sich die Seite. Reines CSS. */
export function Preloader() {
  return (
    <div className="preloader" aria-hidden="true">
      <svg viewBox="0 0 100 100"><path d={LOGO_PATH} pathLength={1} /></svg>
      <span className="pl-word">CONSTRUCTS</span>
    </div>
  )
}

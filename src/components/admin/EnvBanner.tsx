import React from 'react'

/**
 * Hinweis auf der Testversion (Render, Gratis-Plan): Datenbank und Uploads sind dort flüchtig.
 * Erscheint nur, wenn EPHEMERAL_DATA=1 gesetzt ist (render.yaml), nie auf der echten Seite.
 */
export function EnvBanner() {
  if (process.env.EPHEMERAL_DATA !== '1') return null
  return (
    <div className="cx-envbanner" role="status">
      <strong>Testversion:</strong> Änderungen und hochgeladene Bilder werden bei jedem Update und nach 15 Minuten ohne Besuch zurückgesetzt. Nur zum Ausprobieren, nichts Wichtiges hier pflegen.
    </div>
  )
}

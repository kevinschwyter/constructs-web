import { draftMode, headers } from 'next/headers'
import { cache } from 'react'
import { payloadClient } from './payload'

/**
 * Entwürfe nur für eingeloggte OS-Benutzer zeigen (Sicherheitsprüfung T5).
 * Der Next-Entwurfsmodus (Cookie von /preview) allein reicht nicht: Er bleibt nach dem Logout aktiv.
 * Die Login-Prüfung läuft nur, wenn der Entwurfsmodus an ist. Normale Besucher (und der Build)
 * erreichen `headers()` nie, die Seiten bleiben statisch vorgerendert.
 */
export const isDraft = cache(async (): Promise<boolean> => {
  const { isEnabled } = await draftMode()
  if (!isEnabled) return false
  try {
    const { user } = await (await payloadClient()).auth({ headers: await headers() })
    return Boolean(user)
  } catch {
    return false
  }
})

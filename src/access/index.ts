import type { Access, FieldAccess } from 'payload'

export const loggedIn: Access = ({ req }) => Boolean(req.user)
export const isAdmin: Access = ({ req }) => req.user?.role === 'admin'
export const isAdminField: FieldAccess = ({ req }) => req.user?.role === 'admin'
/** Feld nur für eingeloggte Benutzer lesbar (z. B. Klickzahlen). Die Webseite liest über die Local API und ist davon nicht betroffen. */
export const loggedInField: FieldAccess = ({ req }) => Boolean(req.user)
export const anyone: Access = () => true
/** Öffentlich nur veröffentlichte Einträge, eingeloggt alles. */
export const publishedOrLoggedIn: Access = ({ req }) => {
  if (req.user) return true
  return { _status: { equals: 'published' } }
}

/**
 * Link-Validierung für alle Felder, die als href auf der Seite landen.
 * Erlaubt: https://…, http://…, mailto:, tel:, interne Pfade (/events, /go/…, #anker).
 * Verboten: javascript:, data:, vbscript:, protokoll-relative //host, Steuerzeichen.
 */
export function isSafeHref(value: unknown): boolean {
  if (typeof value !== 'string') return false
  const v = value.trim()
  if (!v) return false
  if (/[\u0000-\u001f\u007f\\]/.test(v)) return false
  if (v.startsWith('#')) return true
  if (v.startsWith('/')) return !v.startsWith('//')
  if (/^(mailto|tel):/i.test(v)) return true
  if (!/^https?:\/\//i.test(v)) return false
  try {
    const u = new URL(v)
    return (u.protocol === 'https:' || u.protocol === 'http:') && Boolean(u.hostname)
  } catch {
    return false
  }
}

const HREF_MSG = 'Bitte einen gültigen Link eingeben: https://…, mailto:…, tel:… oder einen internen Pfad wie /events.'
const URL_MSG = 'Bitte eine vollständige Adresse mit https:// eingeben.'

type ValidateOpts = { required?: boolean }
const empty = (v: unknown) => v == null || (typeof v === 'string' && v.trim() === '')

/** Validator für Link-Felder (leer erlaubt, ausser das Feld ist `required`). */
export const validateHref = (value: unknown, opts?: ValidateOpts): true | string => {
  if (empty(value)) return opts?.required ? 'Dieses Feld ist erforderlich.' : true
  return isSafeHref(value) ? true : HREF_MSG
}

/** Validator für externe Adressen (nur http/https), z. B. Ticket-URLs. */
export const validateHttpUrl = (value: unknown, opts?: ValidateOpts): true | string => {
  if (empty(value)) return opts?.required ? 'Dieses Feld ist erforderlich.' : true
  return isSafeHref(value) && /^https?:\/\//i.test(String(value).trim()) ? true : URL_MSG
}

/** Validator für Tracking-IDs: nur das erwartete Format, damit nichts anderes in Skript-URLs landet. */
export const validatePattern = (re: RegExp, example: string) => (value: unknown): true | string =>
  empty(value) || (typeof value === 'string' && re.test(value.trim())) ? true : `Ungültiges Format. Beispiel: ${example}`

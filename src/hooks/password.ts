import { APIError, type CollectionBeforeOperationHook } from 'payload'

const MIN = 12
const MAX = 256
const COMMON = ['passwort', 'password', 'constructs', '123456', 'qwertz', 'qwerty', 'zuerich', 'zürich', 'admin']

/** Gibt einen Fehlertext zurück oder null, wenn das Passwort genügt. */
export function passwordProblem(pw: string, email?: string | null): string | null {
  if (pw.length < MIN) return `Das Passwort braucht mindestens ${MIN} Zeichen.`
  if (pw.length > MAX) return `Das Passwort darf höchstens ${MAX} Zeichen haben.`
  const low = pw.toLowerCase()
  if (new Set(low).size < 5) return 'Das Passwort ist zu einfach (zu wenige verschiedene Zeichen).'
  if (email && low.includes(email.toLowerCase().split('@')[0])) return 'Das Passwort darf die E-Mail-Adresse nicht enthalten.'
  if (COMMON.some((w) => low.replace(/[^a-zäöü]/g, '') === w)) return 'Das Passwort ist zu leicht zu erraten.'
  return null
}

/**
 * Passwort-Regeln für das OS (Erstellen, Ändern, Zurücksetzen über die API/das OS).
 * Das Seed-Skript (Local API) ist ausgenommen, damit Builds nicht an einem Env-Wert scheitern.
 */
export const enforcePasswordPolicy: CollectionBeforeOperationHook = ({ args, operation, req }) => {
  if (req.payloadAPI === 'local') return args
  if (operation !== 'create' && operation !== 'update' && operation !== 'resetPassword') return args
  const data = (args as { data?: { password?: unknown; email?: unknown } }).data
  const pw = data?.password
  if (pw === undefined || pw === null || pw === '') return args
  const problem = passwordProblem(String(pw), typeof data?.email === 'string' ? data.email : req.user?.email)
  if (problem) throw new APIError(problem, 400, undefined, true)
  return args
}

import crypto from 'crypto'

/** Ist ein SMTP-Server eingerichtet? Ohne SMTP verschickt Payload nichts (nur Log), deshalb vorher prüfen. */
export const smtpReady = () => Boolean(process.env.SMTP_HOST)

const num = (v: string | undefined, def: number, min: number, max: number) => {
  const n = Number(v)
  return Number.isFinite(n) && v !== undefined && v !== '' ? Math.min(max, Math.max(min, n)) : def
}

/**
 * Drosselung für den Versand. Standard: 20 Mails pro Paket, 60 s Pause dazwischen
 * (≈ 1200 Mails pro Stunde). Das ist bewusst vorsichtig für einen normalen
 * Postfach-SMTP wie Infomaniak; bei einem Versanddienst mit höheren Limits über Env erhöhen.
 */
export const sendConfig = () => ({
  batchSize: num(process.env.NEWSLETTER_BATCH_SIZE, 20, 1, 500),
  batchPauseMs: num(process.env.NEWSLETTER_BATCH_PAUSE_SECONDS, 60, 0, 3600) * 1000,
  mailGapMs: num(process.env.NEWSLETTER_MAIL_GAP_MS, 250, 0, 60_000),
  /** Wartezeit nach einem temporären Fehler (wird pro Fehler länger, nach 3 Fehlern Pause). */
  retryMs: num(process.env.NEWSLETTER_RETRY_SECONDS, 30, 0, 3600) * 1000,
})

/** Absender für alle Newsletter-Mails. */
export const fromAddress = () => ({ name: 'CONSTRUCTS', address: process.env.SMTP_FROM || 'info@constructs.ch' })
export const replyTo = () => process.env.NEWSLETTER_REPLY_TO || process.env.SMTP_FROM || 'info@constructs.ch'

/** Zufälliges, nicht erratbares Token (256 Bit, URL-sicher). */
export const newToken = () => crypto.randomBytes(32).toString('base64url')
/** In der DB liegt nur der Hash des Bestätigungstokens (ein DB-Leck verrät keine gültigen Links). */
export const hashToken = (t: string) => crypto.createHash('sha256').update(t).digest('hex')
export const isToken = (t: unknown): t is string => typeof t === 'string' && /^[A-Za-z0-9_-]{43}$/.test(t)

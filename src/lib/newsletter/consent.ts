/**
 * Einwilligungstext für den CONSTRUCTS Newsletter (Vorgabe Recht, 19.12.2026).
 * Einzige Quelle: Formular (Anzeige) und Server (Nachweis pro Anmeldung) nutzen diese Konstanten.
 * Text ändern = CONSENT_VERSION erhöhen; bestehende Einträge behalten ihren alten Wortlaut.
 * Diese Datei läuft auch im Browser (keine Node-Importe).
 */
export const CONSENT_VERSION = '2026-12-19'

/** Teile des Texts, damit das Formular «Datenschutzerklärung» verlinken kann. */
export const CONSENT_PARTS = {
  before: 'Ja, ich will die Event-News von CONSTRUCTS per E-Mail (Line-ups, Vorverkauf, Events von Impact Rave und Mode17). Abmelden kann ich mich jederzeit über den Link in jedem Mail. Mehr in der ',
  link: 'Datenschutzerklärung',
  after: '.',
}

export const CONSENT_TEXT = CONSENT_PARTS.before + CONSENT_PARTS.link + CONSENT_PARTS.after

/** Gültigkeit des Bestätigungslinks (Double-Opt-in): 7 Tage. */
export const CONFIRM_DAYS = 7
/** Unbestätigte Anmeldungen werden nach 30 Tagen automatisch gelöscht. */
export const PENDING_KEEP_DAYS = 30

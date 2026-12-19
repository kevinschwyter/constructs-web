/**
 * Kleine Helfer für die OS-Konfiguration.
 */

/** Vorschau-Adresse: /preview schaltet für eingeloggte Benutzer den Entwurfsmodus ein und leitet dann weiter. Relativ, damit sie auf jeder Domain funktioniert. */
export const previewPath = (path: string) => `/preview?path=${encodeURIComponent(path)}`

/**
 * Beschriftung für Zeilen in Listen-Feldern (Arrays): zeigt den Inhalt der genannten Felder
 * statt «Element 01». fallback = Text, solange die Zeile noch leer ist.
 */
export const rowLabel = (fields: string[], fallback: string) => ({
  path: '@/components/admin/RowLabel#RowLabel',
  clientProps: { fields, fallback },
})

/** Nur Pfade dieser Seite zulassen (kein Weiterleiten auf fremde Domains). */
export const safePath = (raw: string | null) => {
  const p = raw || '/'
  // keine //host-, Backslash- oder Steuerzeichen-Tricks (Browser entfernen Tabs/Zeilenumbrüche aus URLs)
  return p.startsWith('/') && !/^\/[\/\\]/.test(p) && !/[\u0000-\u001f\\]/.test(p) ? p : '/'
}

/**
 * Upload-Grenze für Bilder und Videos im OS (eine Stelle für Payload, Media-Hook, Proxy und Hinweistext).
 * Bewusst 25 MB: Next puffert den Anfrage-Body im Proxy bis zur Grenze in `next.config.ts`
 * (`experimental.proxyClientMaxBodySize`), grössere Grenzen kosten Speicher (Render Free: 512 MB).
 * Wer die Zahl ändert, muss `proxyClientMaxBodySize` in `next.config.ts` mitziehen (Datei + 1 MB Reserve).
 */
export const UPLOAD_MAX_MB = 25
/** Datei: 25 MB (dezimal, wie Betriebssysteme Dateigrössen anzeigen) */
export const UPLOAD_MAX_BYTES = UPLOAD_MAX_MB * 1_000_000
/** Ganze Anfrage (Datei + Formularfelder): 1 MB Reserve, muss zu `proxyClientMaxBodySize: '26mb'` passen */
export const UPLOAD_REQUEST_MAX_BYTES = (UPLOAD_MAX_MB + 1) * 1024 * 1024
export const UPLOAD_TOO_BIG = `Die Datei ist zu gross. Maximal ${UPLOAD_MAX_MB} MB, Bilder am besten unter 10 MB.`

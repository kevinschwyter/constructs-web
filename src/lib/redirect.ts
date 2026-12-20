/**
 * Weiterleitung auf einen Pfad der eigenen Seite mit relativem `Location`-Header.
 * Nicht `new URL(pfad, req.url)`: Mit `next start -H 0.0.0.0` (Render, `npm run start:test`) enthält
 * `req.url` die Bind-Adresse (http://0.0.0.0:10000/…) statt der echten Domain. Die Weiterleitung
 * zeigte dann ins Leere und der Browser blockierte Formular-POSTs (CSP `form-action 'self'`).
 * Relative Ziele löst der Browser gegen die aufgerufene Adresse auf (RFC 9110, Abschnitt 10.2.2).
 */
export function redirectTo(path: string, status: 302 | 303 | 307 | 308 = 302): Response {
  if (!path.startsWith('/') || path.startsWith('//')) path = '/'
  return new Response(null, { status, headers: { Location: path } })
}

/** Weiterleitung auf eine externe Adresse (http/https), z. B. Ticketshop. */
export function redirectExternal(url: string, status: 302 | 307 = 302): Response {
  return new Response(null, { status, headers: { Location: url } })
}

# CONSTRUCTS Webseite + OS

Webseite der CONSTRUCTS GmbH (Eventagentur Zürich: Raves, Clubnächte, Brand Experiences) mit eigenem CMS «CONSTRUCTS OS». Sprache mit Kevin: Deutsch. Alle Texte auf der Seite: Deutsch (de-CH, «ss» statt «ß»).

## Firma
- CONSTRUCTS GmbH, Altbadstrasse 3, 8725 Ernetschwil; Sitz Gommiswald SG; UID CHE-434.190.171; HR Kanton St. Gallen
- Gesellschafter: Kevin Schwyter, Loris Soldato, David Hahn. Kontakt: info@constructs.ch
- Domain constructs.ch (leitet aktuell noch auf Instagram)
- Labels: **nur Impact Rave und Mode17** (Sidequest und Students.zh wurden entfernt, alte URLs leiten auf /events). Tickets meist über Eventfrog.

## Stack
- Next.js 16 (App Router, `src/proxy.ts` statt middleware) + React 19
- Payload CMS 3 als Admin unter `/os` (German i18n). Route-Gruppen `src/app/(frontend)` und `src/app/(payload)`
- DB: SQLite (`constructs.db`, via `@payloadcms/db-sqlite`); Postgres, wenn `DATABASE_URI` mit `postgres` beginnt
- Medien: `media/` (Upload benennt Datei nach Alt-Text, erzeugt WebP-Grössen); keine SVG-Uploads (XSS)
- Mail: nodemailer, nur wenn `SMTP_HOST` gesetzt
- Inhalte und Startdaten: `scripts/seed.ts` + `seed/` (Bilder, Rechtstexte als Markdown)

## Befehle
```
npm install
cp .env.example .env        # PAYLOAD_SECRET setzen
npm run seed                # legt DB + Admin an (SEED_ADMIN_PASSWORD, sonst zufällig, wird ausgegeben); --force überschreibt
npm run dev                 # http://localhost:3000, OS unter /os
npm run build && npm start  # Produktion
npm run generate:types      # nach Änderungen an Collections/Globals
npm run generate:importmap  # nach neuen Admin-Komponenten
npx tsc --noEmit            # Typecheck
```
Seed läuft mit `NODE_ENV=development`, damit Payload das Schema anlegt. **Der Build braucht eine befüllte DB** (Seiten werden vorgerendert), also immer `seed` vor `build` bei leerer DB.

## Design
- Ausgangsdesign: Artefakt https://claude.ai/artifact/J2f3VSCUwC2rkbTLz1h7X1. Schwarz, Grain, Chrom-3D-Logo (three.js, verzögert geladen), Nav-Pill.
- Schrift Kanit (lokal, `src/fonts`): Titel 600 SemiBold, Text 200/300 ExtraLight/Light.
- Referenzen: 40 % untzig.ch (Event-Liste, Ticket-Buttons, Newsletter, Archiv), 30 % flightmode.ch (Effekte), 30 % teletech.events (Corner-Brackets, Glitch).
- Design-System in `src/app/(frontend)/styles.css`. Mobile zuerst prüfen. Ziel: Lighthouse Mobile ≥ 95, Rest 100.

## Funktionen, die nicht kaputtgehen dürfen
- Ticket-CTA mit Status (`src/lib/tickets.ts`), Ticket-Klickzähler `/go/t/<event>/<i>`, Smart Links `/go/<slug>`, `.ics`-Kalender
- **Ein** Newsletter (keine Auswahl nach Label), Double-Opt-in, `/forms/newsletter`; Kontaktformular `/forms/contact`
- SEO/GEO: JSON-LD (`src/lib/schema.ts`), `sitemap.ts`, `robots.ts` (NOINDEX=1 sperrt alles), `llms.txt`
- Cookie-Banner nur wenn eine Tracking-ID gesetzt ist; Tracker laden erst nach Opt-in (Consent Mode v2)
- Rechtstexte sind Entwürfe, bis im OS «Rechtstexte geprüft» angehakt ist

## Testversion auf Render
- Blueprint `render.yaml`, Dienst `constructs-test-3ali` (https://constructs-test-3ali.onrender.com), Gratis-Plan, autoDeploy bei jedem Push auf `main`
- Build: `npm ci && npm run seed && npm run build`; Start: `npm run start:test`; Health-Check `/healthz`
- Env-Variablen in Render: `PAYLOAD_SECRET`, `RATE_SALT`, `NOINDEX=1`, `SITE_PASSWORD` (Basic-Auth), `SEED_ADMIN_PASSWORD`, optional `DEBUG_REQUESTS=1`. Passwörter stehen nur in Render, nicht im Repo.
- `NEXT_PUBLIC_SERVER_URL` kommt automatisch aus `RENDER_EXTERNAL_URL`
- **DB und Uploads sind flüchtig**: Jeder Deploy und jeder Schlaf (15 Min. ohne Besucher) setzt auf die Seed-Daten zurück. Inhalte, die Kevin behalten will, deshalb immer in `scripts/seed.ts` übernehmen (z. B. Teamnamen).
- Ausnahmen vom Passwortschutz in `src/proxy.ts`: `/healthz` und `/api/media/file/` (der Next-Bildoptimierer lädt Bilder intern ohne Passwort). Neue interne Fetches ebenfalls prüfen.
- Render-MCP lokal mit `/mcp` verbinden, um Deploys und Logs zu prüfen. `*.onrender.com` ist aus Cloud-Sessions nicht erreichbar.
- Commit nur mit Doku-Änderungen: `[skip render]` in die Commit-Nachricht, damit kein Deploy startet.

## Arbeitsweise
1. Vor jedem Push: `npx tsc --noEmit` und `npm run build`. Bei Änderungen an Seed oder Schema mit leerer DB testen (`constructs.db*` und `media/` weg, `seed`, `build`, `start`).
2. Mit gesetztem `SITE_PASSWORD` testen, ob Seiten 401 ohne und 200 mit Passwort liefern und Bilder laden.
3. Nach dem Push den Render-Deploy prüfen (Status live, Logs), erst dann Kevin melden.
4. Keine Deploys auf andere Hosts, keine Konten, keine kostenpflichtigen Dienste ohne Kevins Okay. Keine Secrets committen.

## Offene Punkte
- Rechtstexte von Fachperson prüfen lassen; Hosting-Anbieter in der Datenschutzerklärung eintragen (`[HOSTING-ANBIETER EINTRAGEN]`)
- Hosting-Entscheid für die echte Seite (Vorschlag: Infomaniak Node.js, CH, dauerhafte DB und Uploads), dann Domain, SSL, Backups (`npm run backup`)
- GA4, Meta-/TikTok-Pixel, Google Search Console (Code im OS, Sitemap einreichen), Google Business Profile
- SMTP-Zugang für Mails
- Content-Security-Policy ausbauen (Basis-CSP in next.config.ts vorhanden; script-src/img-src fehlen noch)
- Strix-Scan (Security) durchführen
- Alter Doppel-Dienst `constructs-test` auf Render: nur nach Kevins Okay löschen
- Flyer, Impact-Rave-Ticketlink, Mode17-Eventfrog-Link und Venue-Adressen (MÄX, Tram Depot) prüfen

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
- Deploys und Logs über den Render-MCP prüfen (in Cloud-Sessions als Connector vorhanden, lokal mit `/mcp` verbinden). Er zeigt nur die Namen der Env-Variablen, nie die Werte: Passwörter liest Kevin selbst im Render-Dashboard unter «Environment» ab. `*.onrender.com` ist aus Cloud-Sessions nicht erreichbar.
- Logins Testversion: Passwortschutz mit beliebigem Benutzer und `SITE_PASSWORD`; OS unter `/os` mit `info@constructs.ch` und `SEED_ADMIN_PASSWORD`.
- Commit nur mit Doku-Änderungen: `[skip render]` in die Commit-Nachricht, damit kein Deploy startet.

## Arbeitsweise
1. Vor jedem Push: `npx tsc --noEmit` und `npm run build`. Bei Änderungen an Seed oder Schema mit leerer DB testen (`constructs.db*` und `media/` weg, `seed`, `build`, `start`).
2. Mit gesetztem `SITE_PASSWORD` testen, ob Seiten 401 ohne und 200 mit Passwort liefern und Bilder laden.
3. Nach dem Push den Render-Deploy prüfen (Status live, Logs), erst dann Kevin melden.
4. Keine Deploys auf andere Hosts, keine Konten, keine kostenpflichtigen Dienste ohne Kevins Okay. Keine Secrets committen.

## Zusammenarbeit (Kevins Vorgabe vom 19.12.2026)
- **Die Hauptsitzung koordiniert, Unteragenten arbeiten.** Design, Code, Sicherheit und Recht gehen an Unteragenten; die Hauptsitzung plant, verteilt, prüft und meldet. Routine (Suchen, Lesen) an günstigere Modelle geben. Kleinstaufgaben (ein Befehl, eine Zeile Doku) darf die Hauptsitzung direkt erledigen.
- **Jedes Ergebnis wird ein zweites Mal geprüft**, bevor es an Kevin geht: ein zweiter Unteragent oder ein echter Test (Build, Browser-Screenshot mobil und Desktop, Lighthouse).
- **Skills von GitHub** nur nach Prüfung einsetzen (Quelle, Inhalt, kein fremder Code ungelesen ausführen) und Kevin sagen, welche genutzt werden.
- Kevin will wenig Rückfragen: selbständig arbeiten, echte Entscheide gesammelt vorlegen. Ehrlich sagen, was geprüft ist und was nicht.

## Qualitätsziele
- **UI/UX auf dem Niveau von Apple, YouTube, Gmail:** jede Interaktion flüssig und durchdacht (Overlays, Menüs, Fokus, Tastatur, Touch, Ladezustände, `prefers-reduced-motion`), barrierefrei, mobil zuerst. Keine doppelten Elemente oder Inhalte auf der Seite. Weitere ästhetische Effekte sind erwünscht, solange Lighthouse hält.
- **Sicherheit:** alle bekannten Schwachstellenklassen systematisch prüfen und schliessen (OWASP Top 10, Abhängigkeiten, Header/CSP, Formulare, Uploads, Auth im OS, Hosting-Konfiguration). «Unhackbar» lässt sich nicht garantieren; Ziel ist Stand der Technik, belegt durch Audit und Strix-Scan, und danach laufende Updates.
- **Recht:** AGB, Impressum, Datenschutzerklärung und Cookie-Einstellungen mehrfach gegen Schweizer Recht abgleichen (OR, ZGB, DSG/DSV, UWG, FMG, PBV; wo EU-Besucher betroffen sind auch DSGVO), mit Quellenangabe pro Klausel. Quellen für die Recherche: zgbor.ch (von Kevin vorgegeben, ZGB und OR) und fedlex.admin.ch (amtliche Fassung, massgebend bei Abweichungen; auch für DSG, UWG und die übrigen Erlasse). Beide Seiten sind nur in der Cloud-Umgebung «constructs-web» erreichbar, neue Sitzungen deshalb dort starten. Die Texte bleiben Entwürfe, bis eine Fachperson sie freigegeben hat.

## Offene Punkte
- Rechtstexte von Fachperson prüfen lassen; Hosting-Anbieter in der Datenschutzerklärung eintragen (`[HOSTING-ANBIETER EINTRAGEN]`)
- Hosting-Entscheid für die echte Seite (Vorschlag: Infomaniak Node.js, CH, dauerhafte DB und Uploads), dann Domain, SSL, Backups (`npm run backup`). Kevin klärt mit seinem Vater, ob Hoststar in Frage kommt: Das normale Webhosting dort nennt kein Node.js (unbestätigt, beim Support nachfragen), ein virtueller Server ginge, braucht aber Betreuung. Die Seite braucht einen dauerhaft laufenden Node.js-Prozess und dauerhaften Speicher für `constructs.db` und `media/`.
- GA4, Meta-/TikTok-Pixel, Google Search Console (Code im OS, Sitemap einreichen), Google Business Profile
- SMTP-Zugang für Mails
- Content-Security-Policy ausbauen (Basis-CSP in next.config.ts vorhanden; script-src/img-src fehlen noch)
- Strix-Scan (Security) durchführen
- Alter Doppel-Dienst `constructs-test` auf Render: nur nach Kevins Okay löschen
- Flyer, Impact-Rave-Ticketlink, Mode17-Eventfrog-Link und Venue-Adressen (MÄX, Tram Depot) prüfen

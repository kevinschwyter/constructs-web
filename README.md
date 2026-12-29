# CONSTRUCTS – Webseite & CONSTRUCTS OS

Webseite der CONSTRUCTS GmbH mit eingebautem Redaktionssystem («CONSTRUCTS OS»).

- **Frontend:** Next.js 16 (App Router), Kanit lokal eingebunden, 3D-Chrom-Logo (three.js), Smooth Scroll (Lenis)
- **Backend / OS:** Payload CMS 3 unter `/os` (deutsch), Datenbank SQLite (eine Datei) oder Postgres
- **Inhalte im OS:** Events (mit Ticket-Links, Status, Line-up, Flyer), Labels (eigene Landingpages), Locations, Seiten & Landingpages (Baukasten), Projekte, Team, Partner, Medien, Smart Links, Anfragen, Newsletter, Einstellungen

## Lokal starten

```bash
npm install
cp .env.example .env        # PAYLOAD_SECRET setzen!
npm run seed                # Erstbefüllung, gibt OS-Login aus
npm run dev                 # http://localhost:3000  ·  OS: http://localhost:3000/os
```

## Produktion

```bash
npm run build
npm start                   # Port 3000 (PORT=… zum Ändern)
```

Benötigt Node.js ≥ 22. Persistente Ordner: Datenbank-Datei (`constructs.db`) und `media/`. Täglich `npm run backup` laufen lassen.

### Variante A: Infomaniak Node.js-Hosting (Empfehlung, Daten in der Schweiz)
1. Infomaniak-Konto, Produkt «Node.js-Hosting» bestellen, Domain constructs.ch zuweisen.
2. Code per Git oder SFTP hochladen, `.env` mit eigenen Werten anlegen (siehe `.env.example`).
3. Build-Befehl `npm ci && npm run build`, Start-Befehl `npm start`, Port wie von Infomaniak vorgegeben (`PORT`).
4. Einmalig `npm run seed` (legt den ersten Admin an).
5. SSL: im Infomaniak-Manager «Let's Encrypt» für `constructs.ch` und `www.constructs.ch` aktivieren, «HTTPS erzwingen» einschalten.
6. Cron für `npm run backup` einrichten.

### Variante B: Vercel + Neon (Postgres) + Speicher für Medien
Funktioniert mit `DATABASE_URI=postgres://…`. Für Medien braucht es dann zusätzlich einen Cloud-Speicher (z. B. `@payloadcms/storage-s3`), weil Vercel keine Dateien dauerhaft speichert.

## SEO / GEO (eingebaut)
- Meta-Titel, Beschreibung, Canonical, Open Graph und Twitter-Cards pro Seite (im OS überschreibbar)
- Strukturierte Daten: Organization/EntertainmentBusiness, WebSite, MusicEvent (mit Tickets, Verfügbarkeit, Preis), BreadcrumbList, FAQPage, Brand
- `sitemap.xml`, `robots.txt` (KI-Crawler erlaubt), `llms.txt` für KI-Assistenten
- Bilder werden beim Upload nach dem Alt-Text benannt (z. B. `impact-rave-komplex-457-zuerich.webp`) und in WebP-Grössen umgerechnet
- Security-Header (HSTS, nosniff, Referrer-Policy, Permissions-Policy, X-Frame-Options)

## Tracking & Google
IDs im OS unter **Einstellungen** eintragen: GA4, Google Tag Manager, Meta-Pixel, TikTok-Pixel, Google Ads, Search-Console- und Bing-Verifizierung, Google-Business-Profile-Link. Skripte laden erst nach Einwilligung im Cookie-Banner (Google Consent Mode v2). Der Banner erscheint nur, wenn mindestens ein optionaler Dienst eingetragen ist.

## Smarte Links
- Ticket-Buttons laufen über `/go/t/<event>/<n>`: Klick wird gezählt, UTM-Parameter werden angehängt.
- Smart Links (`/go/<slug>`) für Bio, QR-Codes, Stories: Ziel jederzeit änderbar, Klicks werden gezählt.
- Jedes Event hat einen Kalender-Download (`/events/<slug>/kalender.ics`) und einen Teilen-Button.

## Rechtstexte
Impressum, Datenschutz, AGB und Cookie-Richtlinie sind als **Entwürfe** angelegt (revDSG/DSGVO). Sie müssen vor dem Livegang von einer Fachperson geprüft werden. Im OS erscheint eine Warnung, bis unter Einstellungen → Rechtliches bestätigt ist, dass die Prüfung erfolgt ist.

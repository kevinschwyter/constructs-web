# Übergabe: CONSTRUCTS Webseite + OS

Stand 29.12.2026. Für Kevin, in normaler Sprache. Technische Regeln für Claude stehen in `CLAUDE.md`.

## Kurz gesagt
Die ganze Seite wurde überarbeitet: Design, OS (Admin), Newsletter, Sicherheit, SEO/GEO und Rechtstexte. Gearbeitet haben Unteragenten, jedes Paket wurde von einem zweiten Agenten oder einem echten Test gegengeprüft, am Schluss das Ganze nochmals als Einheit. Seit dem 21.12.2026 läuft dieser Stand auf der Testseite (Render). Spätere Änderungen liegen zuerst auf dem Zweig `main-gob0di` und kommen erst mit deinem Okay («auf main pushen») auf die Testseite.

## Was neu ist

**Design**
- Der Mauszeiger-Effekt mit dem Punkt ist weg, ebenso das Laufband über der Event-Liste (zeigte dieselben Events doppelt).
- Der Preloader ist zurück: Beim ersten Laden wird das Zeichen gezeichnet, füllt sich mit Chrom, dann öffnet sich die Seite (1,25 Sekunden). Auf der Startseite wird das Zeichen nahtlos zum grossen Logo.
- Neues 3D: Das Chrom-Logo zerfällt beim Scrollen in Splitter und setzt sich beim Zurückscrollen wieder zusammen. Der Text wird nie überdeckt. Auf schwachen Geräten und bei «Bewegung reduzieren» bleibt das ruhige Logo.
- Nichts mehr doppelt: ein Cookie-Link im Footer, ein Newsletter-Formular pro Seite, jeder Footer-Link genau einmal.
- Event-Liste mit Countdown und Flyer-Zoom, klarer Ticket-Knopf mit Status, unten am Handy ein mitlaufender Ticket-Knopf, neues Menü (mit Tastatur bedienbar), Seitenübergänge.
- Lighthouse am Handy: 95–97 von 100 bei der Geschwindigkeit, je 100 bei Barrierefreiheit, Best Practices und SEO. Desktop überall 100.

**OS (Admin)**
- Der Name bleibt «CONSTRUCTS OS». Branchenüblich heisst so etwas «CMS», «Backend» oder «Admin-Bereich»; «Dashboard» ist nur die Startseite davon. Wer `/login`, `/dashboard` oder `/cms` eintippt, landet im OS.
- Behobene Fehler: Ticket-Klickzahlen gingen beim Speichern verloren, die Vorschau von Entwürfen zeigte «nicht gefunden», grosse Bilder liessen sich nicht hochladen, zwei Events mit gleichem Namen gingen nicht, ein Ticketlink ohne `https://` brachte einen Fehler.
- Alles auf Deutsch, neue Startseite mit Schnellaktionen und Warnungen (kein Flyer, kein Ticketlink, noch Entwurf), Events neueste zuerst, Löschschutz für alles, was noch verwendet wird.
- Zwei Rollen: **Admin** (alles) und **Redaktion** (Inhalte und Newsletter-Entwürfe, aber kein Versand an alle, keine Abonnenten-Adressen, keine Einstellungen).
- Auf der Testseite steht oben gelb, dass Änderungen dort nicht dauerhaft gespeichert werden.

**Newsletter**
- Ein einziger CONSTRUCTS-Newsletter, keine Labels zur Auswahl.
- Anmeldung ohne Bestätigungsmail (Single-Opt-in, dein Entscheid vom 21.12.2026): Häkchen setzen und absenden genügt. Danach kommt eine Willkommensmail mit «Nicht du? Hier abmelden». Gespeichert wird der Nachweis (wann, wo, welcher Text), keine IP.
- Das Restrisiko dabei: Jemand kann eine fremde Adresse eintragen. Im Streitfall könnt ihr belegen, wann und welchem Text zugestimmt wurde, aber nicht, dass es die Person selbst war.
- Im OS ein Builder: Betreff, Einleitung, Events auswählen (Flyer, Datum, Ort, Ticket-Knopf kommen von selbst), rechts die Live-Vorschau für Desktop und Handy, Testmail an dich, dann «An alle senden».
- Der Versand läuft im Hintergrund, zeigt den Fortschritt, lässt sich anhalten und fortsetzen. Getestet mit bis zu 1200 Testempfängern, auch mit Absturz mitten im Versand: niemand bekommt die Mail doppelt.
- Abmelden über den Link in jeder Mail (Link öffnen, Knopf «Abmelden») oder mit einem Klick direkt im Mailprogramm (Gmail, Apple Mail).
- **Mails gehen erst raus, wenn ein Mail-Zugang (SMTP) hinterlegt ist.** Bis dahin sind die Senden-Knöpfe gesperrt.

**Sicherheit**
- Zwei Sicherheitsprüfungen und ein Gegenlesen des ganzen Codes. Keine kritische oder hohe Lücke offen. Rund 30 kleinere und mittlere Punkte behoben, z. B.: Die Adresse geheimer Off-Locations war über die Schnittstelle erratbar, Klickzahlen waren manipulierbar, Passwortregeln fehlten (jetzt mindestens 12 Zeichen), Login-Versuche sind begrenzt, strenge Browser-Schutzregeln (CSP) sind aktiv.
- Ehrlich: «Unhackbar» gibt es nicht. Was bleibt, steht unten bei «Nicht geprüft» und «Beim Hosting».

**SEO und GEO (Google und KI-Assistenten)**
- Google durfte vorher die Bilder nicht lesen: behoben.
- Strukturierte Daten für Firma, Events (mit Datum, Ort, Tickets), Labels und FAQ; Sitemap; `llms.txt` für ChatGPT & Co.
- Tracking ist vorbereitet (Google Analytics, Meta, TikTok, Google Ads) und lädt erst nach Zustimmung im Cookie-Banner. Du trägst später nur die IDs im OS ein.

**Recht**
- AGB, Impressum, Datenschutzerklärung und Cookie-Richtlinie dreimal gegen Schweizer Recht (OR, ZGB, DSG, UWG, FMG über zgbor.ch und fedlex.admin.ch) und gegen den tatsächlichen Code abgeglichen.
- Sie bleiben **Entwürfe**, bis eine Fachperson sie freigibt. So lange steht «Entwurf» auf den vier Seiten.

## So verschickst du einen Newsletter
1. Im OS links «Newsletter» → «Neu erstellen».
2. Betreff, einen Satz Vorschautext, ein paar Sätze Einleitung schreiben.
3. Bei «Events» die Events auswählen. Optional unten noch Text und einen Knopf.
4. «Speichern». Rechts siehst du die Mail, umschaltbar Desktop/Handy.
5. «Testmail an mich senden» und am Handy anschauen.
6. «An alle senden» → das Fenster zeigt, an wie viele Leute es geht → bestätigen. Du kannst das Fenster schliessen.
7. Nächste Ausgabe: oben rechts ⋮ → «Duplizieren».

## Was du entscheiden musst
1. **Testseite aktualisieren?** Jeder neue Stand geht erst auf Render, wenn du «auf main pushen» sagst. Danach prüfe ich den Deploy.
2. **Event-Adressen haben neu das Datum**, z. B. `/events/mode17-23-01-2027`. Alte Links wie `/events/mode17` leiten automatisch auf das aktuelle Event weiter.
3. **Hosting für die echte Seite.** Empfehlung bleibt Infomaniak Node.js (Schweiz) mit mindestens 1 GB Arbeitsspeicher. Hoststar: nur falls ihr Support Node.js bestätigt.
4. **Mail-Zugang (SMTP)** für Newsletter und Willkommensmails, z. B. Infomaniak Mail mit `info@constructs.ch`. Dazu bei der Domain SPF, DKIM und DMARC einrichten, sonst landet der Newsletter im Spam.
5. **Fachperson für die Rechtstexte.** Die Fragenliste liegt bereit: `docs/RECHT-OFFEN.md`.
6. **Alter Render-Dienst `constructs-test`** (das Doppel): Kevin hat am 29.12.2026 das Okay zum Löschen gegeben.
7. **Ablage auf OneDrive:** erledigt (29.12.2026). Diese drei Unterlagen liegen als Kopie unter `-1- CONSTRUCTS GmbH / -1- FIRMA / -1- MEDIEN / -2- WEBSEITE`. Massgebend bleibt die Fassung im Code (`docs/`).

## Was du später selbst einrichtest
Alles Schritt für Schritt in `docs/ANBINDUNGEN.md`. Am wichtigsten, zusammen etwa 2 Stunden, alles gratis:
1. Google Search Console
2. Google Business Profile
3. Google Analytics 4
4. Social Links im OS
5. Bing Webmaster Tools

Dazu im OS noch Inhalte ergänzen: Flyer, Preise «ab CHF», Adressen von Tram Depot und MÄX, Line-up Mode17, Ticketlink Impact Rave.

## Was nicht geprüft werden konnte
- **Die Testseite auf Render selbst.** Sie ist aus der Cloud-Umgebung nicht erreichbar. Geprüft wurde ein Nachbau mit denselben Befehlen und Einstellungen. Dabei kam ein Fehler ans Licht, der nur auf Render aufgetreten wäre (Weiterleitungen liefen ins Leere); er ist behoben.
- **Echte Mailprogramme** (Gmail, Apple Mail, Outlook) und ein echter Mail-Server. Getestet wurde mit einem lokalen Mail-Fänger.
- **iPhone/Safari, Firefox und echte Handys.** Getestet wurde in Chrome (Handy- und Desktop-Grösse).
- **Echte Antworten von Google, Meta, TikTok.** Geprüft ist nur, dass vor der Zustimmung nichts lädt und danach die richtigen Aufrufe ausgelöst werden.
- **EU-Recht und die Bedingungen von Eventfrog** (Seiten von hier gesperrt).
- Der geplante Strix-Sicherheitsscan steht noch aus.

## Bekannte Kleinigkeiten
- Wird der Server genau beim Abschicken einer einzelnen Mail abgewürgt, gilt diese eine Mail als «unklar» und wird nicht nochmals geschickt (lieber eine fehlt als eine doppelt).
- Nach einem Absturz ganz am Anfang eines Versands steht beim Fortsetzen kurz «an 0 Empfänger»; verschickt wird trotzdem korrekt an alle.
- Sehr grosse Bilder können die Gratis-Testseite kurz überlasten (512 MB Speicher). Flyer unter 10 MB halten. Hochladen geht bis 25 MB.
- Im Editor des OS sind einzelne Hilfstexte der Bibliothek englisch.
- Eine nicht vorhandene Adresse zeigt ohne JavaScript eine leere Seite statt der gestalteten 404-Seite (mit JavaScript stimmt sie).

## Beim Hosting der echten Seite zu erledigen
- Dauerhafter Speicher für Datenbank und Bilder, tägliche Backups (`npm run backup`).
- HTTPS und Weiterleitung auf `www.constructs.ch`.
- `NOINDEX` und `SITE_PASSWORD` weglassen, `TRUSTED_PROXY_HOPS` richtig setzen.
- Datenbank per Migration einrichten (nicht per Seed, sonst werden Inhalte überschrieben).
- Zusätzlicher Schutz fürs OS, wenn der Anbieter es kann (IP-Sperre oder Zwei-Faktor davor).
- Hosting- und Mail-Anbieter in der Datenschutzerklärung eintragen.

## Logins (ohne Passwörter)
- Testseite: https://constructs-test-3ali.onrender.com, Passwortschutz mit beliebigem Benutzernamen und dem `SITE_PASSWORD`.
- OS: `/os` mit `info@constructs.ch` und dem `SEED_ADMIN_PASSWORD`.
- Beide Passwörter stehen nur im Render-Dashboard unter «Environment». Sie stehen bewusst nirgends im Code.

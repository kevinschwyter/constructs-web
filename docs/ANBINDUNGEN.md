# Anbindungen: Was du später noch einrichten musst

Für Kevin, Stand 20.12.2026. Die Webseite ist für alles vorbereitet. Du musst nur noch Konten anlegen, verknüpfen und an wenigen Stellen eine ID im OS eintragen. Nichts davon ist bereits angelegt, und nichts kostet etwas, ausser es steht dabei.

**Wo trägst du die IDs ein?** Im OS unter **System → Einstellungen**:
- Reiter **Tracking & Pixel**: Google Analytics, Tag Manager, Meta-Pixel, TikTok-Pixel, Google Ads
- Reiter **Google & Suche**: Search-Console-Code, Bing-Code, Google-Business-Link, Bewertungslink, Standard-Social-Bild
- Reiter **Firma → Social Links**: alle Profile (Instagram, TikTok usw.), WhatsApp-Community

**So funktioniert das Tracking:** Sobald du eine Tracking-ID einträgst, erscheint automatisch der Cookie-Banner. Die Dienste laden erst, wenn jemand zustimmt. Ohne Zustimmung geht nichts an Google, Meta oder TikTok (getestet). Gemessen werden automatisch:
- Klick auf einen Ticket-Button (mit Eventname)
- Newsletter-Anmeldung
- Kontaktanfrage
- Klick auf einen Smart Link (`/go/…`)

**Bevor du startest:**
1. Die echte Seite muss unter www.constructs.ch laufen (heute leitet die Domain noch auf Instagram weiter). Search Console, Pixel und Google Business brauchen die echte Domain.
2. Auf der echten Seite darf `NOINDEX` **nicht** gesetzt sein (das gilt nur für die Testversion).
3. Jeden Dienst, den du einschaltest, in der Datenschutzerklärung und der Cookie-Richtlinie aufführen. Danach im OS (Rechtliches) die Consent-Version um 1 erhöhen.

---

## Priorität 1: Unbedingt machen (gratis, grosse Wirkung)

### 1. Google Search Console (≈ 20 Min., gratis)
Wozu: Google erfährt so von deiner Seite. Du siehst, mit welchen Suchbegriffen Leute dich finden und ob Google deine Events als Events erkennt (die Ergebnisse mit Datum und Ticket-Link).
1. search.google.com/search-console öffnen und mit dem Google-Konto der Firma anmelden (am besten info@constructs.ch als Google-Konto).
2. «Property hinzufügen» → **Domain** wählen → `constructs.ch` eingeben.
3. Google zeigt dir einen TXT-Eintrag. Diesen beim Domain-Anbieter (dort, wo constructs.ch registriert ist) in der DNS-Verwaltung als TXT-Eintrag einfügen. Nach ein paar Minuten «Bestätigen» klicken.
   - Ersatzweg, falls DNS nicht geht: Property-Typ «URL-Präfix», Methode «HTML-Tag». Aus `<meta name="google-site-verification" content="ABC…">` nur den Teil `ABC…` kopieren und im OS bei **Google Search Console: Verifizierungscode** einfügen.
4. Links «Sitemaps» → `sitemap.xml` eingeben → Senden.
5. Nach ein paar Tagen unter «Verbesserungen» prüfen, ob «Events» und «Navigationspfade» ohne Fehler erscheinen.

### 2. Google Business Profile (≈ 45 Min. plus Bestätigung, gratis)
Wozu: Eintrag in Google Maps und rechts in der Google-Suche («Knowledge Panel»), Bewertungen. Wichtig für «Eventagentur Zürich».
1. business.google.com → «Unternehmen hinzufügen».
2. Name: **CONSTRUCTS** (genau so schreiben wie auf der Webseite).
3. Kategorie: «Eventplaner» o. ä. (die Liste bei Google durchsuchen, z. B. nach «Event»), dazu als zweite Kategorie etwas wie «Veranstaltungsservice».
4. Adresse: Altbadstrasse 3, 8725 Ernetschwil. Weil dort keine Kundschaft vorbeikommt: **Adresse ausblenden** und als **Einzugsgebiet** Zürich, Kanton Zürich und Deutschschweiz angeben.
5. Website `https://www.constructs.ch`, E-Mail info@constructs.ch, Telefon (falls ihr eines angebt; dann auch im OS unter Firma eintragen, damit es überall gleich steht).
6. Beschreibung: kann vom Text der Seite übernommen werden: «CONSTRUCTS ist eine Eventagentur aus Zürich: Hardtechno- und Trance-Raves mit eigenen Labels sowie Eventproduktion und Brand Experiences für Venues und Brands.»
7. Fotos hochladen: Logo, Titelbild, 10 bis 20 Eventfotos (Floor, Licht, Crew).
8. Bestätigen: Google verlangt meist ein kurzes Video oder einen Brief. Das dauert einige Tage.
9. Danach im Profil «Teilen» → Link kopieren → im OS bei **Google Business Profile: Link**. Unter «Bewertungen erhalten» den Link kopieren → bei **Google-Bewertungslink**. Beide erscheinen dann auf der Kontaktseite und in den strukturierten Daten.
10. Neue Events auch als «Beitrag» bzw. «Event» im Profil posten (1 Minute pro Event).

### 3. Google Analytics 4 (≈ 30 Min., gratis)
Wozu: Wie viele Leute kommen, woher (Instagram, Google, TikTok) und wie viele auf «Tickets» klicken.
1. analytics.google.com → Verwaltung → «Property erstellen». Name «constructs.ch», Zeitzone Schweiz, Währung CHF.
2. «Datenstream» → Web → `https://www.constructs.ch`.
3. Die **Mess-ID** (beginnt mit `G-`) kopieren → im OS bei **Google Analytics 4 Mess-ID**.
4. In GA4 unter Verwaltung → Datenerfassung: Aufbewahrung auf 14 Monate stellen. «Google Signals» ausgeschaltet lassen (Datenschutz).
5. Nach dem ersten Ticket-Klick (bis 24 Std. warten) unter Verwaltung → «Ereignisse» diese als **Schlüsselereignis** markieren: `begin_checkout` (Ticket-Klick), `sign_up` (Newsletter), `generate_lead` (Kontaktanfrage).
6. In GA4 unter Verwaltung → «Search Console-Verknüpfungen» die Search Console verbinden.
- **Google Tag Manager brauchst du nicht.** Das Feld bleibt leer. Nur ausfüllen, wenn eine externe Agentur es ausdrücklich will, und dann GA4 **nicht zusätzlich** direkt eintragen (sonst wird doppelt gezählt).

### 4. Social Links im OS vollständig und gleich (≈ 10 Min.)
Wozu: Google und KI-Assistenten (ChatGPT, Perplexity) verbinden so Webseite und Profile zu einer Firma.
1. Im OS unter Firma → Social Links alle offiziellen Profile eintragen: Instagram CONSTRUCTS (falls vorhanden), Impact Rave, Mode17, TikTok, YouTube, SoundCloud, LinkedIn-Firmenseite. Volle Links mit `https://`.
2. WhatsApp-Community-Link ebenfalls eintragen (erscheint im Footer).
3. Auf jedem Profil umgekehrt die Webseite verlinken. In der Instagram-Bio den Smart Link `https://www.constructs.ch/go/bio` verwenden: So zählt das OS die Klicks aus der Bio.
4. Überall dieselbe Schreibweise: **CONSTRUCTS**, «Eventagentur Zürich», info@constructs.ch.

---

## Priorität 2: Sinnvoll, sobald Werbung läuft

### 5. Meta-Pixel (Instagram/Facebook) (≈ 30 Min., gratis; Werbung kostet)
Wozu: Misst, wie viele Ticket-Klicks aus Instagram-Werbung kommen, und erlaubt Werbung an Leute, die schon auf der Seite waren.
1. business.facebook.com → Meta Business Suite für CONSTRUCTS anlegen (falls noch nicht), Instagram-Konten von Impact Rave und Mode17 verbinden.
2. Events Manager → «Datenquelle verbinden» → Web → Pixel erstellen. Die **Pixel-ID** (nur Ziffern) → im OS bei **Meta Pixel-ID**.
3. Domain bestätigen: Business-Einstellungen → Brand Safety → Domains → `constructs.ch` hinzufügen → Methode **DNS-TXT-Eintrag** (wie bei Google, beim Domain-Anbieter). Dafür braucht es im OS nichts.
4. Im Events Manager prüfen, dass «PageView», «InitiateCheckout» (Ticket-Klick), «CompleteRegistration» (Newsletter) und «Lead» (Kontakt) ankommen. Diese Ereignisse sendet die Seite schon.

### 6. TikTok-Pixel (≈ 20 Min., gratis; Werbung kostet)
Nur nötig, wenn ihr TikTok-Werbung schaltet.
1. ads.tiktok.com → TikTok-Werbekonto anlegen → Tools → Events → Web-Events → «Pixel einrichten» → «Manuell».
2. **Pixel-ID** (beginnt meist mit `C`) → im OS bei **TikTok Pixel-ID**.
3. Ereignisse, die schon gesendet werden: Seitenaufruf, «InitiateCheckout» (Ticket-Klick), «CompleteRegistration» (Newsletter), «SubmitForm» (Kontakt).

### 7. Google Ads (nur wenn ihr Google-Werbung plant; Werbung kostet)
1. ads.google.com → Konto anlegen. Bei der Einrichtung keine Kampagne starten, wenn ihr noch nicht werben wollt.
2. Google Ads mit GA4 verknüpfen (in GA4: Verwaltung → Google Ads-Verknüpfungen) und die Schlüsselereignisse aus Punkt 3 als Conversions importieren. **Das ist der einfachste Weg.**
3. Die **Conversion-ID** (`AW-…`) nur eintragen, wenn ihr Remarketing-Listen direkt in Google Ads wollt.

### 8. Bing Webmaster Tools (≈ 5 Min., gratis)
Wozu: Bing ist die Suche hinter ChatGPT-Suche und Microsoft Copilot. Für GEO wichtig.
1. bing.com/webmasters → mit Microsoft- oder Google-Konto anmelden.
2. **«Aus Google Search Console importieren»** wählen. Dann ist alles übernommen, auch die Sitemap. Kein Code nötig.
3. Ersatzweg: Methode «Meta-Tag», den Code im OS bei **Bing Webmaster: Verifizierungscode** einfügen.

---

## Priorität 3: Einträge und Verzeichnisse (einmalig, gratis)
Jeder seriöse Eintrag mit Link auf constructs.ch hilft Google und KI-Assistenten. Überall dieselben Daten verwenden (Name, Adresse, Webseite, E-Mail).

| Wo | Wozu | Aufwand |
|---|---|---|
| **Eventfrog und Beyond Tickets** (Veranstalterprofil) | Profil CONSTRUCTS mit Logo, Beschreibung und Link auf constructs.ch. Jedes Event dort verlinkt auf die Eventseite bei uns und auf unsere AGB (constructs.ch/agb); bei uns führt der Ticket-Button zum Ticketanbieter (Mode17: Eventfrog, Impact Rave: Beyond Tickets). Prüfen, ob der Anbieter in den Veranstalter-Einstellungen ein Feld für Meta-Pixel oder Google Analytics anbietet: dann dieselben IDs eintragen, so seht ihr echte Käufe statt nur Klicks. | 30 Min. |
| **Apple Business Connect** (businessconnect.apple.com) | Eintrag in Apple Karten und Siri, gleiche Angaben wie bei Google. | 20 Min. |
| **local.ch / search.ch** | Grösstes Schweizer Firmenverzeichnis. Gratis-Grundeintrag reicht, kostenpflichtige Pakete ablehnen. | 15 Min. |
| **Resident Advisor** (ra.co) | Promoter-Profile für Impact Rave und Mode17, Events dort eintragen. Wichtig für die Techno-Szene und wird oft von KI zitiert. | 30 Min. + pro Event 5 Min. |
| **usgang.ch** und weitere Zürcher Partykalender | Events eintragen (pro Event). | 5 Min. pro Event |
| **Zürich Tourismus** (zuerich.com, Eventkalender) | Grössere Events eintragen. | 10 Min. pro Event |
| **LinkedIn-Firmenseite** | Für Brands und Venues (B2B). Link im OS unter Social Links eintragen. | 20 Min. |
| **Zefix / Moneyhouse** | Gibt es automatisch (Handelsregister). Nur prüfen, ob die Webseite dort richtig steht. | 5 Min. |

## Priorität 4: Für KI-Assistenten (GEO)

### 9. Wikidata-Eintrag (≈ 45 Min., gratis)
Wozu: Google, ChatGPT und andere nutzen Wikidata als Faktenquelle. Ein sauberer Eintrag hilft beim «Knowledge Panel».
1. wikidata.org → Konto erstellen → «Neues Datenobjekt erstellen».
2. Bezeichnung «CONSTRUCTS GmbH», Beschreibung «Eventagentur in Zürich, Schweiz», Alias «CONSTRUCTS».
3. Aussagen hinzufügen: ist ein(e) → Unternehmen; Staat → Schweiz; Hauptsitz → Gommiswald; Gründung → 2026 (Gründungsjahr der GmbH); offizielle Website → https://www.constructs.ch; Instagram-Benutzername; als Beleg den Zefix-Link zum Handelsregistereintrag.
4. Den Wikidata-Link (https://www.wikidata.org/wiki/Q…) im OS unter Social Links eintragen. Er landet dann automatisch in den strukturierten Daten.
- Einen Wikipedia-Artikel **nicht** selbst schreiben (wird als Werbung gelöscht). Das kommt später von selbst, wenn Medien über euch berichten.

### 10. Erwähnungen und Presse (laufend)
KI-Assistenten nennen Firmen, über die unabhängige Seiten schreiben. Konkret: Pressemitteilung an Zürcher Stadtmedien und Szene-Blogs bei grossen Events. Venues und Partner (MÄX, Dynamo, Komplex 457, Red Bull, Lucky Punch) bitten, auf ihrer Seite auf constructs.ch zu verlinken. Artists bitten, die Eventseite bei uns zu verlinken statt nur Instagram.

---

## Was auf der Seite noch fehlt (Inhalt, nicht Technik)
Damit Google die Events vollständig anzeigt, fehlen im OS bei einigen Events Angaben:
- **Flyer** bei allen Events (ohne Flyer zeigt Google ein Standardbild).
- **Preis «ab CHF»** bei allen Events mit Vorverkauf.
- **Strasse und PLZ** bei MÄX; Adresse von Werk 21 prüfen (unter Locations).
- **Line-up** bei Mode17 vom 23.01.2027.
- **Standard-Social-Bild** (1200×630) im OS unter Google & Suche. Sonst wird das mitgelieferte Bild verwendet.

## Offene Frage an dich
- Keine mehr. MWST ist geklärt (29.12.2026): Die GmbH ist aktuell nicht MWST-pflichtig, im Impressum und in den Daten für Google steht deshalb nur die UID. Sobald sie im MWST-Register ist, bitte melden.

## Zusammenfassung Aufwand
| Punkt | Zeit | Kosten |
|---|---|---|
| 1 Search Console | 20 Min. | gratis |
| 2 Google Business | 45 Min. + Bestätigung | gratis |
| 3 Google Analytics | 30 Min. | gratis |
| 4 Social Links | 10 Min. | gratis |
| 5 Meta-Pixel | 30 Min. | gratis (Werbung kostet) |
| 6 TikTok-Pixel | 20 Min. | gratis (Werbung kostet) |
| 7 Google Ads | 30 Min. | nur wenn Werbung |
| 8 Bing | 5 Min. | gratis |
| Verzeichnisse | 2 bis 3 Std. | gratis |
| 9 Wikidata | 45 Min. | gratis |

Am schnellsten zusammen in einer Sitzung von etwa 2 Stunden: Punkte 1 bis 4 und 8. Ich (Claude) kann dabei jeden Schritt begleiten und danach prüfen, ob alles ankommt.

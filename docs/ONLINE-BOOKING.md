# Online-Reservierungen (Kegelbahnen) – Anleitung

Dieses Dokument beschreibt, wie das Buchungssystem aufgebaut ist und wie du es auf Railway
einschaltest: Datenbank, Feature Flags, Zahlungen.

## 1. Was gebaut wurde

| Teil | Beschreibung |
|---|---|
| `/admin` | Verwaltung für den Inhaber (Deutsch/Englisch umschaltbar, als App aufs Handy installierbar): Kennzahlen, Monatskalender, Tagesansicht mit Bahn 1 + Bahn 2, Liste aller Buchungen mit Suche, **CSV-Export aller Buchungen**, neue Buchung, Bahn sperren, verschieben/verlängern, „Anzahlung erhalten“, stornieren, löschen. |
| `/buchen` | Reservierung für Kunden (DE/EN): Datum → 2-Stunden-Slot (optional 2 Slots = 4 h) → Bahn 1 / Bahn 2 / beide → Kontaktdaten → Anzahlung. |
| `/buchen/danke` | Bestätigungsseite (prüft den Zahlungsstatus). |
| `server/` | Node/Express-Server: liefert die Website aus **und** die API (`/api/...`). |
| PostgreSQL | Speichert die Buchungen. |

**Doppelbuchungen sind technisch ausgeschlossen:** die Datenbank hat eine Sperre
(`EXCLUDE ... tsrange`), die verhindert, dass dieselbe Bahn zur selben Zeit zweimal belegt wird –
auch wenn zwei Kunden im selben Moment buchen (automatisch getestet).

### Regeln (aus „Unsere Kegelbahn-Bedingungen“)

- 2 Bahnen, Slots 16–18, 18–20, 20–22, 22–24 Uhr; Kunden dürfen 1 oder 2 Slots hintereinander buchen.
- Freitag & Samstag: mindestens 8 Kegler; So–Do kein Minimum.
- Anzahlung 90 € pro Reservierung. Preise (20 €/Bahn/Stunde, 50 € Mindestverzehr) werden vor Ort bezahlt.
- Der Inhaber kann im Admin alles frei ändern (auch Zeiten über Mitternacht hinaus = „spontan verlängern“).

### Annahmen – bitte mit dem Inhaber bestätigen

1. **90 € gelten pro Reservierung**, nicht pro Bahn (auch wenn beide Bahnen gebucht werden). Änderbar mit `DEPOSIT_CENTS`.
2. **Maximal 30 Kegler** pro Reservierung (`MAX_PARTY_SIZE` in `shared/booking-rules.js`).
3. Nicht bezahlte Online-Reservierungen werden nach **30 Minuten** freigegeben (`HOLD_MINUTES`), Barzahlung – und **alle vom Inhaber im Admin angelegten Buchungen ohne Anzahlung** – nach **5 Tagen** (`CASH_HOLD_DAYS`, spätestens zum Beginn der Buchung). Der Inhaber kann die Frist in der Buchung mit „Frist neu starten“ verlängern.
4. Kunden können bis **120 Tage** im Voraus und frühestens **2 Stunden** vorher buchen.
5. Rückerstattungen macht der Inhaber **manuell** im Stripe-Dashboard (nicht automatisch).

## 2. Die Feature Flags

Die Flags sind **Umgebungsvariablen in Railway** (Service → *Variables*). Standard ist überall `false`:
dann ist die Website **exakt wie bisher** (die Seiten `/buchen` und `/admin` zeigen „nicht verfügbar“,
die API antwortet mit 404 und es wird keine Datenbank angefasst).

| Variable | Bedeutung |
|---|---|
| `ONLINE_BOOKING` | Hauptschalter `online_booking`. Ohne ihn ist alles aus. |
| `ADMIN_ONLINE_BOOKING` | Flag `admin_online_booking`: Verwaltung unter `/admin`. |
| `CUSTOMER_ONLINE_BOOKING` | Flag `customer_online_booking`: Kunden-Reservierung unter `/buchen`. |

Typische Phasen:

| Phase | `ONLINE_BOOKING` | `ADMIN_…` | `CUSTOMER_…` | Ergebnis |
|---|---|---|---|---|
| 0 – heute | false | false | false | unverändert |
| 1 – nur Inhaber (**aktueller Plan**) | **true** | **true** | false | Inhaber nutzt `/admin` (Telefon-Reservierungen eintragen). Kunden sehen nichts Neues. |
| 2 – öffentlich | true | true | **true** | Buttons „Online reservieren“ erscheinen auf der Website. |

Ein Flag ändern: Variable in Railway setzen → Railway deployt automatisch neu (ca. 1 Minute).
Wenn ein Flag an ist, aber die Konfiguration fehlt (z. B. Passwort zu kurz), bleibt **nur dieses Feature**
aus und die Website läuft normal weiter; der Grund steht in den Deploy-Logs (`[config] ...`).

## 3. Datenbank auf Railway einrichten

1. Railway-Projekt öffnen → **New** → **Database** → **Add PostgreSQL**. Es entsteht ein Service (Standardname `Postgres`).
2. Den **Web-Service** (die Website) öffnen → **Variables** → **New Variable → Add Reference**:
   `DATABASE_URL` = `${{Postgres.DATABASE_URL}}` (interne Verbindung, kein Zugriff von außen nötig).
3. Web-Service → **Settings**:
   - **Build Command:** `npm run build`
   - **Start Command:** `npm start`  (das startet `node server/index.js`; bisher gab es keinen Start-Befehl)
   - **Healthcheck Path:** `/api/health`
4. Weitere Variablen setzen (siehe `.env.example`), mindestens:
   - `PUBLIC_URL` = `https://goldener-kegel.com` (deine echte Domain, mit `https://`)
   - `ADMIN_PASSWORD` (mind. 12 Zeichen) und `SESSION_SECRET` (mind. 32 zufällige Zeichen).
     Zufallswert erzeugen: `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`
5. Deployen. In den Logs muss stehen:
   `[db] applied migration N` (nur wenn es neue Migrationen gibt) und
   `[server] listening ... flags: online_booking=true admin=true customer=false ...`.
6. `https://goldener-kegel.com/api/health` muss `{"ok":true}` liefern.

Die Tabellen legt der Server beim Start selbst an (Migrationen in `server/schema.js`). Die Datenbank-Erweiterung
`btree_gist` (für die Doppelbuchungs-Sperre) wird automatisch aktiviert; sie gehört zum Standard-Postgres.

**Backups:** In Railway unter dem Postgres-Service *Backups* aktivieren (je nach Tarif) oder regelmäßig
`pg_dump` mit der `DATABASE_PUBLIC_URL` ausführen. Die Buchungsdaten sind geschäftskritisch.

## 4. Zahlungen (Anzahlung 90 €)

`PAYMENT_PROVIDER` bestimmt, wie die Anzahlung läuft:

### Variante A – `cash` (Standard, entspricht den jetzigen Bedingungen)

Die Reservierung (online oder vom Inhaber im Admin angelegt) steht als **„Anzahlung offen“**. Der Gast zahlt 90 € in bar
im Goldenen Kegel (ab 16:00 Uhr, innerhalb von 5 Tagen). Der Inhaber klickt im Admin auf
**„Anzahlung erhalten & bestätigen“** (oder wählt den Status „Bestätigt – Anzahlung erhalten“). **„Bestätigt“ bedeutet immer: Anzahlung ist eingegangen.**
Kommt keine Zahlung, wird die Buchung nach Ablauf der Frist automatisch freigegeben (Status „Abgelaufen“) und die Bahn ist wieder frei.
Keine Zahlungsfirma nötig.

### Variante B – `stripe` (Online-Zahlung)

Der Kunde wird zur gehosteten Stripe-Zahlungsseite weitergeleitet. Nach erfolgreicher Zahlung
bestätigt Stripe per **Webhook**, und die Reservierung wird automatisch **bestätigt**. Die Bahn ist
während der Zahlung 30 Minuten für den Kunden reserviert.

Einrichtung:

1. Konto auf <https://stripe.com/de> erstellen und die Firmendaten/Bankverbindung hinterlegen (Aktivierung).
2. Zuerst im **Testmodus** arbeiten. *Developers → API keys*: den **Secret key** (`sk_test_...`) kopieren
   → Railway-Variable `STRIPE_SECRET_KEY`. (Besser: einen *Restricted key* mit nur der Berechtigung
   „Checkout Sessions: Write“ erstellen.)
3. *Developers → Webhooks → Add endpoint*:
   - URL: `https://goldener-kegel.com/api/stripe/webhook`
   - Events: `checkout.session.completed`, `checkout.session.expired`,
     `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`
   - Den **Signing secret** (`whsec_...`) → Railway-Variable `STRIPE_WEBHOOK_SECRET`.
4. `PAYMENT_PROVIDER=stripe` setzen → Deploy.
5. *Settings → Payment methods*: **Sofort-bestätigte Methoden** aktivieren (Karte, Apple Pay, Google Pay, PayPal).
   **SEPA-Lastschrift besser nicht aktivieren** – sie bestätigt erst nach Tagen, die Bahn-Reservierung
   (30 Minuten) wäre dann schon abgelaufen.
6. Test: auf der Website eine Reservierung machen und mit der Testkarte `4242 4242 4242 4242`
   (beliebiges zukünftiges Datum, beliebige CVC) bezahlen. Die Reservierung muss im Admin als
   „Bestätigt“ (Anzahlung erhalten) erscheinen.
7. **Live schalten:** im Stripe-Dashboard auf *Live* wechseln, dort neuen Secret key **und** einen neuen
   Webhook-Endpoint anlegen (der Live-Webhook hat ein *anderes* `whsec_...`), beide Railway-Variablen
   ersetzen. Danach einmal selbst eine echte (kleine) Zahlung testen und im Stripe-Dashboard erstatten.

Sonderfälle (der Server behandelt sie):

- Zahlung kommt **nach** Ablauf der 30 Minuten: ist die Bahn noch frei, wird die Reservierung bestätigt;
  ist sie schon vergeben, erscheint im Admin **„Achtung“** → bitte in Stripe erstatten.
- Der Inhaber storniert eine Buchung, die schon bezahlt war: **Rückerstattung manuell** in Stripe
  (*Payments → Zahlung → Refund*). Das Admin weist beim Stornieren darauf hin.
- Webhook-Wiederholungen von Stripe sind unschädlich (idempotent).

**Kosten/Steuern:** Stripe berechnet Transaktionsgebühren – aktuelle Preise bitte bei Stripe prüfen.
Ob die Anzahlung später auf die Rechnung angerechnet wird, bespricht der Inhaber mit dem Steuerberater.

## 5. Optional: E-Mails (Resend)

Ohne Konfiguration werden keine E-Mails verschickt (die Bestätigungsseite zeigt die Referenznummer;
Stripe schickt eine Zahlungsquittung). Für Bestätigungs-Mails an Kunden und Benachrichtigungen an den Inhaber:
Konto bei <https://resend.com>, Domain verifizieren, dann `RESEND_API_KEY`, `MAIL_FROM`, `OWNER_EMAIL` setzen.

## 6. Sicherheit

- Admin-Login mit einem Passwort (Railway-Variable, nicht im Code); Sitzung 12 Stunden, `HttpOnly`/`SameSite=Strict`-Cookie,
  Login-Begrenzung (8 Versuche / 10 Minuten pro IP), Schreibzugriffe brauchen zusätzlich einen Header (CSRF-Schutz).
- `/admin` ist nicht verlinkt, `noindex` und in `robots.txt` gesperrt – trotzdem ein **starkes Passwort** wählen.
- Passwort ändern = Variable `ADMIN_PASSWORD` ändern. Alle abmelden = `SESSION_SECRET` ändern.
- Es gibt keine Geheimnisse im Repository. `.env.local` ist von Git ausgeschlossen.

## 7. Rechtliches (bitte mit dem Inhaber/Anwalt klären – nicht Teil des Codes)

- **Datenschutzerklärung** ergänzen: Name, E-Mail, Telefon der Reservierung, Zweck, Speicherdauer, Hosting (Railway),
  Zahlungsdienstleister (Stripe) und ggf. E-Mail-Dienst (Resend).
- **Storno-/Rückerstattungsbedingungen** für die Anzahlung festlegen und auf der Seite nennen
  (aktuell steht nur: „Anzahlung 90 €, danach ist die Buchung verbindlich“).
- Die Texte unter „Unsere Kegelbahn-Bedingungen“ erwähnen derzeit die Barzahlung innerhalb von 5 Tagen. Bei
  `PAYMENT_PROVIDER=stripe` erscheint zusätzlich ein Satz zur Online-Zahlung; Wortlaut bitte freigeben lassen.

## 8. Lokal ausprobieren (ohne Stripe, ohne Railway)

```bash
npm ci
npm run build
# .env.local (wird von Git ignoriert), z. B.:
#   HOST=127.0.0.1  PORT=4530  PUBLIC_URL=http://127.0.0.1:4530
#   ONLINE_BOOKING=true  ADMIN_ONLINE_BOOKING=true  CUSTOMER_ONLINE_BOOKING=true
#   PGLITE_DIR=memory  PAYMENT_PROVIDER=mock
#   ADMIN_PASSWORD=ein-lokales-test-passwort  SESSION_SECRET=mindestens-32-zeichen-lokal-test-0123456789
node --env-file=.env.local server/index.js
```

`PGLITE_DIR=memory` startet eine eingebettete Postgres-Datenbank im Speicher (nur lokal, nie in Produktion),
`PAYMENT_PROVIDER=mock` simuliert eine erfolgreiche Zahlung (in Produktion verboten).
Für die Entwicklung mit Hot-Reload: `npm run dev:server` und in einem zweiten Terminal `npm run dev`
(Vite leitet `/api` an Port 3000 weiter).

Tests: `npm test` (Regeln, Doppelbuchung bei gleichzeitigen Anfragen, Verfügbarkeit, Ablauf von Reservierungen,
Admin-Login/CSRF, Stripe-Webhook-Signatur und Wiederholungen, Feature-Flag-Kombinationen).

## 8b. Admin als App auf dem Handy (PWA)

`/admin` ist ein eigener Vollbild-Bildschirm (ohne Kopfzeile/Fußzeile) und lässt sich wie eine App installieren:

- **Android (Chrome):** `/admin` öffnen → Button „App installieren“ (oder Menü ⋮ → „App installieren“).
- **iPhone/iPad (Safari):** `/admin` öffnen → „Teilen“ → „Zum Home-Bildschirm“.

Die App lädt Buchungen immer live vom Server (kein Offline-Betrieb, keine Daten im Cache). Ohne Verbindung erscheint nur eine Hinweisseite. Die Anmeldung gilt 12 Stunden. Sprache: Knopf DE/EN oben rechts.

## 8c. Status „Bestätigt“ / „Anzahlung offen“ und CSV-Export

- **Bestätigt = Anzahlung erhalten. Anzahlung offen = noch nicht.** Beides gleichzeitig gibt es nicht; der Server erzwingt das.
- Eine stornierte Buchung, die schon bezahlt war, bleibt als „bezahlt“ sichtbar (Rückerstattung fällig).
- Admin → Reiter **Liste** → **„CSV exportieren“** lädt *alle* Buchungen (auch vergangene/stornierte) als Datei für Excel herunter.

## 9. Was noch nicht getestet ist

- Echte Stripe-Aufrufe (Checkout-Session, echter Webhook) – nur die Signaturprüfung und die Verarbeitung sind getestet.
- Betrieb gegen eine **echte Postgres-Datenbank auf Railway**: lokal laufen die Tests mit einer eingebetteten Postgres
  (PGlite); der Treiber für Railway (`pg`) ist derselbe SQL-Code, wurde aber nicht gegen Railway ausgeführt.
- E-Mail-Versand über Resend.
- Empfehlung: zuerst nur Phase 1 (Admin) einschalten, ein paar Tage mit echten Telefon-Reservierungen testen,
  danach Stripe im Testmodus, dann Phase 2.

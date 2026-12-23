# Architecture (state: 2026-12-23, commit `7f9fa73`)

Single repo, single Railway service: a **Node/Express server** serves the built Vite app (`dist/`) and
the `/api/*` endpoints. With every feature flag off it is only a static file server and touches no database.

```
Browser (React SPA)  ──►  Express (server/)  ──►  PostgreSQL (Railway)   [only when ONLINE_BOOKING is on]
        ▲                      │ serves dist/ + SPA fallback (unknown GETs → index.html)
        └── /api/config tells the SPA which features are open (flags are NEVER decided in the browser)
```

## 1. Configuration (`server/config.js`)

All settings are environment variables. Defaults make everything **off/safe**.

| Variable | Default | Meaning |
|---|---|---|
| `PORT` / `HOST` | `3000` / `0.0.0.0` | Railway injects `PORT`. Use `HOST=127.0.0.1` locally. |
| `PUBLIC_URL` | `http://localhost:3000` | Used for Stripe return URLs and e-mail links (trailing `/` is stripped). |
| `ONLINE_BOOKING` | false | **Master flag** `online_booking`. |
| `ADMIN_ONLINE_BOOKING` | false | Flag `admin_online_booking` → `/admin` + `/api/admin/*`. |
| `CUSTOMER_ONLINE_BOOKING` | false | Flag `customer_online_booking` → `/buchen` + customer API. Closable independently. |
| `DATABASE_URL` | – | Postgres (Railway: `${{Postgres.DATABASE_URL}}` reference). `DATABASE_SSL=true` for public proxy URLs. |
| `PGLITE_DIR` | – | `memory` or a folder: embedded Postgres for local dev/tests only (ignored in production). |
| `ADMIN_PASSWORD` | – | ≥ 12 chars, otherwise only the admin feature is disabled. |
| `SESSION_SECRET` | – | ≥ 32 chars; signs the admin cookie. Changing it logs everyone out. |
| `PAYMENT_PROVIDER` | `cash` | `cash` (owner marks deposit received), `stripe`, `mock` (dev only, forbidden in production). |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | – | Required for `stripe`. |
| `DEPOSIT_CENTS` | `9000` | Deposit per reservation (90 €). |
| `HOLD_MINUTES` | `30` (min 30) | Online-payment hold. |
| `CASH_HOLD_DAYS` | `5` | Deposit period for cash/owner-made bookings. |
| `MAX_DAYS_AHEAD` / `MIN_LEAD_MINUTES` | `120` / `120` | Customer booking window. |
| `RESEND_API_KEY`, `MAIL_FROM`, `OWNER_EMAIL` | – | Optional e-mails (best effort; never block a booking). |

Flag logic: `features.onlineBooking = flag && no common errors` (DB url present); `admin`/`customer` additionally
need their own flag and their own error list empty. Errors are logged at startup as `[config] <area>: … – feature stays disabled`.
If the DB cannot be reached at startup all booking features are disabled and the site still serves.
`GET /api/config` (public) returns `{flags, rules, payment}`; the SPA's `FlagsProvider` closes every flag on any error/timeout (4 s).

## 2. Data model (`server/schema.js`, migrations append-only: 1, 2, 3)

`bookings` (one row per reservation **or block**): `id uuid`, `public_token`, `ref` (`GK-XXXXXX`), `kind`
(`booking`|`block`), `status` (`pending_payment`|`confirmed`|`cancelled`|`expired`), `source` (`customer`|`admin`), `lang`,
customer name/email/phone, `party_size`, `notes` (customer), `admin_note`, `starts_at`/`ends_at` (**timestamp without time zone,
Europe/Berlin wall-clock**; read back with `to_char(... 'YYYY-MM-DD"T"HH24:MI')`), `deposit_cents`, `payment_provider`,
`payment_status` (`unpaid`|`paid`|`refunded`), `stripe_session_id`, `paid_at`, `needs_attention`, `hold_expires_at`
(timestamptz), `created_at`, `updated_at`.

`booking_lanes` (one row per lane of a booking): `(booking_id, lane 1|2, starts_at, ends_at, active)` with
`EXCLUDE USING gist (lane WITH =, tsrange(starts_at, ends_at) WITH &&) WHERE (active)` (extension `btree_gist`,
created by `migrate()`). `active` is true for `pending_payment` and `confirmed`, false for `cancelled`/`expired`.
This constraint is the final guard: **double booking is impossible even under concurrent requests**
(tested: 5 parallel requests → exactly one 201, four 409).

Migration 2 made old rows consistent (see invariant below); migration 3 gave existing pending owner bookings a deposit period.

### Invariants (enforced in `updateBooking`/create routes; tests in `server/tests/api.test.js`)

1. `kind=booking`: `confirmed` ⇒ `paid`; `pending_payment` ⇒ `unpaid`. Changing the status moves the payment state; changing only
   the payment state moves the status; contradictory input → the status wins. `cancelled`/`expired` keep their payment state
   (`paid` + `cancelled` = refund due). `kind=block` is always `confirmed`/`unpaid` and has no deposit.
2. A pending booking has `hold_expires_at` (customer: 30 min online / 5 days cash; owner-made: `CASH_HOLD_DAYS`), capped at the start
   time. `expireStale()` (on most requests and every 60 s) sets `status=expired`, frees the lanes. Confirmed bookings have no deadline.
3. Late payment (Stripe) after expiry: lane still free → reactivate+confirm; else `needs_attention=true` (refund manually). Paid after
   being cancelled → stays cancelled + `needs_attention`.

## 3. Booking rules (`shared/booking-rules.js`, used by server and browser)

2 lanes; slots 16–18, 18–20, 20–22, 22–24; customers may book 1–2 consecutive slots (max 4 h); **Fri/Sat ≥ 8 players**, other days none;
`MAX_PARTY_SIZE` 30 (**assumption**); deposit 90 € **per reservation** (assumption: not per lane); prices on site only (20 €/lane/hour, 50 € minimum
spend per lane per 2 h – informational). The owner is not bound by these rules (free times, past-midnight ends = next day, any party size ≤ 200).

## 4. API reference (`server/app.js`)

Public: `GET /api/health` (`{"ok":true}`, 503 if the DB is configured but unreachable), `GET /api/config`.
Customer (404 unless `customer` feature): `GET /api/availability?date=`, `POST /api/bookings`, `GET /api/bookings/status?token=`,
`GET /api/dev/mock-pay?token=` (mock provider only, never in production). `POST /api/stripe/webhook` (raw body, HMAC-SHA256 signature,
300 s tolerance; active whenever `PAYMENT_PROVIDER=stripe`, independent of the customer flag so in-flight payments complete).

Admin (404 unless `admin` feature; cookie `gk_admin` required except login; **writes also need header `X-Requested-With: gk-admin`**):

| Method + path | Purpose |
|---|---|
| `POST /api/admin/login` / `logout`, `GET /api/admin/session` | session (429 after 8 failed logins / 10 min / IP) |
| `GET /api/admin/bookings?from=&to=` | list (max 500 rows) incl. cancelled/expired; `from`/`to` = dates, overlap semantics |
| `GET /api/admin/bookings/export.csv?lang=de|en` | **all** bookings, no limit; UTF-8 BOM, `;`-separated, formula-safe |
| `POST /api/admin/bookings` | create booking/block (`status` `pending_payment`\|`confirmed`; default pending); 409 on lane clash |
| `PATCH /api/admin/bookings/:id` | edit fields/time/lanes/status; `extendHold:true` restarts the deposit period |
| `POST …/:id/mark-paid`, `POST …/:id/cancel`, `DELETE …/:id` | deposit received & confirm / cancel (frees lanes) / delete |

Errors: 401 unauthenticated, 403 missing CSRF header, 404 feature off/unknown id (bad uuid → 404), 409 `slot_taken`, 422 `{error:"validation", fields:{…}}`.
All `/api/*` responses are `Cache-Control: no-store`. Unknown `/api/*` → JSON 404 (never the SPA).

## 5. Admin authentication (`server/auth.js`)

One owner password (`ADMIN_PASSWORD`, constant-time compare) → cookie `gk_admin` = `base64url(payload).HMAC-SHA256(SESSION_SECRET)`, `exp` 12 h,
`HttpOnly`, `SameSite=Strict`, `Secure` on https, `Path=/api/admin`. No user table. Change password = change env var; log everyone out =
change `SESSION_SECRET`. `/admin` is `noindex` and `Disallow`ed in `robots.txt`.

## 6. Frontend

- Providers (`src/main.jsx`): `HelmetProvider` → `LanguageProvider` → `FlagsProvider` → `BrowserRouter` → `App`.
- `App.jsx`: for paths `/admin*` it renders **only** `<AdminPage/>` (no top bar, navbar, footer, cookie banner, analytics). Other routes:
  `/`, `/impressum`, `/datenschutz`, `/buchen`, `/buchen/danke` (booking pages are always registered and show "not available" when the flag is off).
- Google Analytics 4 (`G-TECV3FDC3Q`) only after cookie consent (`src/utils/consent.js`); Google Maps iframe is click-to-load.
- Home sections: Hero, KegelAlleys (alley intro + terms link), BowlingTerms (min party, slots, prices, deposit), AlternatingSections, Gallery
  (14 webp images, lightbox), Contact + MapEmbed, Footer ("Made by papafiogos").
- Fonts are self-hosted in `public/fonts/` (Lemon Milk, Yustine Signature); referenced from `global.scss` via absolute `/fonts/...` URLs.

### i18n
`src/i18n/translations.js` merges `base` + `bookingTranslations.js` + `adminTranslations.js` into `{de, en}`. `t(key, {vars})` replaces `{name}`
placeholders, falls back to German then to the key. Language persisted in `localStorage["gk-lang"]`, `<html lang>` follows. Legal pages and
`index.html` meta tags: legal pages are component pairs (`ImpressumDe/En`, `DatenschutzDe/En`) chosen by language; static `index.html` meta stays German (SEO default),
`react-helmet-async` sets per-route titles.

### Admin dashboard (`src/admin/`)
- `AdminPage.jsx`: login → header (new booking, block lane, refresh, DE/EN, sign out) → install hint → 4 KPI tiles (today, next 7 days, deposit pending, attention; tiles
  navigate to views) → "next booking" → tabs **Kalender** (month grid, `MonthCalendar.jsx`: per-day count/lines + occupancy bar of the day's 8 lane-slots), **Tag**
  (4 slots × 2 lanes grid; free cell = "+ frei" creates a booking), **Liste** (filter + search + **CSV export** button; cards on phones) → `RulesNote` (collapsible booking rules).
  Two fetches: `upcoming` (from today; KPIs + list) and the visible range (month grid or one day). Auto-refresh every 60 s and on app focus (not while the editor is open).
- `BookingEditor.jsx`: one status select ("Anzahlung offen" / "Bestätigt – Anzahlung erhalten (90 €)"; cancelled/expired only when editing), deadline hint + "Frist neu starten",
  quick slot chips, "Verlängern" for spontaneous extension past 24:00, lanes, contact data, notes, mark-paid / cancel / delete.
- Styling rules: see `AGENTS.md` ("Design"). Class names live in `Admin.module.scss`; `calendarUtils.js` holds pure date helpers (Monday-first weeks, occupancy).

### PWA (admin only)
`public/admin.webmanifest` (scope/start `/admin`, standalone, icons in `public/icons/` generated from the logo `public/assets/logo/brown_gold.png`, background `#261b15`),
`public/admin-sw.js` (scope `/admin`; **only** an offline page for navigations – never caches `/api`), `public/admin-offline.html`. The manifest/apple meta tags are injected by
Helmet **only on /admin** so the public site is not installable. Android: install prompt button; iOS Safari: Share → Add to Home Screen (hint shown). Login lasts 12 h.

## 7. CSV export (`server/csv.js`)
Columns: Referenz, Typ, Status, Datum, Von, Bis, Bahn, Name, Telefon, E-Mail, Personen, Anzahlung (€), Zahlung, Zahlungsart, Frist Anzahlung, Hinweis Kunde, Interne Notiz, Quelle, Achtung,
Angelegt am (English headers with `?lang=en`). Cells are always quoted; values starting with `= + - @ \t \r` get a leading `'`. Amounts `90,00` (de) / `90.00` (en).
Filename `goldener-kegel-buchungen-YYYY-MM-DD.csv`.

## 8. Payments (`server/payments.js`)
`cash`: nothing to call; owner marks the deposit received. `stripe`: Checkout Session through plain REST (`fetch`, no SDK), `expires_at = now + HOLD_MINUTES`, success URL
`/buchen/danke?token=…`; webhook events `checkout.session.completed|expired|async_payment_succeeded|async_payment_failed`. Refunds are **manual** in the Stripe dashboard.
Recommended: no SEPA debit (asynchronous). `mock`: simulates a paid checkout for local tests.

## 9. Tests (`npm test`, 24 tests)
`shared/booking-rules.test.js` (8) and `server/tests/api.test.js` (16): flags, customer booking with mock pay, concurrent double-booking, overlap, weekend rule, hold expiry,
admin auth + CSRF, admin CRUD + clash, status/deposit consistency, owner deposit period, CSV export, Stripe webhook signature/idempotency, late-payment conflict, flags off (no DB, 404s),
customer off/admin on, weak admin password disables only admin. Tests start real servers on a free port with in-memory PGlite (`PGLITE_DIR=memory`); `--test-concurrency=1`.
**Not covered:** real Stripe calls, real Railway Postgres (`pg` path), Resend, browser UI (checked manually with Playwright).

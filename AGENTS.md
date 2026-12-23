# AGENTS.md – Goldener Kegel (read this first)

Handover for any AI agent (or human) who continues work on this repository. It is the **entry point**;
the details live in `docs/` (see "Where to read more"). Keep these files current: **after every
session update `docs/PROJECT-NOTES.md`** (status, decisions, open items) and, if the behaviour of the
system changed, `docs/ARCHITECTURE.md`.

The owner of the repo speaks **Greek** and prefers short, plain explanations: lead with the result/cause,
clearly separate what was **verified** from what is only **inferred**, never present a guess as fact.
Reply to the owner in Greek; code, commits and these docs are in English (owner-facing guide
`docs/ONLINE-BOOKING.md` is German because the bar owner reads it).

## What this is

Website of **Goldener Kegel**, a bar with **two bowling alleys ("Kegelbahnen")** at Balthasarstraße 53,
50670 Köln. Domain: `goldener-kegel.com`. Repo: `github.com/AristidisKantas/goldener_kegel`
(public). Built and maintained by papafiogos (<https://www.papafiogos.gr>; the footer says
"Made by papafiogos" with their logo and link – keep it).

It has two parts:

1. **Marketing site** (React + Vite): home page, gallery, terms/prices, contact, legal pages. German
   by default, English via the EN button (the whole site incl. `/admin` and legal pages is bilingual).
2. **Online booking system** (Node/Express + PostgreSQL), **behind feature flags**:
   - `/admin` – the owner's dashboard (calendar, day grid, list, CSV export), installable as a phone app (PWA).
   - `/buchen` – customer reservation. **Currently NOT opened**: all bookings are made by the owner in
     `/admin` (decision by the owner, 2026-12-23: customer self-booking and Stripe payment stay closed for now).

## Branches, deploys, workflow (important)

| Branch | Purpose |
|---|---|
| `master` | **Production.** Railway deploys it automatically to goldener-kegel.com. |
| `staging` | Pre-production copy, deployed by Railway to <https://goldener-kegel-staging-development.up.railway.app> (own Postgres). |
| `v1` | Frozen backup of the old site before the redesign (commit `0dc14d6`). Never delete/modify. |

**Owner rule (2026-12-23): work goes directly to `master`, and `staging` must always be kept equal to
`master`.** Procedure that works: commit → `npm run lint && npm run build && npm test` → push `master` →
`git checkout staging && git merge --ff-only master && git push` (or work on `staging`, merge into
`master` with `--no-ff`, push both, then fast-forward `staging`). Always confirm with
`git rev-parse --short master origin/master staging origin/staging` (one ref per call or in a loop –
`--short` with several refs in one call can fail on some git versions).

- Never force-push, never rewrite `master`/`staging`/`v1`.
- Commit identity for this repo (no global identity is configured):
  `git -c user.name="Aristidis Kantas" -c user.email="AristidisKantas@users.noreply.github.com" commit ...`.
  End commit messages with the attribution line the harness asks for
  (`Co-Authored-By: Claude … <noreply@anthropic.com>`). `git merge -F -` is not supported; use `-m`.
- Use the **GitHub-hosted repo as truth**; the local clone is
  `C:\Users\aristidisk\Documents\Personal_Items\goldener_kegel` (Windows, Git Bash; git prints harmless
  "LF will be replaced by CRLF" warnings – do not "fix" line endings).
- Commit/push only when the owner asked for it or the standing rule above applies. Deleting, overwriting,
  DNS/domain changes, or anything outward-facing needs the owner's explicit OK.
- Production is the owner's live business site. A broken deploy = white page. See
  `docs/OPERATIONS.md` → "Incident 2026-12-23" before touching deploy settings.

## Commands

```bash
npm ci                # install (allowed only when needed)
npm run dev           # Vite dev server (proxies /api to :3000)
npm run dev:server    # API server with --watch (needs env, see below)
npm run build         # production build into dist/
npm start             # node server/index.js : serves dist/ + /api/*  (Railway start command)
npm test              # node --test: shared rules + API (24 tests, ~10 s)
npm run lint          # eslint, must stay at 0 warnings/errors
```

Before every push run **lint + build + test** (all three were green at the last push, `7f9fa73`).
UI changes: also look at them in a browser at ~1360 px and 390 px (no horizontal scroll; the Playwright
MCP tools were used for this). Say honestly what you did **not** verify.

### Running the server locally (no Railway, no Stripe)

Create a **throwaway** git-ignored env file (`*.local` is ignored) with a password you invent; do not read
or reuse other people's secrets:

```
HOST=127.0.0.1
PORT=4540
PUBLIC_URL=http://127.0.0.1:4540
ONLINE_BOOKING=true
ADMIN_ONLINE_BOOKING=true
CUSTOMER_ONLINE_BOOKING=false
PGLITE_DIR=memory          # embedded in-memory Postgres, dev/tests only, never in production
PAYMENT_PROVIDER=cash      # or mock (simulated payment, forbidden in production)
ADMIN_PASSWORD=<>=12 chars, invented>
SESSION_SECRET=<>=32 chars, invented>
```

then `npm run build && node --env-file=.env.<name>.local server/index.js`. Only stop servers you started
(by PID); delete the throwaway env file afterwards.

## Repository map

```
server/            Express API + static hosting (ESM, no framework besides express/pg)
  index.js         entry: config → DB migrate → listen → 60 s expiry timer
  config.js        all env vars, feature flags, misconfiguration → feature disabled (never crashes the site)
  app.js           routes (public, customer, admin, Stripe webhook), validation, static + SPA fallback
  bookings.js      data layer: create/update/cancel/expire/confirmPayment, availability
  schema.js        SQL migrations (append only, currently 3)
  db.js            pg (Railway) / PGlite (local+tests) adapter, migrate()
  auth.js          admin password → signed HttpOnly cookie, login rate limit, CSRF header
  payments.js      Stripe Checkout via plain fetch + HMAC webhook verification; cash/mock
  mail.js          optional Resend e-mails
  csv.js           CSV export (Excel-safe)
  tests/api.test.js
shared/booking-rules.js    pure rules used by BOTH server and browser (slots, weekend minimum, dates)
src/
  main.jsx, App.jsx        providers (Helmet, Language, Flags, Router); /admin renders WITHOUT top bar/footer/cookie banner
  components/              home page sections (Hero, KegelAlleys, BowlingTerms, Gallery, Contact, Footer, …)
  pages/                   Home, legal/Impressum, legal/Datenschutz (each DE + EN)
  booking/                 customer flow (/buchen, /buchen/danke)
  admin/                   dashboard (AdminPage, MonthCalendar, BookingEditor, RulesNote, InstallHint, Admin.module.scss)
  flags/                   fetches /api/config → feature flags (closed on any error)
  i18n/                    translations.js (+ bookingTranslations.js, adminTranslations.js), LanguageProvider, t()
  styles/global.scss       design tokens + shared classes
public/            static files: admin.webmanifest, admin-sw.js, admin-offline.html, icons/, robots.txt, sitemap.xml
docs/              ARCHITECTURE.md, OPERATIONS.md, PROJECT-NOTES.md, ONLINE-BOOKING.md (German owner guide)
```

## Rules an agent must not break

**Feature flags** (Railway env vars, all default `false`): `ONLINE_BOOKING` (master), `ADMIN_ONLINE_BOOKING`,
`CUSTOMER_ONLINE_BOOKING`. With the master off no DB is touched, `/api/*` booking routes answer 404 and
`/buchen` + `/admin` show "not available". The customer flag must be closable independently of the admin
flag. A misconfiguration disables only that feature and logs `[config] …`.

**Booking invariants** (enforced in `server/`, covered by tests – keep them green):
- A lane can never be double-booked: Postgres `EXCLUDE USING gist (lane WITH =, tsrange(starts_at, ends_at) WITH &&) WHERE (active)` on `booking_lanes`. Times are local wall-clock `timestamp` (Europe/Berlin), no time-zone maths.
- **`confirmed` ⇔ deposit received (`payment_status=paid`); `pending_payment` ⇔ not received.** Never both. The owner's explicit words: "confirmed = only those who already paid the deposit". Cancelled/expired keep their payment state (paid + cancelled = refund due, shown deliberately).
- Owner-made bookings waiting for a deposit **expire automatically** after `CASH_HOLD_DAYS` (default 5), capped at the start time; status becomes `expired` and the lane is freed. "Frist neu starten" restarts the period.
- Admin writes require the `X-Requested-With: gk-admin` header (CSRF) + the signed session cookie.
- Secrets only as Railway env vars; never commit `.env*` with real values, never print secrets in chat. (`.env.production` in the repo holds legacy public `VITE_*` values only.)

**i18n:** every visible string goes through `t("key")` with a German and an English entry (`src/i18n/*`).
German is the default; the choice is stored in `localStorage` (`gk-lang`). Legal pages have full DE and EN
text (German is binding). Do not hard-code user-facing text in components. Do not re-introduce the
"theme"/colour-scheme system (removed).

**Design:** brand colours from `src/styles/global.scss` (`--bg #1b1210`, `--surface #261a17`, `--cream #f3db9f`,
`--gold #d4af37`, `--amber #ffb703`). Public site is the "modern dark" redesign. **The admin UI is
deliberately plain and practical** (owner request): body font, one 8 px radius, 40 px controls / 44 px form
fields, **all cells in a row have equal height, text is truncated with an ellipsis rather than growing a
box**, no horizontal page scroll at 390 px. Keep that when you touch `src/admin/*`.

## Known gotchas

- PGlite needs `PGlite.create({ extensions: { btree_gist } })` (options object, not `new PGlite(undefined, …)`).
- `fetch(...).text()` strips a UTF-8 BOM – test BOMs via `arrayBuffer()`.
- `formatPrice(9000)` returns `"90 €"` (with symbol); the CSV uses its own `amount()`.
- Railway: changing Variables only takes effect after **Deploy**; a `${{Postgres.DATABASE_URL}}` reference to a
  non-existent service resolves to an empty string silently.
- `/admin` is an SPA route handled client-side; the server's SPA fallback returns `index.html` for unknown
  GETs, so a deployment that is **not** running `npm start` answers `/api/health` with HTML – that is the
  quickest check that production runs the right process.
- The auto-mode permission classifier in the Claude Code harness blocked: reading `.env*` files, `curl`
  with secrets, installing deps without OK, starting servers bound to all interfaces with inline passwords.
  Use throwaway env files and Playwright instead.

## Where to read more

- `docs/PROJECT-NOTES.md` – **current status, decisions, open items, assumptions to confirm** (start here after this file).
- `docs/ARCHITECTURE.md` – data model, API reference, flags/config table, auth, payments, admin dashboard, PWA, i18n, CSV.
- `docs/OPERATIONS.md` – Railway setup, variables, deploy checks, troubleshooting, incident log, backups, secret rotation.
- `docs/ONLINE-BOOKING.md` – German guide for the owner/operator (Railway DB, flags, Stripe).

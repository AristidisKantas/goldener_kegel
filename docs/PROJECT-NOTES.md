# Project notes – status, decisions, open items

**Agents: read this after `AGENTS.md`, and update it at the end of every session** (add to the log, move items between lists, correct anything that turned out wrong).
Last update: 2026-12-23 (state `master` = `staging` = `7f9fa73` + the docs commit that introduced this file).

## Current status

- **Production** (goldener-kegel.com, branch `master`): the redesigned bilingual site is live; it showed a white page on 2026-12-23 after variables were added in Railway and was restored by a **Redeploy** by the owner (see `docs/OPERATIONS.md`). Whether the production service currently has the booking variables/Postgres is **unknown** – verify with `/api/config` and `/api/health`.
- **Staging** (`staging` = same code as `master`): deployed on Railway with its own Postgres; the owner confirmed the booking admin works there ("όλα καλά").
- **Customer self-booking (`/buchen`) and Stripe: intentionally closed.** The owner makes all bookings in `/admin` (decision 2026-12-23). The code exists, is tested, and is behind `CUSTOMER_ONLINE_BOOKING`.
- Admin dashboard (calendar/day/list/KPIs/CSV/PWA) is finished and was accepted by the owner ("τέλειο, έτοιμο για master").

## What exists (timeline, newest last)

1. Hellas Green work lives in another repo – unrelated.
2. Cleanup of the original template (SEO files, hotel-template leftovers, accessible nav) → DE/EN switch → **redesign** (modern dark, brand colours, "Made by papafiogos" footer, bowling terms section, 3 new gallery photos). Old site preserved in branch `v1`.
3. Online booking system behind 3 flags (server, Postgres, admin, customer flow, cash/Stripe/mock payments, optional e-mails) – built on `staging` first.
4. Full DE/EN (admin, legal pages), admin dashboard + PWA, then a flatter "practical" admin UI (fixed sizes, aligned rows), status/deposit consistency, owner deposit deadline + discreet rule hints, CSV export, merged to `master`.
5. Agent documentation (`AGENTS.md`, `CLAUDE.md`, `docs/*`).

## Decisions made by the owner (do not silently reverse)

- Feature flags exactly: `online_booking` (master), `admin_online_booking`, `customer_online_booking` (independently closable) – Railway env vars.
- Owner can fully manage bookings (create/move/extend/block/cancel/delete/mark deposit). Customers' flag stays off for now.
- **`Bestätigt` means the deposit was received** (2026-12-23); `Anzahlung offen` otherwise; never contradictory.
- A booking without deposit is released **automatically after 5 days** (2026-12-23, owner example). Hints about such rules should appear in the admin, **discreetly**.
- Admin: no top bar/footer, dashboard only; installable on iOS/Android; calendar view; **less stylish, more practical, equal-sized aligned elements** (2026-12-23); CSV export of all bookings.
- English must translate **the whole site** incl. `/admin` and legal pages.
- Workflow since 2026-12-23: changes go straight to `master`; `staging` is always kept equal.
- Footer must keep "Made by papafiogos" (logo + link to papafiogos.gr).
- Brand colours (owner, 2026-12-28): brown `#261b15`, beige `#f3db9f`. Beige already = `--cream` in `src/styles/global.scss`; page bg `--bg` and `--ink` = `#261b15` since 2026-12-28 (cards `--surface` #302420, `--surface-2` #3c2d27 derived). Amber `#ffb703` buttons and gold `#d4af37` unchanged (owner has not decided).
- Owner name is **Angelos Roubas** (2026-12-28); the lawyer will send the correct Impressum later, so the `[BITTE ERGÄNZEN]` placeholders stay until then. No wordmark text next to the navbar logo / in the alleys section (logo only).

## Assumptions still to be confirmed with the bar owner (Angelos Roubas)

1. 90 € deposit is **per reservation**, not per lane (`DEPOSIT_CENTS`).
2. Max party size 30 (`MAX_PARTY_SIZE`, `shared/booking-rules.js`); the admin allows up to 200.
3. Hold times: 30 min online payment, 5 days cash/owner-made (`CASH_HOLD_DAYS`); customer window 2 h – 120 days.
4. Refunds are manual (Stripe dashboard / cash). No automatic refund logic exists.
5. English copy was written by the AI (site, admin, legal) – not proof-read by a native speaker/lawyer.

## Open items

**Legal / content (owner or lawyer – not code):**
- 4 placeholders `[BITTE ERGÄNZEN …]` (`<Todo>` in `src/pages/legal/*`, DE + EN): Handelsregister, USt-IdNr., Railway DPA/SCC basis, Google Analytics retention period.
- Datenschutz does **not yet describe booking data** (name, phone, e-mail, notes; storage in Railway Postgres; Stripe/Resend if used) – must be added **before the customer flag is opened** and arguably before storing real guest data.
- Cancellation/refund terms for the deposit; wording of "cash deposit" vs. online payment in `BowlingTerms` when Stripe is enabled.

**Operations:**
- Verify production variables/DB (see status). Use a **new** `ADMIN_PASSWORD` and `SESSION_SECRET` in production (the staging ones were shown in a chat).
- Enable Postgres backups; test a restore at least once.
- Root cause of the 2026-12-23 white page is unknown; document it here once known.

**Not yet verified (do not claim otherwise):** real Stripe Checkout/webhook, real Resend e-mails, a real iPhone/Android install of the PWA, the CSV opened in real Excel, the booking code against **production** Postgres (staging worked per the owner), long-running behaviour of the 60 s expiry timer on Railway.

**Technical backlog / ideas (none requested yet):**
- Remove unused deps from `package.json`: `react-responsive-carousel`, `@emailjs/browser`, `react-lazy-load-image-component`; stale `.env.production` (`VITE_*` unused); probably unused template leftovers (verify before deleting): `public/vite.svg`, `src/App.css`, `src/index.css`.
- Admin session is 12 h (annoying on a phone); a "remember me" option or longer lifetime is a conscious security trade-off.
- Admin `GET /bookings` is capped at 500 rows (the CSV is not); paginate if the volume grows.
- Date input shows the device locale (e.g. `12/24/2026` on an English-locale browser) – cosmetic.
- No e-mail/SMS reminders, no waiting list, no recurring bookings, no per-lane price calculation (prices are informational only).
- Customer-facing booking UI (`/buchen`) has been tested only with the mock provider and cash.

## Working agreements with this owner

Greek replies, plain and short; verified vs inferred clearly separated; do not invent facts; ask before anything irreversible or public-facing; no secrets in chat or repo;
user-facing text always bilingual; for each change: lint + build + test, look at the UI, report what was not verified.

## Log

- 2026-12-23: booking system, admin dashboard/PWA, practical redesign, consistency + deposit deadline, CSV export merged to `master`; production white page incident (redeploy fixed); agent docs written.

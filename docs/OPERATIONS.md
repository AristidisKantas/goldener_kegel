# Operations (Railway) – runbook

What is **known** (verified) vs **unknown** is marked. Details of what exists in the Railway dashboard cannot be seen from the repo; ask the owner when in doubt.

## Environments

| | Production | Staging |
|---|---|---|
| URL | <https://goldener-kegel.com> | <https://goldener-kegel-staging-development.up.railway.app> |
| Git branch | `master` | `staging` (kept equal to `master`) |
| Database | Railway PostgreSQL (existence/vars of production booking: **unknown – verify**) | own Railway PostgreSQL; verified 2026-12-23 that `/api/health` answers JSON and flags can be switched via variables |
| Customer booking | closed (`CUSTOMER_ONLINE_BOOKING` false/unset) | owner's choice |

Railway builds from GitHub automatically on every push. **Service Settings that must be right** (this repo has no `railway.json`/Dockerfile):
Build command `npm run build`, **Start command `npm start`**, Healthcheck path `/api/health`. Do not set `RAILPACK_*`/`NIXPACKS_*`/static-site options.

## Variables

See the table in `docs/ARCHITECTURE.md` §1. Minimum for the owner-only phase:

```
ONLINE_BOOKING=true
ADMIN_ONLINE_BOOKING=true
CUSTOMER_ONLINE_BOOKING=false
DATABASE_URL=${{Postgres.DATABASE_URL}}     # name must match the Postgres service exactly; use the `${{` autocomplete
PUBLIC_URL=https://goldener-kegel.com
PAYMENT_PROVIDER=cash
ADMIN_PASSWORD=<≥12 chars>   SESSION_SECRET=<≥32 random chars>
```

- Generate a secret: `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`.
- **Use different `ADMIN_PASSWORD` and `SESSION_SECRET` for production than for staging.** The staging `SESSION_SECRET` and a staging admin password were pasted into a chat on 2026-12-23 → treat them as burnt, never reuse them in production.
- Variable edits are *staged* in Railway until you press **Deploy** (banner "Apply N changes").
- A reference to a non-existent service (`${{Postgres.DATABASE_URL}}` when the service is named differently or lives in another environment) silently becomes an empty string → `[config] common: DATABASE_URL is not set`.
- `VITE_API_BASE_URL`/`VITE_ENVIRONMENT` (seen in the Railway raw editor and in `.env.production`) are **not used** by the code; harmless leftovers.

## Deploy checklist (do after every production deploy)

1. Deploy log shows `[server] listening on 0.0.0.0:<port> | flags: … payment=…` (and `[db] applied migration N` after a release with a new migration). `[config] …` lines explain disabled features.
2. `GET /api/health` returns **JSON** `{"ok":true}`. HTML here means the process is **not** `npm start` (see incident below).
3. `GET /api/config` shows the intended flags.
4. `/` renders (not white), `/admin` shows the login (if the admin flag is on), `/robots.txt` is the real file (starts with `User-agent`).

## Incident 2026-12-23: production showed a white page after adding variables

Symptoms (verified from outside): `/` returned the *source* `index.html` (script `/src/main.jsx`, served as `text/plain` → browser refuses it);
`/package.json`, `/server/index.js`, `/src/main.jsx` were downloadable; `/api/health` and `/robots.txt` returned HTML. i.e. a static file server was serving the
**repository root** instead of the Express server serving `dist/`. The build itself had run (`/dist/index.html` existed). Root cause (which variable/setting flipped the
deployment into static mode) was **not determined**; the owner fixed it with **Redeploy**. Lessons: check `/api/health` after every settings/variable change; keep Start Command = `npm start`;
if a white page appears, first **redeploy the last good deployment** (Deployments → Redeploy), then investigate. Nothing secret was exposed (the repo is public; `.env*` with values are not committed).

## Troubleshooting

| Symptom | Likely cause / fix |
|---|---|
| `/api/config` shows all flags `false` after setting variables | Not deployed yet, wrong service/environment, wrong variable names, or values with literal quotes. |
| `/admin` says "not available" | admin flag off, master flag off, or `ADMIN_PASSWORD` < 12 / `SESSION_SECRET` < 32 chars (see `[config] admin:` in the log). |
| Login always fails | wrong `ADMIN_PASSWORD`; 429 after 8 attempts per 10 min per IP. The limiter keys on `req.ip`; `server/app.js` sets `trust proxy` to 1 (one hop = Railway's edge). If lockouts ever look global, verify the real client IP arrives (extra proxy hops would break it). |
| `[db] could not start the booking database` | bad `DATABASE_URL` / SSL (try the private `railway.internal` URL, or add `DATABASE_SSL=true` for the public proxy URL). All booking features are disabled, the website still works. |
| Booking disappeared from the calendar | status `expired` (deposit period over) or `cancelled`; Liste → filter "Storniert / abgelaufen". |
| "Achtung" tile > 0 | payment arrived but lane was taken/booking cancelled → refund manually (Stripe) or contact the customer, then press "Erledigt". |
| PWA does not offer install | must be opened on `https`; iOS has no prompt (Share → Add to Home Screen); needs `/admin.webmanifest` reachable (check headers `application/manifest+json`). |

## Backups, rotation, cost

- Enable Postgres backups in Railway (plan dependent) or run `pg_dump` against `DATABASE_PUBLIC_URL`. Booking data is business-critical. The CSV export (admin → Liste) is a convenient human-readable backup of all bookings.
- Rotate admin access: change `ADMIN_PASSWORD`; invalidate all sessions: change `SESSION_SECRET`.
- Stripe is not enabled; see `docs/ONLINE-BOOKING.md` §4 for the setup (test mode first).

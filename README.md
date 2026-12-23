# Goldener Kegel

Website of the Goldener Kegel (bar with two bowling alleys, Köln): React + Vite frontend, small
Node/Express server that serves the site and the optional online-booking API.

```bash
npm ci
npm run dev        # website with hot reload (http://localhost:5173)
npm run build      # production build into dist/
npm start          # production server: serves dist/ + API (node server/index.js)
npm test           # tests for the booking rules and API
npm run lint
```

- **AI agents / new contributors: start with [AGENTS.md](AGENTS.md)**, then [docs/PROJECT-NOTES.md](docs/PROJECT-NOTES.md), [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and [docs/OPERATIONS.md](docs/OPERATIONS.md).
- Online reservations (feature flags `online_booking`, `admin_online_booking`, `customer_online_booking`),
  database, payments: see [docs/ONLINE-BOOKING.md](docs/ONLINE-BOOKING.md). All flags are **off by default**.
- Environment variables: see [.env.example](.env.example).
- Texts: `src/i18n/` (German default, English via the language button).

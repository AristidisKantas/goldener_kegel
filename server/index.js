// Production entry point: serves the built website plus the (optional) booking API.
// With every feature flag off this is just a static file server - no database is touched.
import { loadConfig } from "./config.js";
import { createApp } from "./app.js";
import { createDb, migrate } from "./db.js";
import { expireStale } from "./bookings.js";

const cfg = loadConfig();

for (const [area, list] of Object.entries(cfg.errors)) {
  for (const message of list) console.error(`[config] ${area}: ${message} - feature stays disabled`);
}

let db = null;
if (cfg.features.onlineBooking) {
  try {
    db = await createDb(cfg);
    await migrate(db);
  } catch (err) {
    console.error("[db] could not start the booking database - booking disabled:", err.message);
    cfg.features = { onlineBooking: false, admin: false, customer: false };
    db = null;
  }
}

const app = createApp(cfg, db);
const server = app.listen(cfg.port, cfg.host, () => {
  console.log(
    `[server] listening on ${cfg.host}:${cfg.port} | flags: online_booking=${cfg.features.onlineBooking} ` +
      `admin=${cfg.features.admin} customer=${cfg.features.customer} | payment=${cfg.paymentProvider}`
  );
});

let timer = null;
if (db) {
  timer = setInterval(() => {
    expireStale(db).catch((err) => console.error("[expire]", err.message));
  }, 60 * 1000);
  timer.unref();
}

const shutdown = () => {
  if (timer) clearInterval(timer);
  server.close(async () => {
    if (db) await db.close().catch(() => {});
    process.exit(0);
  });
  setTimeout(() => process.exit(0), 5000).unref();
};
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

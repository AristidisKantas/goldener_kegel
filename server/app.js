import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import {
  LANES,
  MAX_CONSECUTIVE_SLOTS,
  MAX_PARTY_SIZE,
  MIN_PARTY_WEEKEND,
  SLOTS,
  addDays,
  berlinNow,
  isValidDate,
  isValidDateTime,
  normalizeLanes,
  validateCustomerBooking,
} from "../shared/booking-rules.js";
import {
  SlotTakenError,
  cancelBooking,
  confirmPayment,
  createBooking,
  deleteBooking,
  expireStale,
  getAvailability,
  getBookingById,
  getBookingByToken,
  listBookings,
  setStripeSession,
  updateBooking,
} from "./bookings.js";
import { startPayment, verifyStripeSignature } from "./payments.js";
import { bookingsToCsv } from "./csv.js";
import {
  clearSessionCookie,
  createLoginLimiter,
  passwordMatches,
  requireAdmin,
  setSessionCookie,
} from "./auth.js";
import { notifyBookingConfirmed, notifyBookingPending, notifyOwner } from "./mail.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const publicBooking = (b) => ({
  ref: b.ref,
  status: b.status,
  paymentStatus: b.payment_status,
  startsAt: b.starts_at,
  endsAt: b.ends_at,
  lanes: b.lanes,
  partySize: b.party_size,
  depositCents: b.deposit_cents,
  provider: b.payment_provider,
});

const adminBooking = (b) => ({
  id: b.id,
  ref: b.ref,
  kind: b.kind,
  status: b.status,
  source: b.source,
  lang: b.lang,
  name: b.customer_name,
  email: b.customer_email,
  phone: b.customer_phone,
  partySize: b.party_size,
  notes: b.notes,
  adminNote: b.admin_note,
  startsAt: b.starts_at,
  endsAt: b.ends_at,
  lanes: b.lanes,
  depositCents: b.deposit_cents,
  paymentProvider: b.payment_provider,
  paymentStatus: b.payment_status,
  needsAttention: b.needs_attention,
  holdExpiresAt: b.hold_expires_at,
  createdAt: b.created_at,
});

// End of the deposit period for owner-made bookings: now + CASH_HOLD_DAYS
const holdUntil = (cfg) => new Date(Date.now() + cfg.cashHoldDays * 24 * 3600 * 1000).toISOString();

const rangeOk = (startsAt, endsAt) => {
  const ms = (x) => new Date(`${x}:00Z`).getTime();
  const hours = (ms(endsAt) - ms(startsAt)) / 3600000;
  return hours > 0 && hours <= 10;
};

// Validates the fields an admin may set. `partial` = PATCH (only validate what is present).
function validateAdminInput(input, { partial }) {
  const errors = {};
  const value = {};
  const has = (k) => input && Object.prototype.hasOwnProperty.call(input, k);

  if (!partial || has("startsAt")) {
    if (!isValidDateTime(input?.startsAt)) errors.startsAt = "invalid";
    else value.startsAt = input.startsAt;
  }
  if (!partial || has("endsAt")) {
    if (!isValidDateTime(input?.endsAt)) errors.endsAt = "invalid";
    else value.endsAt = input.endsAt;
  }
  if (!partial || has("lanes")) {
    const lanes = normalizeLanes(input?.lanes);
    if (!lanes) errors.lanes = "invalid";
    else value.lanes = lanes;
  }
  if (has("status")) {
    if (!["pending_payment", "confirmed", "cancelled", "expired"].includes(input.status)) {
      errors.status = "invalid";
    } else value.status = input.status;
  }
  const text = (key, max) => {
    if (!has(key)) return;
    const v = input[key] === null ? null : String(input[key]).trim();
    if (v !== null && v.length > max) errors[key] = "tooLong";
    else value[key] = v === "" ? null : v;
  };
  text("name", 100);
  text("email", 200);
  text("phone", 40);
  text("notes", 500);
  text("adminNote", 1000);
  if (has("partySize")) {
    if (input.partySize === null || input.partySize === "") value.partySize = null;
    else {
      const n = Number(input.partySize);
      if (!Number.isInteger(n) || n < 1 || n > 200) errors.partySize = "invalid";
      else value.partySize = n;
    }
  }
  if (has("depositCents")) {
    const n = Number(input.depositCents);
    if (!Number.isInteger(n) || n < 0 || n > 100000) errors.depositCents = "invalid";
    else value.depositCents = n;
  }
  if (has("paymentStatus")) {
    if (!["unpaid", "paid", "refunded"].includes(input.paymentStatus)) errors.paymentStatus = "invalid";
    else value.paymentStatus = input.paymentStatus;
  }
  if (has("needsAttention")) value.needsAttention = input.needsAttention === true;
  if (has("kind") && !["booking", "block"].includes(input.kind)) errors.kind = "invalid";

  return { ok: Object.keys(errors).length === 0, errors, value };
}

export function createApp(cfg, db) {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", 1);

  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("X-Frame-Options", "SAMEORIGIN");
    if (req.path.startsWith("/api/")) res.setHeader("Cache-Control", "no-store");
    next();
  });

  // The Stripe webhook needs the raw request body for signature checks.
  app.post("/api/stripe/webhook", express.raw({ type: "*/*", limit: "256kb" }), async (req, res) => {
    if (!db || cfg.paymentProvider !== "stripe" || !cfg.stripeWebhookSecret) {
      return res.status(404).json({ error: "not_found" });
    }
    if (!verifyStripeSignature(req.body, req.get("stripe-signature"), cfg.stripeWebhookSecret)) {
      return res.status(400).json({ error: "bad_signature" });
    }
    let event;
    try {
      event = JSON.parse(req.body.toString("utf8"));
    } catch {
      return res.status(400).json({ error: "bad_json" });
    }
    const session = event?.data?.object;
    const bookingId = session?.metadata?.booking_id || session?.client_reference_id;
    if (!session || !bookingId) return res.json({ received: true });

    const type = event.type;
    if (
      (type === "checkout.session.completed" && session.payment_status === "paid") ||
      type === "checkout.session.async_payment_succeeded"
    ) {
      const result = await confirmPayment(db, bookingId);
      if (result.booking && result.changed) {
        if (result.conflict) {
          await notifyOwner(
            cfg,
            `ACHTUNG: Zahlung für ${result.booking.ref} eingegangen, aber Bahn nicht mehr frei – bitte erstatten`,
            result.booking
          );
        } else {
          await notifyBookingConfirmed(cfg, result.booking);
          await notifyOwner(cfg, `Neue bezahlte Reservierung ${result.booking.ref}`, result.booking);
        }
      }
    } else if (type === "checkout.session.expired" || type === "checkout.session.async_payment_failed") {
      await db.query(
        `UPDATE bookings SET status = 'expired', updated_at = now()
          WHERE id = $1 AND status = 'pending_payment'`,
        [bookingId]
      );
      await db.query(`UPDATE booking_lanes SET active = false WHERE booking_id = $1
                        AND booking_id IN (SELECT id FROM bookings WHERE status = 'expired')`, [bookingId]);
    }
    res.json({ received: true });
  });

  app.use(express.json({ limit: "20kb" }));

  // ---------- public ----------

  app.get("/api/health", async (req, res) => {
    if (db) {
      try {
        await db.query("SELECT 1");
      } catch {
        return res.status(503).json({ ok: false });
      }
    }
    res.json({ ok: true });
  });

  app.get("/api/config", (req, res) => {
    res.json({
      flags: {
        online_booking: cfg.features.onlineBooking,
        admin_online_booking: cfg.features.admin,
        customer_online_booking: cfg.features.customer,
      },
      rules: {
        lanes: LANES,
        slots: SLOTS,
        maxConsecutiveSlots: MAX_CONSECUTIVE_SLOTS,
        minPartyWeekend: MIN_PARTY_WEEKEND,
        maxPartySize: MAX_PARTY_SIZE,
        maxDaysAhead: cfg.maxDaysAhead,
        minLeadMinutes: cfg.minLeadMinutes,
      },
      payment: {
        provider: cfg.paymentProvider,
        depositCents: cfg.depositCents,
        holdMinutes: cfg.holdMinutes,
        cashHoldDays: cfg.cashHoldDays,
      },
    });
  });

  const customerOnly = (req, res, next) =>
    cfg.features.customer ? next() : res.status(404).json({ error: "not_found" });

  app.get("/api/availability", customerOnly, async (req, res) => {
    const date = req.query.date;
    const nowLocal = berlinNow();
    if (!isValidDate(date)) return res.status(400).json({ error: "invalid_date" });
    if (date < nowLocal.slice(0, 10) || date > addDays(nowLocal.slice(0, 10), cfg.maxDaysAhead)) {
      return res.status(400).json({ error: "out_of_range" });
    }
    await expireStale(db);
    const earliest = new Date(`${nowLocal}:00Z`);
    earliest.setUTCMinutes(earliest.getUTCMinutes() + cfg.minLeadMinutes);
    const earliestLocal = earliest.toISOString().slice(0, 16);
    const slots = (await getAvailability(db, date)).map((s) => ({
      ...s,
      bookable: s.startsAt >= earliestLocal,
    }));
    res.json({ date, slots });
  });

  app.post("/api/bookings", customerOnly, async (req, res) => {
    const check = validateCustomerBooking(req.body, {
      nowLocal: berlinNow(),
      maxDaysAhead: cfg.maxDaysAhead,
      minLeadMinutes: cfg.minLeadMinutes,
    });
    if (!check.ok) return res.status(422).json({ error: "validation", fields: check.errors });
    const v = check.value;

    await expireStale(db);
    const holdMs =
      cfg.paymentProvider === "cash"
        ? cfg.cashHoldDays * 24 * 3600 * 1000
        : cfg.holdMinutes * 60 * 1000;

    let booking;
    try {
      booking = await createBooking(db, {
        status: "pending_payment",
        source: "customer",
        lang: v.lang,
        name: v.name,
        email: v.email,
        phone: v.phone,
        partySize: v.partySize,
        notes: v.notes || null,
        startsAt: v.startsAt,
        endsAt: v.endsAt,
        lanes: v.lanes,
        depositCents: cfg.depositCents,
        paymentProvider: cfg.paymentProvider,
        holdExpiresAt: new Date(Date.now() + holdMs).toISOString(),
      });
    } catch (err) {
      if (err instanceof SlotTakenError) return res.status(409).json({ error: "slot_taken" });
      throw err;
    }

    let payment;
    try {
      payment = await startPayment(cfg, booking);
      if (payment.sessionId) await setStripeSession(db, booking.id, payment.sessionId);
    } catch (err) {
      console.error("[payment]", err.message);
      await updateBooking(db, booking.id, { status: "cancelled", adminNote: `Zahlung konnte nicht gestartet werden: ${err.message}` });
      return res.status(502).json({ error: "payment_unavailable" });
    }

    if (payment.type === "cash") {
      await notifyBookingPending(cfg, booking);
      await notifyOwner(cfg, `Neue Reservierungsanfrage ${booking.ref} (Anzahlung offen)`, booking);
    }
    res.status(201).json({
      token: booking.public_token,
      booking: publicBooking(booking),
      payment: payment.type === "redirect" ? { type: "redirect", url: payment.url } : { type: "cash" },
    });
  });

  app.get("/api/bookings/status", customerOnly, async (req, res) => {
    const token = String(req.query.token || "");
    if (token.length < 10 || token.length > 64) return res.status(404).json({ error: "not_found" });
    await expireStale(db);
    const booking = await getBookingByToken(db, token);
    if (!booking) return res.status(404).json({ error: "not_found" });
    res.json({ booking: publicBooking(booking) });
  });

  // Local testing only: pretends the customer paid.
  app.get("/api/dev/mock-pay", async (req, res) => {
    if (cfg.isProduction || cfg.paymentProvider !== "mock" || !cfg.features.customer) {
      return res.status(404).json({ error: "not_found" });
    }
    const booking = await getBookingByToken(db, String(req.query.token || ""));
    if (!booking) return res.status(404).json({ error: "not_found" });
    const result = await confirmPayment(db, booking.id);
    if (result.changed && !result.conflict) await notifyBookingConfirmed(cfg, result.booking);
    res.redirect(`/buchen/danke?token=${encodeURIComponent(booking.public_token)}`);
  });

  // ---------- admin ----------

  const adminOnly = (req, res, next) =>
    cfg.features.admin ? next() : res.status(404).json({ error: "not_found" });
  const limiter = createLoginLimiter();
  const guard = requireAdmin(cfg);

  app.post("/api/admin/login", adminOnly, (req, res) => {
    if (!limiter.check(req.ip)) return res.status(429).json({ error: "too_many_attempts" });
    if (!passwordMatches(req.body?.password, cfg.adminPassword)) {
      return res.status(401).json({ error: "wrong_password" });
    }
    limiter.reset(req.ip);
    setSessionCookie(res, cfg);
    res.json({ ok: true });
  });

  app.post("/api/admin/logout", adminOnly, (req, res) => {
    clearSessionCookie(res, cfg);
    res.json({ ok: true });
  });

  app.get("/api/admin/session", adminOnly, guard, (req, res) => res.json({ ok: true }));

  app.get("/api/admin/bookings", adminOnly, guard, async (req, res) => {
    const { from, to, status, q } = req.query;
    if (from && !isValidDate(from)) return res.status(400).json({ error: "invalid_from" });
    if (to && !isValidDate(to)) return res.status(400).json({ error: "invalid_to" });
    await expireStale(db);
    const rows = await listBookings(db, {
      from,
      to,
      status: status || undefined,
      q: q ? String(q).slice(0, 100) : undefined,
    });
    res.json({ bookings: rows.map(adminBooking) });
  });

  // All bookings (no row limit) as a CSV download for Excel
  app.get("/api/admin/bookings/export.csv", adminOnly, guard, async (req, res) => {
    await expireStale(db);
    const rows = await listBookings(db, { limit: null });
    const lang = req.query.lang === "en" ? "en" : "de";
    const day = berlinNow().slice(0, 10);
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="goldener-kegel-buchungen-${day}.csv"`);
    res.send(bookingsToCsv(rows, lang));
  });

  app.post("/api/admin/bookings", adminOnly, guard, async (req, res) => {
    const check = validateAdminInput(req.body, { partial: false });
    if (!check.ok) return res.status(422).json({ error: "validation", fields: check.errors });
    const v = check.value;
    if (!rangeOk(v.startsAt, v.endsAt)) {
      return res.status(422).json({ error: "validation", fields: { endsAt: "range" } });
    }
    const kind = req.body.kind === "block" ? "block" : "booking";
    if (kind === "booking" && !v.name) {
      return res.status(422).json({ error: "validation", fields: { name: "required" } });
    }
    // Blocks are always "confirmed" without a deposit. A booking is either
    // "pending_payment" (deposit not received) or "confirmed" (deposit received) - never both.
    const status = kind === "block" || v.status === "confirmed" ? "confirmed" : "pending_payment";
    const depositPaid = kind === "booking" && status === "confirmed";
    try {
      const booking = await createBooking(db, {
        kind,
        status,
        source: "admin",
        lang: req.body.lang === "en" ? "en" : "de",
        name: v.name ?? (kind === "block" ? "Gesperrt" : null),
        email: v.email ?? null,
        phone: v.phone ?? null,
        partySize: v.partySize ?? null,
        notes: v.notes ?? null,
        adminNote: v.adminNote ?? null,
        startsAt: v.startsAt,
        endsAt: v.endsAt,
        lanes: v.lanes,
        depositCents: kind === "block" ? 0 : (v.depositCents ?? cfg.depositCents),
        paymentProvider: "admin",
        paymentStatus: depositPaid ? "paid" : "unpaid",
        // No deposit within the hold period -> the reservation is released automatically
        // (capped at the start time of the booking).
        holdExpiresAt: status === "pending_payment" && kind === "booking" ? holdUntil(cfg) : null,
      });
      res.status(201).json({ booking: adminBooking(booking) });
    } catch (err) {
      if (err instanceof SlotTakenError) return res.status(409).json({ error: "slot_taken" });
      throw err;
    }
  });

  app.patch("/api/admin/bookings/:id", adminOnly, guard, async (req, res) => {
    const check = validateAdminInput(req.body, { partial: true });
    if (!check.ok) return res.status(422).json({ error: "validation", fields: check.errors });
    try {
      const before = await getBookingById(db, req.params.id);
      if (!before) return res.status(404).json({ error: "not_found" });
      const startsAt = check.value.startsAt ?? before.starts_at;
      const endsAt = check.value.endsAt ?? before.ends_at;
      if (!rangeOk(startsAt, endsAt)) {
        return res.status(422).json({ error: "validation", fields: { endsAt: "range" } });
      }
      const patch = { ...check.value };
      // Restart the deposit period when asked to, or when a booking goes back to "deposit pending"
      if (req.body?.extendHold === true || (patch.status === "pending_payment" && before.status !== "pending_payment")) {
        patch.holdExpiresAt = holdUntil(cfg);
      }
      const booking = await updateBooking(db, req.params.id, patch);
      if (!booking) return res.status(404).json({ error: "not_found" });
      if (before && before.status !== "confirmed" && booking.status === "confirmed" && booking.customer_email) {
        await notifyBookingConfirmed(cfg, booking);
      }
      res.json({ booking: adminBooking(booking) });
    } catch (err) {
      if (err instanceof SlotTakenError) return res.status(409).json({ error: "slot_taken" });
      if (err?.code === "22P02") return res.status(404).json({ error: "not_found" }); // bad uuid
      throw err;
    }
  });

  app.post("/api/admin/bookings/:id/mark-paid", adminOnly, guard, async (req, res) => {
    try {
      const before = await getBookingById(db, req.params.id);
      if (!before) return res.status(404).json({ error: "not_found" });
      const booking = await updateBooking(db, req.params.id, {
        status: "confirmed",
        paymentStatus: "paid",
        needsAttention: false,
      });
      if (before.status !== "confirmed" && booking.customer_email) await notifyBookingConfirmed(cfg, booking);
      res.json({ booking: adminBooking(booking) });
    } catch (err) {
      if (err instanceof SlotTakenError) return res.status(409).json({ error: "slot_taken" });
      if (err?.code === "22P02") return res.status(404).json({ error: "not_found" });
      throw err;
    }
  });

  app.post("/api/admin/bookings/:id/cancel", adminOnly, guard, async (req, res) => {
    try {
      const booking = await cancelBooking(db, req.params.id);
      if (!booking) return res.status(404).json({ error: "not_found" });
      res.json({ booking: adminBooking(booking) });
    } catch (err) {
      if (err?.code === "22P02") return res.status(404).json({ error: "not_found" });
      throw err;
    }
  });

  app.delete("/api/admin/bookings/:id", adminOnly, guard, async (req, res) => {
    try {
      const ok = await deleteBooking(db, req.params.id);
      res.status(ok ? 200 : 404).json({ ok });
    } catch (err) {
      if (err?.code === "22P02") return res.status(404).json({ error: "not_found" });
      throw err;
    }
  });

  app.use("/api", (req, res) => res.status(404).json({ error: "not_found" }));

  // ---------- static site (the built Vite app) ----------

  const dist = path.join(root, "dist");
  if (fs.existsSync(dist)) {
    app.use(
      "/assets",
      express.static(path.join(dist, "assets"), { immutable: true, maxAge: "1y", index: false })
    );
    app.use(express.static(dist, { maxAge: "1h", index: false }));
    app.use((req, res, next) => {
      if (req.method !== "GET" && req.method !== "HEAD") return next();
      res.setHeader("Cache-Control", "no-cache");
      res.sendFile(path.join(dist, "index.html"));
    });
  }

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    console.error("[server]", err);
    if (res.headersSent) return;
    if (err?.type === "entity.parse.failed") return res.status(400).json({ error: "bad_json" });
    res.status(500).json({ error: "server_error" });
  });

  return app;
}


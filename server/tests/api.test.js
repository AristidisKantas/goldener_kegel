import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { loadConfig } from "../config.js";
import { createApp } from "../app.js";
import { createDb, migrate } from "../db.js";
import { addDays, berlinNow } from "../../shared/booking-rules.js";

const ADMIN_PASSWORD = "correct-horse-battery";
const WEBHOOK_SECRET = "whsec_test_secret";

// Next Monday that is at least 3 days away (no weekend rule, never "too soon").
function nextMonday() {
  let d = addDays(berlinNow().slice(0, 10), 3);
  while (new Date(`${d}T00:00:00Z`).getUTCDay() !== 1) d = addDays(d, 1);
  return d;
}
function nextSaturday() {
  let d = addDays(berlinNow().slice(0, 10), 3);
  while (new Date(`${d}T00:00:00Z`).getUTCDay() !== 6) d = addDays(d, 1);
  return d;
}

async function startServer(envOverrides = {}) {
  const cfg = loadConfig({
    NODE_ENV: "test",
    PGLITE_DIR: "memory",
    ONLINE_BOOKING: "true",
    ADMIN_ONLINE_BOOKING: "true",
    CUSTOMER_ONLINE_BOOKING: "true",
    ADMIN_PASSWORD,
    SESSION_SECRET: "x".repeat(40),
    PAYMENT_PROVIDER: "mock",
    PUBLIC_URL: "http://127.0.0.1",
    ...envOverrides,
  });
  const db = cfg.features.onlineBooking ? await createDb(cfg) : null;
  if (db) await migrate(db);
  const app = createApp(cfg, db);
  const server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  return {
    cfg,
    db,
    base,
    async close() {
      await new Promise((r) => server.close(r));
      if (db) await db.close();
    },
  };
}

const json = (body) => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

function customerBody(date, overrides = {}) {
  return {
    date,
    slotIndex: 1,
    slotCount: 1,
    lanes: [1],
    name: "Max Mustermann",
    email: "max@example.com",
    phone: "0221 123456",
    partySize: 4,
    acceptTerms: true,
    lang: "de",
    ...overrides,
  };
}

async function adminLogin(base) {
  const res = await fetch(`${base}/api/admin/login`, json({ password: ADMIN_PASSWORD }));
  assert.equal(res.status, 200);
  const cookie = res.headers.get("set-cookie").split(";")[0];
  const headers = { "Content-Type": "application/json", Cookie: cookie, "X-Requested-With": "gk-admin" };
  return {
    get: (p) => fetch(`${base}${p}`, { headers }),
    send: (method, p, body) =>
      fetch(`${base}${p}`, { method, headers, body: body ? JSON.stringify(body) : undefined }),
  };
}

let s;
before(async () => {
  s = await startServer();
});
after(async () => {
  await s.close();
});

test("config exposes the three flags", async () => {
  const cfg = await (await fetch(`${s.base}/api/config`)).json();
  assert.deepEqual(cfg.flags, {
    online_booking: true,
    admin_online_booking: true,
    customer_online_booking: true,
  });
  assert.equal(cfg.payment.depositCents, 9000);
});

test("customer booking: pay (mock) -> confirmed, lane is then blocked", async () => {
  const date = nextMonday();
  const create = await fetch(`${s.base}/api/bookings`, json(customerBody(date)));
  assert.equal(create.status, 201);
  const created = await create.json();
  assert.equal(created.booking.status, "pending_payment");
  assert.equal(created.payment.type, "redirect");

  // Pending already blocks lane 1 for the same slot
  const dup = await fetch(`${s.base}/api/bookings`, json(customerBody(date)));
  assert.equal(dup.status, 409);
  // ... but lane 2 and other slots stay free
  const other = await fetch(`${s.base}/api/bookings`, json(customerBody(date, { lanes: [2], email: "b@example.com" })));
  assert.equal(other.status, 201);

  // Mock payment confirms it
  const payUrl = new URL(created.payment.url);
  const pay = await fetch(`${s.base}${payUrl.pathname}${payUrl.search}`, { redirect: "manual" });
  assert.equal(pay.status, 302);
  const status = await (await fetch(`${s.base}/api/bookings/status?token=${created.token}`)).json();
  assert.equal(status.booking.status, "confirmed");
  assert.equal(status.booking.paymentStatus, "paid");

  const avail = await (await fetch(`${s.base}/api/availability?date=${date}`)).json();
  assert.deepEqual(avail.slots[1].lanes, { 1: false, 2: false });
  assert.deepEqual(avail.slots[0].lanes, { 1: true, 2: true });
});

test("two requests for the same lane at once: exactly one wins", async () => {
  const date = addDays(nextMonday(), 7);
  const results = await Promise.all(
    [1, 2, 3, 4, 5].map((i) =>
      fetch(`${s.base}/api/bookings`, json(customerBody(date, { email: `p${i}@example.com`, slotIndex: 2 })))
    )
  );
  const codes = results.map((r) => r.status).sort();
  assert.deepEqual(codes, [201, 409, 409, 409, 409]);
});

test("overlapping 4-hour booking collides with a 2-hour one", async () => {
  const date = addDays(nextMonday(), 14);
  const a = await fetch(`${s.base}/api/bookings`, json(customerBody(date, { slotIndex: 1 })));
  assert.equal(a.status, 201);
  const b = await fetch(`${s.base}/api/bookings`, json(customerBody(date, { slotIndex: 0, slotCount: 2, email: "z@example.com" })));
  assert.equal(b.status, 409);
});

test("weekend rule is enforced by the API", async () => {
  const sat = nextSaturday();
  const few = await fetch(`${s.base}/api/bookings`, json(customerBody(sat, { partySize: 5 })));
  assert.equal(few.status, 422);
  assert.equal((await few.json()).fields.partySize, "weekendMin");
  const ok = await fetch(`${s.base}/api/bookings`, json(customerBody(sat, { partySize: 8 })));
  assert.equal(ok.status, 201);
});

test("unpaid holds expire and free the lane", async () => {
  const date = addDays(nextMonday(), 21);
  const res = await fetch(`${s.base}/api/bookings`, json(customerBody(date, { slotIndex: 3 })));
  assert.equal(res.status, 201);
  await s.db.query(`UPDATE bookings SET hold_expires_at = now() - interval '1 minute' WHERE status = 'pending_payment'`);
  const avail = await (await fetch(`${s.base}/api/availability?date=${date}`)).json();
  assert.equal(avail.slots[3].lanes[1], true);
});

test("admin endpoints need a login and the header", async () => {
  assert.equal((await fetch(`${s.base}/api/admin/bookings`)).status, 401);
  assert.equal((await fetch(`${s.base}/api/admin/login`, json({ password: "nope" }))).status, 401);

  const admin = await adminLogin(s.base);
  assert.equal((await admin.get("/api/admin/bookings")).status, 200);

  // Cookie without the CSRF header is rejected for writes
  const login = await fetch(`${s.base}/api/admin/login`, json({ password: ADMIN_PASSWORD }));
  const cookie = login.headers.get("set-cookie").split(";")[0];
  const noHeader = await fetch(`${s.base}/api/admin/bookings`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: "{}",
  });
  assert.equal(noHeader.status, 403);
});

test("admin can create, move, mark paid, cancel and delete", async () => {
  const admin = await adminLogin(s.base);
  const date = addDays(nextMonday(), 28);

  const created = await admin.send("POST", "/api/admin/bookings", {
    startsAt: `${date}T20:00`,
    endsAt: `${date}T22:00`,
    lanes: [1, 2],
    name: "Stammtisch",
    phone: "0170 1234567",
    partySize: 10,
    status: "pending_payment",
  });
  assert.equal(created.status, 201);
  const booking = (await created.json()).booking;
  assert.deepEqual(booking.lanes, [1, 2]);
  assert.equal(booking.status, "pending_payment");

  // A walk-in extension: move the end of the last slot past midnight
  const moved = await admin.send("PATCH", `/api/admin/bookings/${booking.id}`, { endsAt: `${addDays(date, 1)}T00:30` });
  assert.equal((await moved.json()).booking.endsAt, `${addDays(date, 1)}T00:30`);

  const paid = await admin.send("POST", `/api/admin/bookings/${booking.id}/mark-paid`);
  const paidBooking = (await paid.json()).booking;
  assert.equal(paidBooking.status, "confirmed");
  assert.equal(paidBooking.paymentStatus, "paid");

  // Blocking an occupied lane is refused
  const clash = await admin.send("POST", "/api/admin/bookings", {
    kind: "block", startsAt: `${date}T21:00`, endsAt: `${date}T22:00`, lanes: [2], status: "confirmed",
  });
  assert.equal(clash.status, 409);

  await admin.send("POST", `/api/admin/bookings/${booking.id}/cancel`);
  const free = await admin.send("POST", "/api/admin/bookings", {
    kind: "block", startsAt: `${date}T21:00`, endsAt: `${date}T22:00`, lanes: [2], status: "confirmed", name: "Wartung",
  });
  assert.equal(free.status, 201);

  const del = await admin.send("DELETE", `/api/admin/bookings/${booking.id}`);
  assert.equal(del.status, 200);
  assert.equal((await admin.send("DELETE", `/api/admin/bookings/${booking.id}`)).status, 404);
  assert.equal((await admin.send("PATCH", `/api/admin/bookings/not-a-uuid`, { notes: "x" })).status, 404);
});

test("status and deposit never contradict each other (confirmed <=> deposit received)", async () => {
  const admin = await adminLogin(s.base);
  const date = addDays(nextMonday(), 35);
  const create = async (hour, extra) => {
    const r = await admin.send("POST", "/api/admin/bookings", {
      startsAt: `${date}T${hour}:00`, endsAt: `${date}T${String(Number(hour) + 2).padStart(2, "0")}:00`,
      lanes: [1], name: "Konsistenz", ...extra,
    });
    assert.equal(r.status, 201);
    return (await r.json()).booking;
  };

  // created as pending -> unpaid; created as confirmed -> paid; no status given -> pending/unpaid
  const pending = await create("16", { status: "pending_payment" });
  assert.deepEqual([pending.status, pending.paymentStatus], ["pending_payment", "unpaid"]);
  const confirmed = await create("18", { status: "confirmed" });
  assert.deepEqual([confirmed.status, confirmed.paymentStatus], ["confirmed", "paid"]);
  const dflt = await create("20", {});
  assert.deepEqual([dflt.status, dflt.paymentStatus], ["pending_payment", "unpaid"]);

  const patch = async (id, body) => (await (await admin.send("PATCH", `/api/admin/bookings/${id}`, body)).json()).booking;
  // changing the status moves the payment state with it
  let b = await patch(pending.id, { status: "confirmed" });
  assert.deepEqual([b.status, b.paymentStatus], ["confirmed", "paid"]);
  b = await patch(pending.id, { status: "pending_payment" });
  assert.deepEqual([b.status, b.paymentStatus], ["pending_payment", "unpaid"]);
  // changing only the payment state moves the status with it
  b = await patch(pending.id, { paymentStatus: "paid" });
  assert.deepEqual([b.status, b.paymentStatus], ["confirmed", "paid"]);
  b = await patch(pending.id, { paymentStatus: "unpaid" });
  assert.deepEqual([b.status, b.paymentStatus], ["pending_payment", "unpaid"]);
  // contradictory input is resolved in favour of the status
  b = await patch(pending.id, { status: "pending_payment", paymentStatus: "paid" });
  assert.deepEqual([b.status, b.paymentStatus], ["pending_payment", "unpaid"]);
  // a cancelled booking that was paid stays "paid" (refund due), it is not silently changed
  b = await patch(confirmed.id, { status: "cancelled" });
  assert.deepEqual([b.status, b.paymentStatus], ["cancelled", "paid"]);
});

test("owner-made bookings without deposit get a deposit period and are released after it", async () => {
  const admin = await adminLogin(s.base);
  const date = addDays(nextMonday(), 42);
  const make = async (hour, status) => {
    const r = await admin.send("POST", "/api/admin/bookings", {
      startsAt: `${date}T${hour}:00`, endsAt: `${date}T${String(Number(hour) + 2).padStart(2, "0")}:00`,
      lanes: [2], name: "Frist", status,
    });
    assert.equal(r.status, 201);
    return (await r.json()).booking;
  };
  const days = (iso) => (new Date(iso) - Date.now()) / 86400000;

  const pending = await make("16", "pending_payment");
  assert.ok(pending.holdExpiresAt, "pending booking has a deposit deadline");
  assert.ok(days(pending.holdExpiresAt) > 4.9 && days(pending.holdExpiresAt) < 5.1);
  const confirmed = await make("18", "confirmed");
  assert.equal(confirmed.holdExpiresAt, null);

  // confirming removes the deadline, going back to "deposit pending" starts a new one
  let b = (await (await admin.send("PATCH", `/api/admin/bookings/${pending.id}`, { status: "confirmed" })).json()).booking;
  assert.equal(b.holdExpiresAt, null);
  b = (await (await admin.send("PATCH", `/api/admin/bookings/${pending.id}`, { status: "pending_payment" })).json()).booking;
  assert.ok(b.holdExpiresAt);

  // the owner can restart the period
  const before = new Date(b.holdExpiresAt).getTime();
  await new Promise((r) => setTimeout(r, 20));
  b = (await (await admin.send("PATCH", `/api/admin/bookings/${pending.id}`, { extendHold: true })).json()).booking;
  assert.ok(new Date(b.holdExpiresAt).getTime() > before);
});

test("owner can export all bookings as CSV (login required, Excel-safe)", async () => {
  const anon = await fetch(`${s.base}/api/admin/bookings/export.csv`);
  assert.equal(anon.status, 401);

  const admin = await adminLogin(s.base);
  const date = addDays(nextMonday(), 49);
  const r = await admin.send("POST", "/api/admin/bookings", {
    startsAt: `${date}T16:00`, endsAt: `${date}T18:00`, lanes: [1, 2],
    name: '=HYPERLINK("http://x")', phone: "0171; 5", notes: 'sagte "ja"', status: "confirmed", partySize: 9,
  });
  assert.equal(r.status, 201);

  const res = await admin.get("/api/admin/bookings/export.csv?lang=de");
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type"), /^text\/csv/);
  assert.match(res.headers.get("content-disposition"), /attachment; filename="goldener-kegel-buchungen-\d{4}-\d{2}-\d{2}\.csv"/);
  const bytes = new Uint8Array(await res.arrayBuffer());
  assert.deepEqual([...bytes.slice(0, 3)], [0xef, 0xbb, 0xbf], "UTF-8 BOM for Excel");
  const text = new TextDecoder("utf-8", { ignoreBOM: false }).decode(bytes);
  const lines = text.trim().split("\r\n");
  assert.match(lines[0], /^"Referenz";"Typ";"Status"/);
  const mine = lines.find((l) => l.includes(date));
  assert.ok(mine.includes('"\'=HYPERLINK(""http://x"")"'), "formula is neutralised and quotes are escaped");
  assert.ok(mine.includes('"1+2"') && mine.includes('"Bestätigt"') && mine.includes('"90,00"') && mine.includes('"sagte ""ja"""'));

  const en = await (await admin.get("/api/admin/bookings/export.csv?lang=en")).text();
  assert.match(en.split("\r\n")[0], /"Reference";"Type";"Status"/);
});

test("stripe webhook: signature required, payment confirms the booking, retries are harmless", async () => {
  const st = await startServer({
    PAYMENT_PROVIDER: "stripe",
    STRIPE_SECRET_KEY: "sk_test_x",
    STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET,
  });
  try {
    // Create a pending booking directly in the database (no Stripe call in tests)
    const date = nextMonday();
    const { createBooking } = await import("../bookings.js");
    const booking = await createBooking(st.db, {
      status: "pending_payment", source: "customer", name: "Anna", email: "anna@example.com",
      phone: "0221 1", partySize: 4, startsAt: `${date}T18:00`, endsAt: `${date}T20:00`, lanes: [1],
      depositCents: 9000, paymentProvider: "stripe",
      holdExpiresAt: new Date(Date.now() + 30 * 60000).toISOString(),
    });
    const event = JSON.stringify({
      type: "checkout.session.completed",
      data: { object: { id: "cs_test_1", payment_status: "paid", metadata: { booking_id: booking.id } } },
    });
    const signed = (secret) => {
      const t = Math.floor(Date.now() / 1000);
      const v1 = crypto.createHmac("sha256", secret).update(`${t}.${event}`).digest("hex");
      return `t=${t},v1=${v1}`;
    };
    const post = (sig) =>
      fetch(`${st.base}/api/stripe/webhook`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Stripe-Signature": sig },
        body: event,
      });

    assert.equal((await post(signed("wrong-secret"))).status, 400);
    assert.equal((await post("garbage")).status, 400);
    assert.equal((await post(signed(WEBHOOK_SECRET))).status, 200);
    assert.equal((await post(signed(WEBHOOK_SECRET))).status, 200); // Stripe retries

    const status = await (await fetch(`${st.base}/api/bookings/status?token=${booking.public_token}`)).json();
    assert.equal(status.booking.status, "confirmed");
    assert.equal(status.booking.paymentStatus, "paid");
  } finally {
    await st.close();
  }
});

test("late payment after the hold expired and the lane was re-booked is flagged for a refund", async () => {
  const st = await startServer({
    PAYMENT_PROVIDER: "stripe", STRIPE_SECRET_KEY: "sk_test_x", STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET,
  });
  try {
    const date = nextMonday();
    const { createBooking, confirmPayment, expireStale } = await import("../bookings.js");
    const mk = (email) => ({
      status: "pending_payment", source: "customer", name: "X", email, phone: "0221 1", partySize: 4,
      startsAt: `${date}T18:00`, endsAt: `${date}T20:00`, lanes: [1], depositCents: 9000,
      paymentProvider: "stripe", holdExpiresAt: new Date(Date.now() + 60000).toISOString(),
    });
    const first = await createBooking(st.db, mk("first@example.com"));
    await st.db.query(`UPDATE bookings SET hold_expires_at = now() - interval '1 minute' WHERE id = $1`, [first.id]);
    await expireStale(st.db);
    await createBooking(st.db, mk("second@example.com")); // someone else takes the lane

    const result = await confirmPayment(st.db, first.id);
    assert.equal(result.conflict, true);
    assert.equal(result.booking.status, "expired");
    assert.equal(result.booking.payment_status, "paid");
    assert.equal(result.booking.needs_attention, true);
  } finally {
    await st.close();
  }
});

test("flags off: no database, API answers 404, site still reachable", async () => {
  const off = await startServer({ ONLINE_BOOKING: "false" });
  try {
    assert.equal(off.db, null);
    const cfg = await (await fetch(`${off.base}/api/config`)).json();
    assert.deepEqual(cfg.flags, { online_booking: false, admin_online_booking: false, customer_online_booking: false });
    assert.equal((await fetch(`${off.base}/api/availability?date=2030-01-01`)).status, 404);
    assert.equal((await fetch(`${off.base}/api/bookings`, json({}))).status, 404);
    assert.equal((await fetch(`${off.base}/api/admin/login`, json({ password: ADMIN_PASSWORD }))).status, 404);
  } finally {
    await off.close();
  }
});

test("customer flag off but admin on: owner can manage, customers cannot book", async () => {
  const only = await startServer({ CUSTOMER_ONLINE_BOOKING: "false" });
  try {
    const cfg = await (await fetch(`${only.base}/api/config`)).json();
    assert.equal(cfg.flags.admin_online_booking, true);
    assert.equal(cfg.flags.customer_online_booking, false);
    assert.equal((await fetch(`${only.base}/api/bookings`, json(customerBody(nextMonday())))).status, 404);
    const admin = await adminLogin(only.base);
    assert.equal((await admin.get("/api/admin/bookings")).status, 200);
  } finally {
    await only.close();
  }
});

test("misconfigured admin (weak password) disables only the admin feature", async () => {
  const weak = await startServer({ ADMIN_PASSWORD: "short" });
  try {
    const cfg = await (await fetch(`${weak.base}/api/config`)).json();
    assert.equal(cfg.flags.admin_online_booking, false);
    assert.equal(cfg.flags.customer_online_booking, true);
  } finally {
    await weak.close();
  }
});

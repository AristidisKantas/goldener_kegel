// Data layer for bookings. All writes that touch lanes run in a transaction; the database's
// exclusion constraint is the final guard against double booking.
import crypto from "node:crypto";
import {
  LANES,
  SLOTS,
  addDays,
  slotRange,
} from "../shared/booking-rules.js";

export class SlotTakenError extends Error {
  constructor() {
    super("slot_taken");
    this.code = "slot_taken";
  }
}

const REF_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O/1/I/L
const isExclusionViolation = (err) => err?.code === "23P01";
const isUniqueViolation = (err) => err?.code === "23505";

function makeRef() {
  const bytes = crypto.randomBytes(6);
  return "GK-" + [...bytes].map((b) => REF_ALPHABET[b % REF_ALPHABET.length]).join("");
}
const makeToken = () => crypto.randomBytes(18).toString("base64url");

const TS = (col) => `to_char(${col}, 'YYYY-MM-DD"T"HH24:MI')`;
const SELECT_BOOKING = `
  SELECT b.id, b.public_token, b.ref, b.kind, b.status, b.source, b.lang,
         b.customer_name, b.customer_email, b.customer_phone, b.party_size,
         b.notes, b.admin_note,
         ${TS("b.starts_at")} AS starts_at, ${TS("b.ends_at")} AS ends_at,
         b.deposit_cents, b.payment_provider, b.payment_status, b.stripe_session_id,
         b.paid_at, b.needs_attention, b.hold_expires_at, b.created_at, b.updated_at,
         (SELECT string_agg(bl.lane::text, ',' ORDER BY bl.lane)
            FROM booking_lanes bl WHERE bl.booking_id = b.id) AS lanes
    FROM bookings b`;

function mapRow(row) {
  if (!row) return null;
  return { ...row, lanes: row.lanes ? row.lanes.split(",").map(Number) : [] };
}

// Slots that block a lane while a booking is pending or confirmed.
const isActiveStatus = (status) => status === "pending_payment" || status === "confirmed";

// ---------- availability ----------

export async function getAvailability(db, dateStr) {
  const from = `${dateStr}T00:00`;
  const to = `${addDays(dateStr, 1)}T06:00`;
  const rows = await db.query(
    `SELECT bl.lane, ${TS("bl.starts_at")} AS starts_at, ${TS("bl.ends_at")} AS ends_at
       FROM booking_lanes bl
      WHERE bl.active AND bl.starts_at < $2::timestamp AND bl.ends_at > $1::timestamp`,
    [from, to]
  );
  return SLOTS.map((slot) => {
    const range = slotRange(dateStr, slot.index, 1);
    const lanes = {};
    for (const lane of LANES) {
      lanes[lane] = !rows.some(
        (r) => r.lane === lane && r.starts_at < range.endsAt && r.ends_at > range.startsAt
      );
    }
    return { index: slot.index, start: slot.start, end: slot.end, startsAt: range.startsAt, lanes };
  });
}

// ---------- create ----------

export async function createBooking(db, input) {
  const {
    kind = "booking",
    status,
    source,
    lang = "de",
    name = null,
    email = null,
    phone = null,
    partySize = null,
    notes = null,
    adminNote = null,
    startsAt,
    endsAt,
    lanes,
    depositCents = 0,
    paymentProvider = null,
    paymentStatus = "unpaid",
    holdExpiresAt = null,
  } = input;

  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await db.tx(async (q) => {
        const [{ id }] = await q(
          `INSERT INTO bookings
             (public_token, ref, kind, status, source, lang, customer_name, customer_email,
              customer_phone, party_size, notes, admin_note, starts_at, ends_at, deposit_cents,
              payment_provider, payment_status, paid_at, hold_expires_at)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::timestamp,$14::timestamp,$15,$16,$17,
                   CASE WHEN $17 = 'paid' THEN now() END,
                   CASE WHEN $18::timestamptz IS NULL THEN NULL
                        ELSE LEAST($18::timestamptz, ($13::timestamp AT TIME ZONE 'Europe/Berlin')) END)
           RETURNING id`,
          [
            makeToken(), makeRef(), kind, status, source, lang, name, email, phone, partySize,
            notes, adminNote, startsAt, endsAt, depositCents, paymentProvider, paymentStatus,
            holdExpiresAt,
          ]
        );
        for (const lane of lanes) {
          await q(
            `INSERT INTO booking_lanes (booking_id, lane, starts_at, ends_at, active)
             VALUES ($1, $2, $3::timestamp, $4::timestamp, $5)`,
            [id, lane, startsAt, endsAt, isActiveStatus(status)]
          );
        }
        return mapRow((await q(`${SELECT_BOOKING} WHERE b.id = $1`, [id]))[0]);
      });
    } catch (err) {
      if (isExclusionViolation(err)) throw new SlotTakenError();
      if (isUniqueViolation(err) && attempt < 2) continue; // ref/token collision: retry
      throw err;
    }
  }
  throw new Error("could not create booking");
}

// ---------- read ----------

export async function getBookingById(db, id) {
  return mapRow((await db.query(`${SELECT_BOOKING} WHERE b.id = $1`, [id]))[0]);
}

export async function getBookingByToken(db, token) {
  return mapRow((await db.query(`${SELECT_BOOKING} WHERE b.public_token = $1`, [token]))[0]);
}

export async function getBookingBySession(db, sessionId) {
  return mapRow(
    (await db.query(`${SELECT_BOOKING} WHERE b.stripe_session_id = $1`, [sessionId]))[0]
  );
}

export async function listBookings(db, { from, to, status, q, includeCancelled = true, limit = 500 } = {}) {
  const where = [];
  const params = [];
  if (from) {
    params.push(`${from}T00:00`);
    where.push(`b.ends_at > $${params.length}::timestamp`);
  }
  if (to) {
    params.push(`${addDays(to, 1)}T00:00`);
    where.push(`b.starts_at < $${params.length}::timestamp`);
  }
  if (status) {
    params.push(status);
    where.push(`b.status = $${params.length}`);
  } else if (!includeCancelled) {
    where.push(`b.status IN ('pending_payment','confirmed')`);
  }
  if (q) {
    params.push(`%${q.toLowerCase()}%`);
    const n = params.length;
    where.push(
      `(lower(b.customer_name) LIKE $${n} OR lower(b.customer_email) LIKE $${n}
        OR lower(b.customer_phone) LIKE $${n} OR lower(b.ref) LIKE $${n})`
    );
  }
  const sql = `${SELECT_BOOKING} ${where.length ? "WHERE " + where.join(" AND ") : ""}
               ORDER BY b.starts_at ASC, b.created_at ASC ${limit ? `LIMIT ${Number(limit)}` : ""}`;
  return (await db.query(sql, params)).map(mapRow);
}

// ---------- update ----------

// Changes details/time/lanes/status. Lanes are re-checked by the exclusion constraint.
export async function updateBooking(db, id, patch) {
  try {
    return await db.tx(async (q) => {
      const [current] = await q(
        `SELECT id, kind, status, ${TS("starts_at")} AS starts_at, ${TS("ends_at")} AS ends_at,
                payment_status
           FROM bookings WHERE id = $1 FOR UPDATE`,
        [id]
      );
      if (!current) return null;

      let status = patch.status ?? current.status;
      const startsAt = patch.startsAt ?? current.starts_at;
      const endsAt = patch.endsAt ?? current.ends_at;
      let paymentStatus = patch.paymentStatus ?? current.payment_status;

      // A booking can never be "deposit pending" and "paid" at the same time:
      // confirmed <=> deposit received, pending_payment <=> deposit not received.
      // (cancelled/expired keep their payment state: paid + cancelled = refund due.)
      if (current.kind === "booking") {
        if (patch.status === "confirmed") paymentStatus = "paid";
        else if (patch.status === "pending_payment") paymentStatus = "unpaid";
        else if (patch.status === undefined && patch.paymentStatus) {
          if (patch.paymentStatus === "paid" && current.status === "pending_payment") status = "confirmed";
          if (patch.paymentStatus === "unpaid" && current.status === "confirmed") status = "pending_payment";
        }
      }

      const fields = {
        status,
        starts_at: startsAt,
        ends_at: endsAt,
        payment_status: paymentStatus,
      };
      if ("name" in patch) fields.customer_name = patch.name;
      if ("email" in patch) fields.customer_email = patch.email;
      if ("phone" in patch) fields.customer_phone = patch.phone;
      if ("partySize" in patch) fields.party_size = patch.partySize;
      if ("notes" in patch) fields.notes = patch.notes;
      if ("adminNote" in patch) fields.admin_note = patch.adminNote;
      if ("depositCents" in patch) fields.deposit_cents = patch.depositCents;
      if ("needsAttention" in patch) fields.needs_attention = patch.needsAttention;
      if (paymentStatus === "paid" && current.payment_status !== "paid") fields.paid_at = new Date();
      if (status !== "pending_payment") fields.hold_expires_at = null;
      else if (patch.holdExpiresAt) {
        // new deposit period, but never later than the start of the booking
        fields.hold_expires_at = patch.holdExpiresAt;
      }

      const cols = Object.keys(fields);
      const sets = cols.map((c, i) => {
        const cast = c === "starts_at" || c === "ends_at" ? "::timestamp" : "";
        return `${c} = $${i + 2}${cast}`;
      });
      await q(`UPDATE bookings SET ${sets.join(", ")}, updated_at = now() WHERE id = $1`, [
        id,
        ...cols.map((c) => fields[c]),
      ]);
      if (status === "pending_payment" && patch.holdExpiresAt) {
        await q(
          `UPDATE bookings
              SET hold_expires_at = LEAST(hold_expires_at, (starts_at AT TIME ZONE 'Europe/Berlin'))
            WHERE id = $1`,
          [id]
        );
      }

      // Rebuild the lane rows (lane set may have changed) with the new times and activity.
      let lanes = patch.lanes;
      if (!lanes) {
        const existing = await q(`SELECT lane FROM booking_lanes WHERE booking_id = $1`, [id]);
        lanes = existing.map((r) => r.lane);
      }
      await q(`DELETE FROM booking_lanes WHERE booking_id = $1`, [id]);
      for (const lane of lanes) {
        await q(
          `INSERT INTO booking_lanes (booking_id, lane, starts_at, ends_at, active)
           VALUES ($1, $2, $3::timestamp, $4::timestamp, $5)`,
          [id, lane, startsAt, endsAt, isActiveStatus(status)]
        );
      }
      return mapRow((await q(`${SELECT_BOOKING} WHERE b.id = $1`, [id]))[0]);
    });
  } catch (err) {
    if (isExclusionViolation(err)) throw new SlotTakenError();
    throw err;
  }
}

export async function deleteBooking(db, id) {
  const rows = await db.query(`DELETE FROM bookings WHERE id = $1 RETURNING id`, [id]);
  return rows.length > 0;
}

export async function setStripeSession(db, id, sessionId) {
  await db.query(`UPDATE bookings SET stripe_session_id = $2, updated_at = now() WHERE id = $1`, [
    id,
    sessionId,
  ]);
}

// ---------- expiry ----------

// Releases unpaid reservations whose hold time ran out. Returns the expired ids.
export async function expireStale(db) {
  return db.tx(async (q) => {
    const rows = await q(
      `UPDATE bookings SET status = 'expired', updated_at = now()
        WHERE status = 'pending_payment' AND hold_expires_at IS NOT NULL AND hold_expires_at < now()
        RETURNING id`
    );
    if (rows.length) {
      await q(`UPDATE booking_lanes SET active = false WHERE booking_id IN (
                 SELECT id FROM bookings WHERE status = 'expired')`);
    }
    return rows.map((r) => r.id);
  });
}

// ---------- payment confirmation (webhook / admin) ----------

// Marks a booking as paid. Safe to call more than once (webhooks are retried).
// Returns { booking, changed, conflict }.
export async function confirmPayment(db, bookingId) {
  return db.tx(async (q) => {
    const [row] = await q(
      `SELECT id, status, payment_status FROM bookings WHERE id = $1 FOR UPDATE`,
      [bookingId]
    );
    if (!row) return { booking: null, changed: false, conflict: false };

    if (row.status === "confirmed" && row.payment_status === "paid") {
      return { booking: mapRow((await q(`${SELECT_BOOKING} WHERE b.id = $1`, [bookingId]))[0]), changed: false, conflict: false };
    }

    let conflict = false;
    let status = "confirmed";
    if (row.status === "cancelled") {
      // Cancelled by the owner but paid anyway: keep it cancelled, flag it for a refund.
      status = "cancelled";
      conflict = true;
    } else if (row.status === "expired") {
      // Paid after the hold ran out: try to take the slot back.
      await q("SAVEPOINT reactivate");
      try {
        await q(`UPDATE booking_lanes SET active = true WHERE booking_id = $1`, [bookingId]);
        await q("RELEASE SAVEPOINT reactivate");
      } catch (err) {
        if (!isExclusionViolation(err)) throw err;
        await q("ROLLBACK TO SAVEPOINT reactivate");
        conflict = true;
        status = row.status;
      }
    }

    await q(
      `UPDATE bookings
          SET status = $2, payment_status = 'paid', paid_at = COALESCE(paid_at, now()),
              hold_expires_at = NULL, needs_attention = $3, updated_at = now()
        WHERE id = $1`,
      [bookingId, status, conflict]
    );
    return {
      booking: mapRow((await q(`${SELECT_BOOKING} WHERE b.id = $1`, [bookingId]))[0]),
      changed: true,
      conflict,
    };
  });
}

export async function cancelBooking(db, id) {
  return updateBooking(db, id, { status: "cancelled" });
}

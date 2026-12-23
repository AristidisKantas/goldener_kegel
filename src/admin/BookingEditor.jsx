import React, { useState } from "react";
import styles from "./Admin.module.scss";
import { api } from "../api";
import { SLOTS, addDays, formatPrice, slotRange } from "../../shared/booking-rules.js";

const hhmm = (iso) => iso.slice(11, 16);

// start/end ("YYYY-MM-DDTHH:MM") from a date and two times; an end at or before the start
// means "after midnight" (next day).
function toRange(date, from, to) {
  const startsAt = `${date}T${from}`;
  const endDate = to <= from ? addDays(date, 1) : date;
  return { startsAt, endsAt: `${endDate}T${to}` };
}

const FIELD_LABELS = {
  startsAt: "Beginn",
  endsAt: "Ende",
  lanes: "Bahn",
  name: "Name",
  email: "E-Mail",
  phone: "Telefon",
  partySize: "Personen",
  notes: "Hinweis",
  adminNote: "Interne Notiz",
};

const BookingEditor = ({ booking, draft, onClose, onSaved }) => {
  const isNew = !booking;
  const initialStart = booking?.startsAt ?? draft?.startsAt ?? `${draft?.date}T${SLOTS[0].start}`;
  const initialEnd = booking?.endsAt ?? draft?.endsAt ?? slotRange(draft?.date, 0, 1)?.endsAt;

  const [form, setForm] = useState({
    kind: booking?.kind ?? draft?.kind ?? "booking",
    date: initialStart.slice(0, 10),
    from: hhmm(initialStart),
    to: hhmm(initialEnd),
    lanes: booking?.lanes ?? draft?.lanes ?? [1],
    name: booking?.name ?? "",
    phone: booking?.phone ?? "",
    email: booking?.email ?? "",
    partySize: booking?.partySize ?? "",
    notes: booking?.notes ?? "",
    adminNote: booking?.adminNote ?? "",
    status: booking?.status ?? "confirmed",
    depositPaid: booking ? booking.paymentStatus === "paid" : false,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const toggleLane = (lane) =>
    setForm((f) => ({
      ...f,
      lanes: f.lanes.includes(lane) ? f.lanes.filter((l) => l !== lane) : [...f.lanes, lane].sort(),
    }));
  const applySlot = (index) => {
    const slot = SLOTS[index];
    setForm((f) => ({ ...f, from: slot.start, to: slot.end === "24:00" ? "00:00" : slot.end }));
  };

  const run = async (fn) => {
    setBusy(true);
    setError("");
    try {
      await fn();
      onSaved();
    } catch (err) {
      if (err.status === 409) setError("Diese Bahn ist zu dieser Zeit schon belegt.");
      else if (err.status === 422 && err.data?.fields) {
        const names = Object.keys(err.data.fields).map((k) => FIELD_LABELS[k] || k);
        setError(`Bitte prüfen: ${names.join(", ")}`);
      } else if (err.status === 401) setError("Sitzung abgelaufen – bitte neu anmelden.");
      else setError("Speichern fehlgeschlagen.");
    } finally {
      setBusy(false);
    }
  };

  const payload = () => {
    const { startsAt, endsAt } = toRange(form.date, form.from, form.to);
    return {
      kind: form.kind,
      startsAt,
      endsAt,
      lanes: form.lanes,
      name: form.name,
      phone: form.phone,
      email: form.email,
      partySize: form.partySize === "" ? null : Number(form.partySize),
      notes: form.notes,
      adminNote: form.adminNote,
      status: form.status,
    };
  };

  const save = (e) => {
    e.preventDefault();
    if (form.lanes.length === 0) return setError("Bitte mindestens eine Bahn wählen.");
    run(async () => {
      if (isNew) {
        await api("/api/admin/bookings", {
          method: "POST",
          admin: true,
          body: { ...payload(), depositPaid: form.depositPaid },
        });
      } else {
        await api(`/api/admin/bookings/${booking.id}`, {
          method: "PATCH",
          admin: true,
          body: { ...payload(), paymentStatus: form.depositPaid ? "paid" : "unpaid" },
        });
      }
    });
  };

  const action = (path, method = "POST") =>
    run(() => api(`/api/admin/bookings/${booking.id}${path}`, { method, admin: true }));

  const isBlock = form.kind === "block";

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-label="Buchung bearbeiten">
      <form className={styles.editor} onSubmit={save}>
        <div className={styles.editorHead}>
          <h2>
            {isNew ? (isBlock ? "Bahn sperren" : "Neue Buchung") : isBlock ? "Sperre" : `Buchung ${booking.ref}`}
          </h2>
          <button type="button" className={styles.close} onClick={onClose} aria-label="Schließen">
            ✕
          </button>
        </div>

        {booking?.needsAttention && (
          <p className={styles.errorBox}>
            Achtung: Zahlung eingegangen, aber die Bahn war nicht mehr frei (oder die Buchung wurde storniert). Bitte
            in Stripe erstatten oder Kunden kontaktieren.{" "}
            <button type="button" onClick={() => run(() => api(`/api/admin/bookings/${booking.id}`, { method: "PATCH", admin: true, body: { needsAttention: false } }))}>
              Erledigt
            </button>
          </p>
        )}

        <div className={styles.row3}>
          <label>
            <span>Datum</span>
            <input type="date" value={form.date} onChange={set("date")} required />
          </label>
          <label>
            <span>Von</span>
            <input type="time" value={form.from} onChange={set("from")} required />
          </label>
          <label>
            <span>Bis</span>
            <input type="time" value={form.to} onChange={set("to")} required />
          </label>
        </div>
        <div className={styles.chips}>
          {SLOTS.map((s) => (
            <button key={s.index} type="button" onClick={() => applySlot(s.index)}>
              {s.start}–{s.end}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setForm((f) => ({ ...f, to: f.to === "00:00" ? "01:00" : f.to }))}
            title="Letzten Slot spontan verlängern"
          >
            Verlängern
          </button>
        </div>
        <p className={styles.small}>Ende nach Mitternacht (z. B. 00:30) = automatisch am Folgetag.</p>

        <fieldset className={styles.lanes}>
          <legend>Bahn</legend>
          {[1, 2].map((lane) => (
            <label key={lane} className={styles.inline}>
              <input type="checkbox" checked={form.lanes.includes(lane)} onChange={() => toggleLane(lane)} />
              Bahn {lane}
            </label>
          ))}
        </fieldset>

        <div className={styles.row2}>
          <label>
            <span>{isBlock ? "Titel (z. B. Wartung, Firmenfeier)" : "Name"}</span>
            <input value={form.name} onChange={set("name")} required={!isBlock} />
          </label>
          {!isBlock && (
            <label>
              <span>Personen</span>
              <input type="number" min="1" value={form.partySize} onChange={set("partySize")} />
            </label>
          )}
        </div>

        {!isBlock && (
          <div className={styles.row2}>
            <label>
              <span>Telefon</span>
              <input type="tel" value={form.phone} onChange={set("phone")} />
            </label>
            <label>
              <span>E-Mail</span>
              <input type="email" value={form.email} onChange={set("email")} />
            </label>
          </div>
        )}

        {!isBlock && (
          <label>
            <span>Hinweis des Kunden</span>
            <textarea rows="2" value={form.notes} onChange={set("notes")} />
          </label>
        )}
        <label>
          <span>Interne Notiz</span>
          <textarea rows="2" value={form.adminNote} onChange={set("adminNote")} />
        </label>

        {!isBlock && (
          <div className={styles.row2}>
            <label>
              <span>Status</span>
              <select value={form.status} onChange={set("status")}>
                <option value="pending_payment">Anzahlung offen</option>
                <option value="confirmed">Bestätigt</option>
                {!isNew && <option value="cancelled">Storniert</option>}
                {!isNew && <option value="expired">Abgelaufen</option>}
              </select>
            </label>
            <label className={`${styles.inline} ${styles.paid}`}>
              <input
                type="checkbox"
                checked={form.depositPaid}
                onChange={(e) => setForm((f) => ({ ...f, depositPaid: e.target.checked }))}
              />
              Anzahlung erhalten ({formatPrice(booking?.depositCents ?? 9000)})
            </label>
          </div>
        )}

        {booking && (
          <p className={styles.small}>
            Quelle: {booking.source === "customer" ? "Online-Buchung" : "Admin"} · Zahlung: {booking.paymentProvider || "–"} ·
            angelegt {booking.createdAt?.slice(0, 16).replace("T", " ")}
          </p>
        )}

        {error && <p className={styles.errorBox}>{error}</p>}

        <div className={styles.editorActions}>
          <button type="submit" className="btn btnPrimary" disabled={busy}>
            Speichern
          </button>
          {booking && !isBlock && booking.paymentStatus !== "paid" && (
            <button type="button" className="btn btnDark" disabled={busy} onClick={() => action("/mark-paid")}>
              Anzahlung erhalten &amp; bestätigen
            </button>
          )}
          {booking && booking.status !== "cancelled" && (
            <button type="button" className="btn btnGhost" disabled={busy} onClick={() => confirm("Wirklich stornieren? Die Bahn wird wieder frei. Eine Rückerstattung musst du ggf. selbst veranlassen.") && action("/cancel")}>
              Stornieren
            </button>
          )}
          {booking && (
            <button type="button" className={styles.danger} disabled={busy} onClick={() => confirm("Endgültig löschen?") && action("", "DELETE")}>
              Löschen
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

export default BookingEditor;

import React, { useState } from "react";
import styles from "./Admin.module.scss";
import { api } from "../api";
import { useLanguage } from "../i18n/useLanguage";
import { useFlags } from "../flags/useFlags";
import { formatDateTime } from "../booking/format";
import { SLOTS, addDays, formatPrice, slotRange } from "../../shared/booking-rules.js";

const hhmm = (iso) => iso.slice(11, 16);

// start/end ("YYYY-MM-DDTHH:MM") from a date and two times; an end at or before the start
// means "after midnight" (next day).
function toRange(date, from, to) {
  const startsAt = `${date}T${from}`;
  const endDate = to <= from ? addDays(date, 1) : date;
  return { startsAt, endsAt: `${endDate}T${to}` };
}

const FIELD_KEYS = {
  startsAt: "edit.from",
  endsAt: "edit.to",
  lanes: "edit.lane",
  name: "edit.name",
  email: "edit.email",
  phone: "edit.phone",
  partySize: "edit.people",
  notes: "edit.customerNote",
  adminNote: "edit.adminNote",
};

const BookingEditor = ({ booking, draft, onClose, onSaved }) => {
  const { t, lang } = useLanguage();
  const { payment } = useFlags();
  const holdDays = payment?.cashHoldDays ?? 5;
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
    status: booking?.status ?? (draft?.kind === "block" ? "confirmed" : "pending_payment"),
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
      if (err.status === 409) setError(t("edit.err.taken"));
      else if (err.status === 422 && err.data?.fields) {
        const names = Object.keys(err.data.fields).map((k) => (FIELD_KEYS[k] ? t(FIELD_KEYS[k]) : k));
        setError(t("edit.err.check", { fields: names.join(", ") }));
      } else if (err.status === 401) setError(t("edit.err.session"));
      else setError(t("edit.err.save"));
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
    if (form.lanes.length === 0) return setError(t("edit.err.noLane"));
    run(async () => {
      if (isNew) {
        await api("/api/admin/bookings", {
          method: "POST",
          admin: true,
          body: payload(),
        });
      } else {
        await api(`/api/admin/bookings/${booking.id}`, {
          method: "PATCH",
          admin: true,
          body: payload(),
        });
      }
    });
  };

  const action = (path, method = "POST") =>
    run(() => api(`/api/admin/bookings/${booking.id}${path}`, { method, admin: true }));

  const isBlock = form.kind === "block";

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-label={t("edit.aria")}>
      <form className={styles.editor} onSubmit={save}>
        <div className={styles.editorHead}>
          <h2>
            {isNew
              ? isBlock
                ? t("edit.titleBlockNew")
                : t("edit.titleNew")
              : isBlock
                ? t("edit.titleBlock")
                : t("edit.title", { ref: booking.ref })}
          </h2>
          <button type="button" className={styles.close} onClick={onClose} aria-label={t("edit.close")}>
            ✕
          </button>
        </div>

        {booking?.needsAttention && (
          <p className={styles.errorBox}>
            {t("edit.attention")}{" "}
            <button type="button" onClick={() => run(() => api(`/api/admin/bookings/${booking.id}`, { method: "PATCH", admin: true, body: { needsAttention: false } }))}>
              {t("edit.attentionDone")}
            </button>
          </p>
        )}

        <div className={styles.row3}>
          <label>
            <span>{t("edit.date")}</span>
            <input type="date" value={form.date} onChange={set("date")} required />
          </label>
          <label>
            <span>{t("edit.from")}</span>
            <input type="time" value={form.from} onChange={set("from")} required />
          </label>
          <label>
            <span>{t("edit.to")}</span>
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
            title={t("edit.extendTitle")}
          >
            {t("edit.extend")}
          </button>
        </div>
        <p className={styles.small}>{t("edit.midnightHint")}</p>

        <fieldset className={styles.lanes}>
          <legend>{t("edit.lane")}</legend>
          {[1, 2].map((lane) => (
            <label key={lane} className={styles.inline}>
              <input type="checkbox" checked={form.lanes.includes(lane)} onChange={() => toggleLane(lane)} />
              {t("edit.laneN", { n: lane })}
            </label>
          ))}
        </fieldset>

        <div className={styles.row2}>
          <label>
            <span>{isBlock ? t("edit.blockTitle") : t("edit.name")}</span>
            <input value={form.name} onChange={set("name")} required={!isBlock} />
          </label>
          {!isBlock && (
            <label>
              <span>{t("edit.people")}</span>
              <input type="number" min="1" value={form.partySize} onChange={set("partySize")} />
            </label>
          )}
        </div>

        {!isBlock && (
          <div className={styles.row2}>
            <label>
              <span>{t("edit.phone")}</span>
              <input type="tel" value={form.phone} onChange={set("phone")} />
            </label>
            <label>
              <span>{t("edit.email")}</span>
              <input type="email" value={form.email} onChange={set("email")} />
            </label>
          </div>
        )}

        {!isBlock && (
          <label>
            <span>{t("edit.customerNote")}</span>
            <textarea rows="2" value={form.notes} onChange={set("notes")} />
          </label>
        )}
        <label>
          <span>{t("edit.adminNote")}</span>
          <textarea rows="2" value={form.adminNote} onChange={set("adminNote")} />
        </label>

        {!isBlock && (
          <label>
            <span>{t("edit.status")}</span>
            <select value={form.status} onChange={set("status")}>
              <option value="pending_payment">{t("admin.status.pending_payment")}</option>
              <option value="confirmed">
                {t("edit.status.confirmedPaid", { amount: formatPrice(booking?.depositCents ?? 9000) })}
              </option>
              {!isNew && <option value="cancelled">{t("admin.status.cancelled")}</option>}
              {!isNew && <option value="expired">{t("admin.status.expired")}</option>}
            </select>
          </label>
        )}

        {!isBlock && form.status === "pending_payment" && (
          <p className={styles.hint}>
            {booking?.status === "pending_payment" && booking.holdExpiresAt ? (
              <>
                {t("edit.holdUntil", { date: formatDateTime(booking.holdExpiresAt, lang) })}{" "}
                <button
                  type="button"
                  className={styles.linkBtn}
                  disabled={busy}
                  onClick={() =>
                    run(() =>
                      api(`/api/admin/bookings/${booking.id}`, {
                        method: "PATCH",
                        admin: true,
                        body: { extendHold: true },
                      })
                    )
                  }
                >
                  {t("edit.holdExtend", { days: holdDays })}
                </button>
              </>
            ) : (
              t("edit.holdInfo", { days: holdDays })
            )}
          </p>
        )}

        {booking && (
          <p className={styles.small}>
            {t("edit.source", {
              source: booking.source === "customer" ? t("edit.source.customer") : t("edit.source.admin"),
              provider: booking.paymentProvider || "–",
              created: booking.createdAt?.slice(0, 16).replace("T", " "),
            })}
          </p>
        )}

        {error && <p className={styles.errorBox}>{error}</p>}

        <div className={styles.editorActions}>
          <button type="submit" className="btn btnPrimary" disabled={busy}>
            {t("edit.save")}
          </button>
          {booking && !isBlock && booking.paymentStatus !== "paid" && (
            <button type="button" className="btn btnDark" disabled={busy} onClick={() => action("/mark-paid")}>
              {t("edit.markPaid")}
            </button>
          )}
          {booking && booking.status !== "cancelled" && (
            <button type="button" className="btn btnGhost" disabled={busy} onClick={() => confirm(t("edit.confirmCancel")) && action("/cancel")}>
              {t("edit.cancel")}
            </button>
          )}
          {booking && (
            <button type="button" className={styles.danger} disabled={busy} onClick={() => confirm(t("edit.confirmDelete")) && action("", "DELETE")}>
              {t("edit.delete")}
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

export default BookingEditor;

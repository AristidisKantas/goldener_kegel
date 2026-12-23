import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import styles from "./Admin.module.scss";
import { api } from "../api";
import { useFlags } from "../flags/useFlags";
import {
  SLOTS,
  addDays,
  berlinNow,
  formatPrice,
  slotRange,
} from "../../shared/booking-rules.js";
import { formatDay } from "../booking/format";
import BookingEditor from "./BookingEditor";

const STATUS_LABEL = {
  pending_payment: "Anzahlung offen",
  confirmed: "Bestätigt",
  cancelled: "Storniert",
  expired: "Abgelaufen",
};

const overlaps = (b, range) => b.startsAt < range.endsAt && b.endsAt > range.startsAt;

const AdminPage = () => {
  const { loaded, flags } = useFlags();
  const [authed, setAuthed] = useState(null); // null = checking
  const [view, setView] = useState("day");
  const [date, setDate] = useState(berlinNow().slice(0, 10));
  const [bookings, setBookings] = useState([]);
  const [listFilter, setListFilter] = useState("open");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState(null); // booking | {draft: ...} | null
  const [error, setError] = useState("");

  const adminOpen = loaded && flags.admin_online_booking;

  useEffect(() => {
    if (!adminOpen) return;
    api("/api/admin/session", { admin: true })
      .then(() => setAuthed(true))
      .catch(() => setAuthed(false));
  }, [adminOpen]);

  const load = useCallback(async () => {
    setError("");
    try {
      const qs = new URLSearchParams();
      if (view === "day") {
        qs.set("from", date);
        qs.set("to", date);
      } else {
        qs.set("from", berlinNow().slice(0, 10));
        if (search.trim()) qs.set("q", search.trim());
      }
      const data = await api(`/api/admin/bookings?${qs}`, { admin: true });
      setBookings(data.bookings);
    } catch (err) {
      if (err.status === 401) setAuthed(false);
      else setError("Buchungen konnten nicht geladen werden.");
    }
  }, [view, date, search]);

  useEffect(() => {
    if (authed) load();
  }, [authed, load]);

  if (!loaded) return <main className={styles.page} />;
  if (!adminOpen) {
    return (
      <main className={styles.page}>
        <div className="container">
          <p>Diese Seite ist nicht verfügbar.</p>
          <Link to="/">Zur Startseite</Link>
        </div>
      </main>
    );
  }

  const head = (
    <Helmet>
      <title>Reservierungen – Goldener Kegel</title>
      <meta name="robots" content="noindex, nofollow" />
    </Helmet>
  );

  if (authed === null) return <main className={styles.page}>{head}</main>;
  if (!authed) return <Login head={head} onDone={() => setAuthed(true)} />;

  const logout = async () => {
    await api("/api/admin/logout", { method: "POST", admin: true }).catch(() => {});
    setAuthed(false);
  };

  const attention = bookings.filter((b) => b.needsAttention);
  const dayRanges = SLOTS.map((s) => ({ slot: s, range: slotRange(date, s.index, 1) }));
  // Bookings that run past 24:00 are shown in an extra row
  const lateRange = { startsAt: `${addDays(date, 1)}T00:00`, endsAt: `${addDays(date, 1)}T06:00` };
  const lateBookings = bookings.filter((b) => b.status !== "cancelled" && b.status !== "expired" && overlaps(b, lateRange));

  const openNew = (draft) => setEditing({ draft });

  const listFilters = {
    open: (b) => b.status === "pending_payment",
    confirmed: (b) => b.status === "confirmed",
    attention: (b) => b.needsAttention,
    inactive: (b) => b.status === "cancelled" || b.status === "expired",
    all: () => true,
  };
  const listRows = bookings.filter(listFilters[listFilter] || listFilters.all);

  const cell = (lane, range) => {
    const here = bookings.filter(
      (b) => b.lanes.includes(lane) && b.status !== "cancelled" && b.status !== "expired" && overlaps(b, range)
    );
    if (here.length === 0) {
      return (
        <button
          type="button"
          className={styles.free}
          onClick={() => openNew({ date, startsAt: range.startsAt, endsAt: range.endsAt, lanes: [lane] })}
        >
          + frei
        </button>
      );
    }
    return here.map((b) => (
      <button
        key={b.id}
        type="button"
        className={`${styles.booking} ${b.kind === "block" ? styles.block : ""} ${
          b.status === "pending_payment" ? styles.pending : ""
        }`}
        onClick={() => setEditing(b)}
      >
        <strong>{b.kind === "block" ? `⛔ ${b.name || "Gesperrt"}` : b.name}</strong>
        <small>
          {b.kind === "block" ? b.adminNote || "" : `${b.partySize ?? "?"} Pers. · ${b.phone || ""}`}
        </small>
        {b.kind !== "block" && (
          <span className={styles.badges}>
            <em className={b.status === "confirmed" ? styles.ok : styles.warn}>{STATUS_LABEL[b.status]}</em>
            {b.paymentStatus === "paid" && <em className={styles.ok}>bezahlt</em>}
            {b.needsAttention && <em className={styles.alert}>Achtung</em>}
          </span>
        )}
      </button>
    ));
  };

  return (
    <main className={styles.page}>
      {head}
      <div className="container">
        <div className={styles.top}>
          <h1>Reservierungen</h1>
          <div className={styles.topActions}>
            <button type="button" className="btn btnPrimary" onClick={() => openNew({ date })}>
              + Neue Buchung
            </button>
            <button
              type="button"
              className="btn btnGhost"
              onClick={() => openNew({ date, kind: "block" })}
            >
              Bahn sperren
            </button>
            <button type="button" className="btn btnGhost" onClick={logout}>
              Abmelden
            </button>
          </div>
        </div>

        {error && <p className={styles.errorBox}>{error}</p>}

        <div className={styles.tabs} role="tablist">
          {[
            ["day", "Tagesansicht"],
            ["list", "Alle kommenden Buchungen"],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={view === key}
              className={view === key ? styles.tabActive : ""}
              onClick={() => setView(key)}
            >
              {label}
            </button>
          ))}
        </div>

        {attention.length > 0 && view === "day" && (
          <p className={styles.errorBox}>
            {attention.length} Buchung(en) brauchen deine Aufmerksamkeit (z. B. Zahlung eingegangen, Bahn aber nicht mehr frei).
          </p>
        )}

        {view === "day" ? (
          <>
            <div className={styles.dayNav}>
              <button type="button" onClick={() => setDate(addDays(date, -1))} aria-label="Vorheriger Tag">
                ←
              </button>
              <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
              <button type="button" onClick={() => setDate(addDays(date, 1))} aria-label="Nächster Tag">
                →
              </button>
              <button type="button" onClick={() => setDate(berlinNow().slice(0, 10))}>
                Heute
              </button>
              <span className={styles.dayLabel}>{formatDay(date, "de")}</span>
            </div>

            <div className={styles.grid}>
              <div className={styles.gridHead} />
              <div className={styles.gridHead}>Bahn 1</div>
              <div className={styles.gridHead}>Bahn 2</div>
              {dayRanges.map(({ slot, range }) => (
                <React.Fragment key={slot.index}>
                  <div className={styles.time}>
                    {slot.start}–{slot.end}
                  </div>
                  <div className={styles.cell}>{cell(1, range)}</div>
                  <div className={styles.cell}>{cell(2, range)}</div>
                </React.Fragment>
              ))}
              {lateBookings.length > 0 && (
                <>
                  <div className={styles.time}>nach 24:00</div>
                  {[1, 2].map((lane) => (
                    <div key={lane} className={styles.cell}>
                      {lateBookings
                        .filter((b) => b.lanes.includes(lane))
                        .map((b) => (
                          <button key={b.id} type="button" className={styles.booking} onClick={() => setEditing(b)}>
                            <strong>{b.name}</strong>
                            <small>bis {b.endsAt.slice(11)}</small>
                          </button>
                        ))}
                    </div>
                  ))}
                </>
              )}
            </div>
          </>
        ) : (
          <>
            <div className={styles.filters}>
              <select value={listFilter} onChange={(e) => setListFilter(e.target.value)}>
                <option value="open">Anzahlung offen</option>
                <option value="confirmed">Bestätigt</option>
                <option value="attention">Achtung nötig</option>
                <option value="inactive">Storniert / abgelaufen</option>
                <option value="all">Alle</option>
              </select>
              <input
                type="search"
                placeholder="Suche: Name, Telefon, E-Mail, Referenz"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Termin</th>
                    <th>Bahn</th>
                    <th>Name</th>
                    <th>Telefon</th>
                    <th>Pers.</th>
                    <th>Status</th>
                    <th>Anzahlung</th>
                    <th>Ref.</th>
                  </tr>
                </thead>
                <tbody>
                  {listRows.length === 0 && (
                    <tr>
                      <td colSpan="8">Keine Buchungen.</td>
                    </tr>
                  )}
                  {listRows.map((b) => (
                    <tr key={b.id} onClick={() => setEditing(b)} tabIndex={0} onKeyDown={(e) => e.key === "Enter" && setEditing(b)}>
                      <td>
                        {b.startsAt.slice(8, 10)}.{b.startsAt.slice(5, 7)}. {b.startsAt.slice(11)}–{b.endsAt.slice(11)}
                      </td>
                      <td>{b.lanes.join("+")}</td>
                      <td>{b.kind === "block" ? `⛔ ${b.name}` : b.name}</td>
                      <td>{b.phone}</td>
                      <td>{b.partySize ?? ""}</td>
                      <td>{STATUS_LABEL[b.status]}</td>
                      <td>{b.kind === "block" ? "" : b.paymentStatus === "paid" ? `✓ ${formatPrice(b.depositCents)}` : "offen"}</td>
                      <td>{b.ref}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {editing && (
        <BookingEditor
          key={editing.id || "new"}
          booking={editing.id ? editing : null}
          draft={editing.draft || null}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}
    </main>
  );
};

const Login = ({ head, onDone }) => {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/api/admin/login", { method: "POST", body: { password } });
      onDone();
    } catch (err) {
      setError(err.status === 429 ? "Zu viele Versuche. Bitte warte einige Minuten." : "Falsches Passwort.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className={styles.page}>
      {head}
      <div className={`container ${styles.loginWrap}`}>
        <form onSubmit={submit} className={styles.login}>
          <h1>Anmeldung</h1>
          <label>
            <span>Passwort</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              autoFocus
              required
            />
          </label>
          {error && <p className={styles.errorBox}>{error}</p>}
          <button type="submit" className="btn btnPrimary" disabled={busy}>
            {busy ? "…" : "Anmelden"}
          </button>
        </form>
      </div>
    </main>
  );
};

export default AdminPage;

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import styles from "./Admin.module.scss";
import { api } from "../api";
import { useFlags } from "../flags/useFlags";
import { useLanguage } from "../i18n/useLanguage";
import { SLOTS, addDays, berlinNow, formatPrice, slotRange } from "../../shared/booking-rules.js";
import { formatDay } from "../booking/format";
import BookingEditor from "./BookingEditor";
import MonthCalendar from "./MonthCalendar";
import { isActive, monthGrid } from "./calendarUtils";
import InstallHint from "./InstallHint";
import RulesNote from "./RulesNote";

const overlaps = (b, range) => b.startsAt < range.endsAt && b.endsAt > range.startsAt;
const REFRESH_MS = 60_000;

const AdminPage = () => {
  const { t, lang, toggleLang } = useLanguage();
  const { loaded, flags } = useFlags();
  const [authed, setAuthed] = useState(null); // null = checking
  const [view, setView] = useState("calendar");
  const today = berlinNow().slice(0, 10);
  const [date, setDate] = useState(today); // selected day
  const [cursor, setCursor] = useState(today); // month shown in the calendar
  const [rangeBookings, setRangeBookings] = useState([]); // calendar grid / selected day
  const [upcoming, setUpcoming] = useState([]); // everything from today on (tiles + list)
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

  // Service worker: makes /admin installable as an app (it never caches API data).
  useEffect(() => {
    if (!adminOpen || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/admin-sw.js", { scope: "/admin" }).catch(() => {});
  }, [adminOpen]);

  const rangeKey = useMemo(() => {
    if (view === "calendar") {
      const days = monthGrid(cursor);
      return `${days[0]}|${days[41]}`;
    }
    if (view === "day") return `${date}|${date}`;
    return "";
  }, [view, cursor, date]);

  const load = useCallback(async () => {
    setError("");
    try {
      const jobs = [api(`/api/admin/bookings?from=${today}`, { admin: true })];
      if (rangeKey) {
        const [from, to] = rangeKey.split("|");
        jobs.push(api(`/api/admin/bookings?from=${from}&to=${to}`, { admin: true }));
      }
      const [up, range] = await Promise.all(jobs);
      setUpcoming(up.bookings);
      setRangeBookings(range ? range.bookings : []);
    } catch (err) {
      if (err.status === 401) setAuthed(false);
      else setError(t("admin.loadError"));
    }
  }, [rangeKey, today, t]);

  useEffect(() => {
    if (authed) load();
  }, [authed, load]);

  // Keep the dashboard fresh on a phone that stays open: poll + refresh when the app comes back.
  useEffect(() => {
    if (!authed) return undefined;
    const tick = () => document.visibilityState === "visible" && !editing && load();
    const id = setInterval(tick, REFRESH_MS);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [authed, editing, load]);

  const head = (
    <Helmet>
      <title>{t("admin.metaTitle")}</title>
      <meta name="robots" content="noindex, nofollow" />
      <link rel="manifest" href="/admin.webmanifest" />
      <meta name="theme-color" content="#261b15" />
      <meta name="mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-title" content="GK Admin" />
      <meta name="apple-mobile-web-app-status-bar-style" content="black" />
      <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
    </Helmet>
  );

  if (!loaded) return <main className={styles.page} />;
  if (!adminOpen) {
    return (
      <main className={styles.page}>
        <div className="container">
          <p>{t("admin.notAvailable")}</p>
          <Link to="/">{t("admin.home")}</Link>
        </div>
      </main>
    );
  }
  if (authed === null) return <main className={styles.page}>{head}</main>;
  if (!authed) return <Login head={head} onDone={() => setAuthed(true)} />;

  const logout = async () => {
    await api("/api/admin/logout", { method: "POST", admin: true }).catch(() => {});
    setAuthed(false);
  };

  const nowLocal = berlinNow();
  const activeUpcoming = upcoming.filter(isActive);
  const todayList = activeUpcoming.filter((b) => b.startsAt.slice(0, 10) === today && b.kind !== "block");
  const weekEnd = addDays(today, 7);
  const weekList = activeUpcoming.filter(
    (b) => b.kind !== "block" && b.startsAt.slice(0, 10) >= today && b.startsAt.slice(0, 10) < weekEnd
  );
  const openList = upcoming.filter((b) => b.status === "pending_payment");
  const openCount = openList.length;
  const openDepositCents = openList.reduce((sum, b) => sum + (b.depositCents || 0), 0);
  const attentionCount = upcoming.filter((b) => b.needsAttention).length;
  const nextBooking = activeUpcoming.find((b) => b.kind !== "block" && b.endsAt > nowLocal);
  const todayPeople = todayList.reduce((sum, b) => sum + (b.partySize || 0), 0);

  const openNew = (draft) => setEditing({ draft });
  const selectDay = (day) => {
    setDate(day);
    setCursor(day);
    setView("day");
  };
  const shiftMonth = (delta) => {
    const [y, m] = cursor.split("-").map(Number);
    const d = new Date(Date.UTC(y, m - 1 + delta, 1));
    setCursor(d.toISOString().slice(0, 10));
  };
  const goToday = () => {
    setDate(today);
    setCursor(today);
  };
  const locale = lang === "en" ? "en-GB" : "de-DE";
  const monthLabel = new Date(`${cursor.slice(0, 7)}-01T12:00:00`).toLocaleDateString(locale, {
    month: "long",
    year: "numeric",
  });

  const statusLabel = (b) => t(`admin.status.${b.status}`);

  // ---- day grid ----
  const dayBookings = rangeBookings;
  const dayRanges = SLOTS.map((s) => ({ slot: s, range: slotRange(date, s.index, 1) }));
  const lateRange = { startsAt: `${addDays(date, 1)}T00:00`, endsAt: `${addDays(date, 1)}T06:00` };
  const lateBookings = dayBookings.filter((b) => isActive(b) && overlaps(b, lateRange));

  const cell = (lane, range) => {
    const here = dayBookings.filter((b) => b.lanes.includes(lane) && isActive(b) && overlaps(b, range));
    if (here.length === 0) {
      return (
        <button
          type="button"
          className={styles.free}
          onClick={() => openNew({ date, startsAt: range.startsAt, endsAt: range.endsAt, lanes: [lane] })}
        >
          {t("admin.day.free")}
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
        <strong>{b.kind === "block" ? `⛔ ${b.name || t("admin.day.blocked")}` : b.name}</strong>
        <small>
          {b.kind === "block"
            ? b.adminNote || ""
            : `${t("admin.day.people", { n: b.partySize ?? "?" })} · ${b.phone || ""}`}
        </small>
        {b.kind !== "block" && (
          <span className={styles.badges}>
            <em className={b.status === "confirmed" ? styles.ok : styles.warn}>{statusLabel(b)}</em>
            {b.needsAttention && <em className={styles.alert}>{t("admin.attentionBadge")}</em>}
          </span>
        )}
      </button>
    ));
  };

  // ---- list ----
  const listFilters = {
    open: (b) => b.status === "pending_payment",
    confirmed: (b) => b.status === "confirmed",
    attention: (b) => b.needsAttention,
    inactive: (b) => b.status === "cancelled" || b.status === "expired",
    all: () => true,
  };
  const needle = search.trim().toLowerCase();
  const matches = (b) =>
    !needle ||
    [b.name, b.phone, b.email, b.ref].some((v) => (v || "").toLowerCase().includes(needle));
  const listRows = upcoming.filter((b) => (listFilters[listFilter] || listFilters.all)(b) && matches(b));

  const goList = (filter) => {
    setListFilter(filter);
    setSearch("");
    setView("list");
  };

  const dayAttention = dayBookings.filter((b) => b.needsAttention).length;

  return (
    <main className={styles.page}>
      {head}
      <header className={styles.header}>
        <div className={styles.headerInner}>
        <h1>{t("admin.title")}</h1>
        <div className={styles.topActions}>
          <button type="button" className={`btn btnPrimary ${styles.actionMain}`} onClick={() => openNew({ date })}>
            + {t("admin.new")}
          </button>
          <button type="button" className={`btn btnGhost ${styles.actionMain}`} onClick={() => openNew({ date, kind: "block" })}>
            {t("admin.block")}
          </button>
          <button
            type="button"
            className={`btn btnGhost ${styles.iconBtn}`}
            onClick={load}
            aria-label={t("admin.refresh")}
            title={t("admin.refresh")}
          >
            ↻
          </button>
          <button
            type="button"
            className={`btn btnGhost ${styles.iconBtn}`}
            onClick={toggleLang}
            aria-label={t("admin.langLabel")}
            title={t("admin.langLabel")}
            lang={lang === "de" ? "en" : "de"}
          >
            {lang === "de" ? "EN" : "DE"}
          </button>
          <button type="button" className={`btn btnGhost ${styles.actionLogout}`} onClick={logout}>
            {t("admin.logout")}
          </button>
        </div>
        </div>
      </header>

      <div className={styles.body}>
        <InstallHint />
        {error && <p className={styles.errorBox}>{error}</p>}

        <section className={styles.stats}>
          <button type="button" className={styles.stat} onClick={() => selectDay(today)}>
            <span>{t("admin.stat.today")}</span>
            <strong>{todayList.length}</strong>
            <small>{t("admin.stat.todayPeople", { n: todayPeople })}</small>
          </button>
          <button type="button" className={styles.stat} onClick={() => goList("confirmed")}>
            <span>{t("admin.stat.week")}</span>
            <strong>{weekList.length}</strong>
            <small>{t("admin.stat.bookings", { n: weekList.length })}</small>
          </button>
          <button
            type="button"
            className={`${styles.stat} ${openCount ? styles.statWarn : ""}`}
            onClick={() => goList("open")}
          >
            <span>{t("admin.stat.open")}</span>
            <strong>{openCount}</strong>
            <small>{formatPrice(openDepositCents)}</small>
          </button>
          <button
            type="button"
            className={`${styles.stat} ${attentionCount ? styles.statAlert : ""}`}
            onClick={() => goList("attention")}
          >
            <span>{t("admin.stat.attention")}</span>
            <strong>{attentionCount}</strong>
            <small>&nbsp;</small>
          </button>
        </section>

        <p className={styles.next}>
          <span>{t("admin.stat.next")}:</span>{" "}
          {nextBooking ? (
            <button type="button" onClick={() => setEditing(nextBooking)}>
              {nextBooking.startsAt.slice(8, 10)}.{nextBooking.startsAt.slice(5, 7)}.{" "}
              {nextBooking.startsAt.slice(11, 16)} · {nextBooking.name} ·{" "}
              {nextBooking.partySize ? `${t("admin.day.people", { n: nextBooking.partySize })} · ` : ""}
              {t("edit.laneN", { n: nextBooking.lanes.join("+") })}
            </button>
          ) : (
            t("admin.stat.nextNone")
          )}
        </p>

        <div className={styles.tabs} role="tablist">
          {[
            ["calendar", t("admin.tab.calendar")],
            ["day", t("admin.tab.day")],
            ["list", t("admin.tab.list")],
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

        {view === "calendar" && (
          <>
            <div className={styles.dayNav}>
              <button type="button" onClick={() => shiftMonth(-1)} aria-label={t("admin.cal.prev")}>
                ←
              </button>
              <span className={styles.monthLabel}>{monthLabel}</span>
              <button type="button" onClick={() => shiftMonth(1)} aria-label={t("admin.cal.next")}>
                →
              </button>
              <button type="button" onClick={goToday}>
                {t("admin.cal.today")}
              </button>
            </div>
            <MonthCalendar
              cursor={cursor}
              today={today}
              selected={date}
              bookings={rangeBookings}
              onSelectDay={selectDay}
            />
          </>
        )}

        {view === "day" && (
          <>
            <div className={styles.dayNav}>
              <button type="button" onClick={() => setDate(addDays(date, -1))} aria-label={t("admin.day.prev")}>
                ←
              </button>
              <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
              <button type="button" onClick={() => setDate(addDays(date, 1))} aria-label={t("admin.day.next")}>
                →
              </button>
              <button type="button" onClick={() => setDate(today)}>
                {t("admin.day.today")}
              </button>
              <span className={styles.dayLabel}>{formatDay(date, lang)}</span>
            </div>

            {dayAttention > 0 && <p className={styles.errorBox}>{t("admin.attentionNote", { n: dayAttention })}</p>}

            <div className={styles.grid}>
              <div className={styles.gridHead} />
              <div className={styles.gridHead}>{t("admin.day.lane1")}</div>
              <div className={styles.gridHead}>{t("admin.day.lane2")}</div>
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
                  <div className={styles.time}>{t("admin.day.afterMidnight")}</div>
                  {[1, 2].map((lane) => (
                    <div key={lane} className={styles.cell}>
                      {lateBookings
                        .filter((b) => b.lanes.includes(lane))
                        .map((b) => (
                          <button key={b.id} type="button" className={styles.booking} onClick={() => setEditing(b)}>
                            <strong>{b.name}</strong>
                            <small>{t("admin.day.until", { time: b.endsAt.slice(11, 16) })}</small>
                          </button>
                        ))}
                    </div>
                  ))}
                </>
              )}
            </div>
          </>
        )}

        {view === "list" && (
          <>
            <div className={styles.filters}>
              <select value={listFilter} onChange={(e) => setListFilter(e.target.value)}>
                {["open", "confirmed", "attention", "inactive", "all"].map((k) => (
                  <option key={k} value={k}>
                    {t(`admin.list.${k}`)}
                  </option>
                ))}
              </select>
              <input
                type="search"
                placeholder={t("admin.list.search")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <a
                className={`btn btnGhost ${styles.exportBtn}`}
                href={`/api/admin/bookings/export.csv?lang=${lang}`}
                download
                title={t("admin.export.hint")}
              >
                ⤓ {t("admin.export")}
              </a>
            </div>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    {["when", "lane", "name", "phone", "people", "status", "deposit", "ref"].map((k) => (
                      <th key={k}>{t(`admin.col.${k}`)}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {listRows.length === 0 && (
                    <tr>
                      <td colSpan="8">{t("admin.list.empty")}</td>
                    </tr>
                  )}
                  {listRows.map((b) => (
                    <tr key={b.id} onClick={() => setEditing(b)} tabIndex={0} onKeyDown={(e) => e.key === "Enter" && setEditing(b)}>
                      <td>
                        {b.startsAt.slice(8, 10)}.{b.startsAt.slice(5, 7)}. {b.startsAt.slice(11, 16)}–{b.endsAt.slice(11, 16)}
                      </td>
                      <td data-label={t("admin.col.lane")}>{b.lanes.join("+")}</td>
                      <td>{b.kind === "block" ? `⛔ ${b.name}` : b.name}</td>
                      <td>{b.phone}</td>
                      <td data-label={t("admin.col.people")}>{b.partySize ?? ""}</td>
                      <td>{b.kind === "block" ? "" : statusLabel(b)}</td>
                      <td>
                        {b.kind === "block"
                          ? ""
                          : b.paymentStatus === "paid"
                            ? `✓ ${formatPrice(b.depositCents)}`
                            : t("admin.depositOpen")}
                      </td>
                      <td>{b.ref}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        <RulesNote />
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
  const { t, lang, toggleLang } = useLanguage();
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
      setError(err.status === 429 ? t("admin.login.tooMany") : t("admin.login.wrong"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className={styles.page}>
      {head}
      <div className={`container ${styles.loginWrap}`}>
        <form onSubmit={submit} className={styles.login}>
          <img src="/icons/icon-192.png" alt="Goldener Kegel" className={styles.loginLogo} width="96" height="96" />
          <h1>{t("admin.login.title")}</h1>
          <label>
            <span>{t("admin.login.password")}</span>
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
            {busy ? "…" : t("admin.login.submit")}
          </button>
          <button
            type="button"
            className={styles.loginLang}
            onClick={toggleLang}
            lang={lang === "de" ? "en" : "de"}
            aria-label={t("admin.langLabel")}
          >
            {lang === "de" ? "English" : "Deutsch"}
          </button>
        </form>
      </div>
      <InstallHint />
    </main>
  );
};

export default AdminPage;

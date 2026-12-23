import React from "react";
import styles from "./Admin.module.scss";
import { useLanguage } from "../i18n/useLanguage";
import { isActive, monthGrid, occupancy } from "./calendarUtils";

const MAX_LINES = 3;

const MonthCalendar = ({ cursor, today, selected, bookings, onSelectDay }) => {
  const { t, lang } = useLanguage();
  const days = monthGrid(cursor);
  const month = cursor.slice(0, 7);
  const locale = lang === "en" ? "en-GB" : "de-DE";
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    new Date(`2024-01-0${i + 1}T12:00:00`).toLocaleDateString(locale, { weekday: "short" })
  );

  // bookings grouped by the day they start on
  const byDay = new Map();
  for (const b of bookings) {
    if (!isActive(b)) continue;
    const key = b.startsAt.slice(0, 10);
    if (!byDay.has(key)) byDay.set(key, []);
    byDay.get(key).push(b);
  }

  return (
    <div className={styles.month}>
      <div className={styles.weekdays}>
        {weekdays.map((w) => (
          <span key={w}>{w}</span>
        ))}
      </div>
      <div className={styles.monthGrid}>
        {days.map((day) => {
          const list = byDay.get(day) || [];
          const used = occupancy(list, day);
          const pending = list.filter((b) => b.status === "pending_payment").length;
          const attention = list.some((b) => b.needsAttention);
          const classes = [
            styles.dayCell,
            day.slice(0, 7) !== month ? styles.outside : "",
            day === today ? styles.today : "",
            day === selected ? styles.selected : "",
          ].join(" ");
          return (
            <button
              key={day}
              type="button"
              className={classes}
              onClick={() => onSelectDay(day)}
              aria-label={`${new Date(`${day}T12:00:00`).toLocaleDateString(locale, {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}${list.length ? ` – ${t("admin.stat.bookings", { n: list.length })}` : ""}`}
            >
              <span className={styles.dayNum}>
                <b>{Number(day.slice(8, 10))}</b>
                {attention && <i className={styles.attnDot} aria-hidden="true" />}
              </span>

              {list.length > 0 && (
                <>
                  <span className={styles.dayCount} aria-hidden="true">
                    {list.length}
                    {pending > 0 && <i className={styles.pendingDot} />}
                  </span>
                  <span className={styles.dayLines} aria-hidden="true">
                    {list.slice(0, MAX_LINES).map((b) => (
                      <span
                        key={b.id}
                        className={`${styles.dayLine} ${
                          b.kind === "block" ? styles.lineBlock : b.status === "pending_payment" ? styles.linePending : ""
                        }`}
                      >
                        <b>{b.startsAt.slice(11, 16)}</b>{" "}
                        {b.kind === "block" ? `⛔ ${b.name || t("admin.day.blocked")}` : b.name}
                      </span>
                    ))}
                    {list.length > MAX_LINES && (
                      <span className={styles.dayMore}>{t("admin.cal.more", { n: list.length - MAX_LINES })}</span>
                    )}
                  </span>
                  <span
                    className={styles.loadBar}
                    title={t("admin.cal.occupancy", { n: used, max: 8 })}
                    aria-hidden="true"
                  >
                    <i style={{ width: `${(used / 8) * 100}%` }} />
                  </span>
                </>
              )}
            </button>
          );
        })}
      </div>
      <p className={styles.legend}>
        <span>
          <i className={styles.lgConfirmed} /> {t("admin.cal.legend.confirmed")}
        </span>
        <span>
          <i className={styles.lgPending} /> {t("admin.cal.legend.pending")}
        </span>
        <span>
          <i className={styles.lgBlock} /> {t("admin.cal.legend.block")}
        </span>
      </p>
    </div>
  );
};

export default MonthCalendar;

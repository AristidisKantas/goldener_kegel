import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import styles from "./Booking.module.scss";
import { api } from "../api";
import { useFlags } from "../flags/useFlags";
import { useLanguage } from "../i18n/useLanguage";
import {
  SLOTS,
  addDays,
  berlinNow,
  formatPrice,
  isWeekend,
  slotRange,
} from "../../shared/booking-rules.js";
import { formatDay, formatRange } from "./format";

const EMPTY_FORM = {
  name: "",
  email: "",
  phone: "",
  partySize: "",
  notes: "",
  acceptTerms: false,
};

const BookingPage = () => {
  const { t, lang } = useLanguage();
  const { loaded, flags, rules, payment } = useFlags();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const today = berlinNow().slice(0, 10);
  const maxDate = addDays(today, rules?.maxDaysAhead ?? 120);

  const [date, setDate] = useState("");
  const [slots, setSlots] = useState(null); // null = not loaded
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotIndex, setSlotIndex] = useState(null);
  const [slotCount, setSlotCount] = useState(1);
  const [lanes, setLanes] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [sending, setSending] = useState(false);

  const loadSlots = useCallback(async (day) => {
    setLoadingSlots(true);
    try {
      const data = await api(`/api/availability?date=${day}`);
      setSlots(data.slots);
    } catch {
      setSlots([]);
    } finally {
      setLoadingSlots(false);
    }
  }, []);

  useEffect(() => {
    setSlotIndex(null);
    setSlotCount(1);
    setLanes([]);
    setSlots(null);
    if (date) loadSlots(date);
  }, [date, loadSlots]);

  // Lanes that are free for ALL selected slots
  const freeLanes = useMemo(() => {
    if (!slots || slotIndex === null) return { 1: false, 2: false };
    const covered = slots.slice(slotIndex, slotIndex + slotCount);
    if (covered.length !== slotCount || covered.some((s) => !s.bookable)) return { 1: false, 2: false };
    return {
      1: covered.every((s) => s.lanes[1]),
      2: covered.every((s) => s.lanes[2]),
    };
  }, [slots, slotIndex, slotCount]);

  // Drop lane choices that are no longer free after changing the time
  useEffect(() => {
    setLanes((prev) => prev.filter((l) => freeLanes[l]));
  }, [freeLanes]);

  if (!loaded) return <main className={styles.page} />;
  if (!flags.customer_online_booking) {
    return (
      <main className={styles.page}>
        <div className="container">
          <p>{t("done.text.notFound")}</p>
          <Link to="/">{t("book.back")}</Link>
        </div>
      </main>
    );
  }

  const weekend = date && isWeekend(date);
  const maxSlots = rules?.maxConsecutiveSlots ?? 2;
  const canExtend =
    slotIndex !== null && slotIndex + 1 < SLOTS.length && maxSlots >= 2 && slots?.[slotIndex + 1];

  const slotLabel = (slot) => {
    const free = (slot.lanes[1] ? 1 : 0) + (slot.lanes[2] ? 1 : 0);
    if (!slot.bookable) return t("book.tooLate");
    if (free === 2) return t("book.free2");
    if (free === 1) return t("book.free1");
    return t("book.full");
  };

  const toggleLane = (value) => {
    if (value === "both") setLanes([1, 2]);
    else setLanes([value]);
  };
  const lanesKey = lanes.join("+");

  const range = date && slotIndex !== null ? slotRange(date, slotIndex, slotCount) : null;
  const providerIsCash = payment?.provider === "cash";

  const setField = (key) => (e) => {
    const value = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [key]: value }));
    setFieldErrors((errs) => ({ ...errs, [key]: undefined }));
  };

  const fieldError = (key) =>
    fieldErrors[key] ? (
      <span className={styles.error} role="alert">
        {t(`book.err.${fieldErrors[key]}`)}
      </span>
    ) : null;

  const submit = async (e) => {
    e.preventDefault();
    setFormError("");
    if (!range || lanes.length === 0) {
      setFormError(t("book.noSelection"));
      return;
    }
    setSending(true);
    try {
      const data = await api("/api/bookings", {
        method: "POST",
        body: {
          date,
          slotIndex,
          slotCount,
          lanes,
          name: form.name,
          email: form.email,
          phone: form.phone,
          partySize: form.partySize === "" ? null : Number(form.partySize),
          notes: form.notes,
          acceptTerms: form.acceptTerms,
          lang,
        },
      });
      if (data.payment.type === "redirect") {
        window.location.assign(data.payment.url);
        return;
      }
      navigate(`/buchen/danke?token=${encodeURIComponent(data.token)}`);
    } catch (err) {
      if (err.status === 422 && err.data?.fields) {
        setFieldErrors(err.data.fields);
        setFormError(t("book.err.invalid"));
      } else if (err.status === 409) {
        setFormError(t("book.err.slot_taken"));
        if (date) loadSlots(date);
      } else if (err.status === 502) {
        setFormError(t("book.err.payment_unavailable"));
      } else {
        setFormError(t("book.err.generic"));
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <main className={styles.page}>
      <Helmet>
        <title>{t("book.metaTitle")}</title>
        <meta name="robots" content="noindex, follow" />
      </Helmet>
      <div className={`container ${styles.wrap}`}>
        <Link to="/" className={styles.back}>
          ← {t("book.back")}
        </Link>
        <h1>{t("book.title")}</h1>
        <p className={styles.intro}>{t("book.intro")}</p>
        {params.get("abgebrochen") && <p className={styles.notice}>{t("book.cancelled")}</p>}

        <form onSubmit={submit} noValidate className={styles.form}>
          <section className={styles.card}>
            <h2>{t("book.step1")}</h2>
            <label className={styles.field}>
              <span>{t("book.date")}</span>
              <input
                type="date"
                value={date}
                min={today}
                max={maxDate}
                onChange={(e) => setDate(e.target.value)}
                required
              />
              {fieldError("date")}
            </label>
            {weekend && <p className={styles.hint}>{t("book.weekendHint")}</p>}
          </section>

          <section className={styles.card}>
            <h2>{t("book.step2")}</h2>
            {!date && <p className={styles.hint}>{t("book.pickDate")}</p>}
            {date && loadingSlots && <p className={styles.hint}>{t("book.loading")}</p>}
            {date && slots && (
              <>
                <div className={styles.slotGrid} role="radiogroup" aria-label={t("book.step2")}>
                  {slots.map((slot) => {
                    const free = slot.bookable && (slot.lanes[1] || slot.lanes[2]);
                    const selected = slotIndex === slot.index;
                    return (
                      <button
                        key={slot.index}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        disabled={!free}
                        className={`${styles.slot} ${selected ? styles.selected : ""}`}
                        onClick={() => {
                          setSlotIndex(slot.index);
                          setSlotCount(1);
                        }}
                      >
                        <strong>
                          {slot.start}–{slot.end}
                        </strong>
                        <small>{slotLabel(slot)}</small>
                      </button>
                    );
                  })}
                </div>
                {canExtend && (
                  <label className={styles.check}>
                    <input
                      type="checkbox"
                      checked={slotCount === 2}
                      onChange={(e) => setSlotCount(e.target.checked ? 2 : 1)}
                    />
                    <span>{t("book.longer")}</span>
                  </label>
                )}
                {fieldError("slot")}
              </>
            )}
          </section>

          <section className={styles.card}>
            <h2>{t("book.step3")}</h2>
            {slotIndex === null ? (
              <p className={styles.hint}>{t("book.noSelection")}</p>
            ) : (
              <div className={styles.laneGrid} role="radiogroup" aria-label={t("book.step3")}>
                {[
                  { key: 1, label: t("book.lane1"), ok: freeLanes[1] },
                  { key: 2, label: t("book.lane2"), ok: freeLanes[2] },
                  { key: "both", label: t("book.both"), ok: freeLanes[1] && freeLanes[2] },
                ].map((opt) => {
                  const selected =
                    opt.key === "both" ? lanesKey === "1+2" : lanesKey === String(opt.key);
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      disabled={!opt.ok}
                      className={`${styles.slot} ${selected ? styles.selected : ""}`}
                      onClick={() => toggleLane(opt.key)}
                    >
                      <strong>{opt.label}</strong>
                      {!opt.ok && <small>{t("book.laneBusy")}</small>}
                    </button>
                  );
                })}
              </div>
            )}
            {fieldError("lanes")}
          </section>

          <section className={styles.card}>
            <h2>{t("book.step4")}</h2>
            <div className={styles.fields}>
              <label className={styles.field}>
                <span>{t("book.name")}</span>
                <input value={form.name} onChange={setField("name")} autoComplete="name" required />
                {fieldError("name")}
              </label>
              <label className={styles.field}>
                <span>{t("book.email")}</span>
                <input type="email" value={form.email} onChange={setField("email")} autoComplete="email" required />
                {fieldError("email")}
              </label>
              <label className={styles.field}>
                <span>{t("book.phone")}</span>
                <input type="tel" value={form.phone} onChange={setField("phone")} autoComplete="tel" required />
                {fieldError("phone")}
              </label>
              <label className={styles.field}>
                <span>{t("book.party")}</span>
                <input
                  type="number"
                  min="1"
                  max={rules?.maxPartySize ?? 30}
                  value={form.partySize}
                  onChange={setField("partySize")}
                  required
                />
                {fieldError("partySize")}
              </label>
            </div>
            <label className={styles.field}>
              <span>{t("book.notes")}</span>
              <textarea rows="3" maxLength={500} value={form.notes} onChange={setField("notes")} />
              {fieldError("notes")}
            </label>

            <label className={styles.check}>
              <input type="checkbox" checked={form.acceptTerms} onChange={setField("acceptTerms")} />
              <span>
                {t("book.accept")} <Link to="/datenschutz">{t("book.privacy")}</Link>
                {t("book.acceptEnd")}
              </span>
            </label>
            {fieldError("acceptTerms")}
          </section>

          <section className={`${styles.card} ${styles.summary}`}>
            <h2>{t("book.summary")}</h2>
            {range ? (
              <dl>
                <div>
                  <dt>{t("book.sumWhen")}</dt>
                  <dd>
                    {formatDay(date, lang)}, {formatRange(range)}
                  </dd>
                </div>
                <div>
                  <dt>{t("book.sumLanes")}</dt>
                  <dd>{lanes.length ? lanes.join(" + ") : "–"}</dd>
                </div>
                <div>
                  <dt>{t("book.sumDeposit")}</dt>
                  <dd>{formatPrice(payment?.depositCents ?? 9000)}</dd>
                </div>
              </dl>
            ) : (
              <p className={styles.hint}>{t("book.noSelection")}</p>
            )}
            <p className={styles.hint}>
              {providerIsCash
                ? t("book.payCash", { days: payment?.cashHoldDays ?? 5 })
                : t("book.payOnline", { minutes: payment?.holdMinutes ?? 30 })}
            </p>
            {formError && (
              <p className={styles.formError} role="alert">
                {formError}
              </p>
            )}
            <button type="submit" className="btn btnPrimary" disabled={sending || !range || lanes.length === 0}>
              {sending ? t("book.sending") : providerIsCash ? t("book.submit") : t("book.submitPay")}
            </button>
          </section>
        </form>
      </div>
    </main>
  );
};

export default BookingPage;

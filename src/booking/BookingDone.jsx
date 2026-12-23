import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import styles from "./Booking.module.scss";
import { api } from "../api";
import { useFlags } from "../flags/useFlags";
import { useLanguage } from "../i18n/useLanguage";
import { formatPrice } from "../../shared/booking-rules.js";
import { formatDay, formatRange } from "./format";

const MAX_CHECKS = 12; // poll for ~30 s while the payment webhook arrives

const BookingDone = () => {
  const { t, lang } = useLanguage();
  const { loaded, flags, payment } = useFlags();
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const [booking, setBooking] = useState(null);
  const [state, setState] = useState("loading"); // loading | ready | notFound
  const [checks, setChecks] = useState(0);

  const customerOpen = loaded && flags.customer_online_booking;

  useEffect(() => {
    if (!customerOpen || !token) return undefined;
    let cancelled = false;
    const load = async () => {
      try {
        const data = await api(`/api/bookings/status?token=${encodeURIComponent(token)}`);
        if (cancelled) return;
        setBooking(data.booking);
        setState("ready");
        setChecks((c) => c + 1);
      } catch {
        if (!cancelled) setState("notFound");
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [customerOpen, token]);

  // While an online payment is still unconfirmed, ask again every 2.5 s
  const waiting =
    booking && booking.status === "pending_payment" && booking.provider !== "cash" && checks < MAX_CHECKS;
  useEffect(() => {
    if (!waiting) return undefined;
    const id = setTimeout(async () => {
      try {
        const data = await api(`/api/bookings/status?token=${encodeURIComponent(token)}`);
        setBooking(data.booking);
      } catch {
        /* keep the last known state */
      }
      setChecks((c) => c + 1);
    }, 2500);
    return () => clearTimeout(id);
  }, [waiting, checks, token]);

  if (!loaded) return <main className={styles.page} />;

  let kind = "notFound";
  if (customerOpen && state === "ready" && booking) {
    if (booking.status === "confirmed") kind = "confirmed";
    else if (booking.status === "expired") kind = "expired";
    else if (booking.status === "cancelled") kind = "cancelled";
    else if (booking.provider === "cash") kind = "pending";
    else kind = waiting ? "checking" : "unpaid";
  } else if (customerOpen && state === "loading") {
    kind = "checking";
  }

  const titleKey = {
    confirmed: "done.title.confirmed",
    pending: "done.title.pending",
    checking: "done.title.checking",
    unpaid: "done.title.unpaid",
    expired: "done.title.expired",
    cancelled: "done.title.cancelled",
    notFound: "done.title.notFound",
  }[kind];
  const textKey = kind === "pending" ? "done.text.cash" : `done.text.${kind}`;

  return (
    <main className={styles.page}>
      <Helmet>
        <title>{t(titleKey)} – Goldener Kegel</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <div className={`container ${styles.wrap}`}>
        <div className={`${styles.card} ${styles.done}`}>
          <h1>{t(titleKey)}</h1>
          <p>
            {t(textKey, {
              amount: formatPrice(booking?.depositCents ?? payment?.depositCents ?? 9000),
              days: payment?.cashHoldDays ?? 5,
            })}
          </p>

          {booking && kind !== "notFound" && (
            <dl className={styles.facts}>
              <div>
                <dt>{t("done.ref")}</dt>
                <dd>{booking.ref}</dd>
              </div>
              <div>
                <dt>{t("done.when")}</dt>
                <dd>
                  {formatDay(booking.startsAt.slice(0, 10), lang)}, {formatRange(booking)}
                </dd>
              </div>
              <div>
                <dt>{t("done.lanes")}</dt>
                <dd>{booking.lanes.join(" + ")}</dd>
              </div>
              <div>
                <dt>{t("done.party")}</dt>
                <dd>{booking.partySize}</dd>
              </div>
            </dl>
          )}

          <div className={styles.actions}>
            <Link to="/" className="btn btnGhost">
              {t("book.back")}
            </Link>
            {(kind === "expired" || kind === "cancelled" || kind === "unpaid") && (
              <Link to="/buchen" className="btn btnPrimary">
                {t("done.newBooking")}
              </Link>
            )}
          </div>
        </div>
      </div>
    </main>
  );
};

export default BookingDone;

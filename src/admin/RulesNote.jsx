import React from "react";
import styles from "./Admin.module.scss";
import { useLanguage } from "../i18n/useLanguage";
import { useFlags } from "../flags/useFlags";
import {
  MAX_CONSECUTIVE_SLOTS,
  MIN_PARTY_WEEKEND,
  MIN_SPEND_PER_LANE_2H_CENTS,
  PRICE_PER_LANE_HOUR_CENTS,
  formatPrice,
} from "../../shared/booking-rules.js";

// Quiet reference box at the bottom of the dashboard: how bookings work.
const RulesNote = () => {
  const { t } = useLanguage();
  const { rules, payment } = useFlags();
  const days = payment?.cashHoldDays ?? 5;
  const lines = [
    t("admin.notes.slots", { n: rules?.maxConsecutiveSlots ?? MAX_CONSECUTIVE_SLOTS }),
    t("admin.notes.weekend", { n: rules?.minPartyWeekend ?? MIN_PARTY_WEEKEND }),
    t("admin.notes.deposit", { amount: formatPrice(payment?.depositCents ?? 9000) }),
    t("admin.notes.release", { days }),
    t("admin.notes.cancel"),
    t("admin.notes.prices", {
      rate: formatPrice(PRICE_PER_LANE_HOUR_CENTS),
      min: formatPrice(MIN_SPEND_PER_LANE_2H_CENTS),
    }),
  ];
  return (
    <details className={styles.notes}>
      <summary>{t("admin.notes.title")}</summary>
      <ul>
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </details>
  );
};

export default RulesNote;

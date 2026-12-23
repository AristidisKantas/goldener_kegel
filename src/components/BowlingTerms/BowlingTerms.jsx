import React from "react";
import styles from "./BowlingTerms.module.scss";
import { FaUsers, FaClock, FaEuroSign, FaMoneyBillWave, FaPhoneAlt } from "react-icons/fa";
import { Link } from "react-router-dom";
import { useLanguage } from "../../i18n/useLanguage";
import { useFlags } from "../../flags/useFlags";

const SLOTS = ["16:00–18:00", "18:00–20:00", "20:00–22:00", "22:00–24:00"];

const BowlingTerms = () => {
  const { t } = useLanguage();
  const { flags, payment } = useFlags();
  const onlineDeposit = flags.customer_online_booking && payment?.provider !== "cash";
  const unit = t("terms.slots.unit");

  return (
    <section className={`section ${styles.section}`} id="kegel-terms">
      <div className="container">
        <div className={styles.head}>
          <span className="eyebrow">{t("terms.eyebrow")}</span>
          <h2>{t("terms.heading")}</h2>
        </div>

        <div className={styles.grid}>
          <article className={styles.card}>
            <span className={styles.icon}>
              <FaUsers aria-hidden="true" />
            </span>
            <h3>{t("terms.min.title")}</h3>
            <ul className={styles.list}>
              <li>{t("terms.min.weekend")}</li>
              <li>{t("terms.min.week")}</li>
            </ul>
          </article>

          <article className={styles.card}>
            <span className={styles.icon}>
              <FaEuroSign aria-hidden="true" />
            </span>
            <h3>{t("terms.price.title")}</h3>
            <dl className={styles.prices}>
              <div>
                <dt>{t("terms.price.rate.value")}</dt>
                <dd>{t("terms.price.rate.label")}</dd>
              </div>
              <div>
                <dt>{t("terms.price.min.value")}</dt>
                <dd>{t("terms.price.min.label")}</dd>
              </div>
            </dl>
          </article>

          <article className={`${styles.card} ${styles.wide}`}>
            <span className={styles.icon}>
              <FaClock aria-hidden="true" />
            </span>
            <h3>{t("terms.slots.title")}</h3>
            <p>{t("terms.slots.intro")}</p>
            <ul className={styles.slots}>
              {SLOTS.map((slot) => (
                <li key={slot}>{unit ? `${slot} ${unit}` : slot}</li>
              ))}
            </ul>
            <p>{t("terms.slots.double")}</p>
            <p className={styles.note}>{t("terms.slots.last")}</p>
          </article>

          <article className={`${styles.card} ${styles.wide}`}>
            <span className={styles.icon}>
              <FaMoneyBillWave aria-hidden="true" />
            </span>
            <h3>{t("terms.deposit.title")}</h3>
            <p className={styles.deposit}>
              <strong>{t("terms.deposit.value")}</strong>
            </p>
            <p>{t("terms.deposit.p1")}</p>
            {onlineDeposit && <p>{t("terms.deposit.online")}</p>}
            <p>{t("terms.deposit.p2")}</p>
          </article>
        </div>

        <div className={styles.cta}>
          <span>{t("terms.cta")}</span>
          {flags.customer_online_booking && (
            <Link to="/buchen" className="btn btnPrimary">
              {t("reserve.online")}
            </Link>
          )}
          <a
            href="tel:+49221 16943399"
            className={flags.customer_online_booking ? "btn btnGhost" : "btn btnPrimary"}
          >
            <FaPhoneAlt aria-hidden="true" /> 0221 16943399
          </a>
        </div>
      </div>
    </section>
  );
};

export default BowlingTerms;

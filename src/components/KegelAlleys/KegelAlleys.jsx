import React from "react";
import styles from "./KegelAlleys.module.scss";
import { FaPhoneAlt } from "react-icons/fa";
import { Link } from "react-router-dom";
import { useLanguage } from "../../i18n/useLanguage";
import { useFlags } from "../../flags/useFlags";

const KegelAlleys = () => {
  const { t } = useLanguage();
  const { flags } = useFlags();

  return (
    <section className={`section ${styles.section}`} id="kegel-alleys">
      <div className={`container ${styles.grid}`}>
        <div className={styles.text}>
          <img
            src="/assets/logo/logo_dark.png"
            alt={t("alleys.logoAlt")}
            className={styles.logo}
            loading="lazy"
          />
          <h2>{t("alleys.heading")}</h2>
          <p>{t("alleys.p1")}</p>
          <p>{t("alleys.p2")}</p>
          <p>{t("alleys.p3")}</p>

          <div className={styles.reserve}>
            <span>{t("alleys.reserve")}</span>
            <a href="tel:+49221 16943399" className="btn btnDark">
              <FaPhoneAlt aria-hidden="true" /> 0221 16943399
            </a>
            {flags.customer_online_booking && (
              <Link to="/buchen" className="btn btnPrimary">
                {t("reserve.online")}
              </Link>
            )}
          </div>
          <a href="#kegel-terms" className={styles.termsLink}>
            {t("alleys.termsLink")} →
          </a>
        </div>

        <div className={styles.images}>
          <img
            className={styles.imgMain}
            src="/assets/kegelalleys/image1.webp"
            alt={t("alleys.alt1")}
            loading="lazy"
          />
          <img
            className={styles.imgSmall}
            src="/assets/kegelalleys/apperol.webp"
            alt={t("alleys.alt2")}
            loading="lazy"
          />
        </div>
      </div>
    </section>
  );
};

export default KegelAlleys;

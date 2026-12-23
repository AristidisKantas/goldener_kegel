import React from "react";
import { Link } from "react-router-dom";
import styles from "./Footer.module.scss";
import { resetConsent } from "../../utils/consent";
import { useLanguage } from "../../i18n/useLanguage";

const Footer = () => {
  const { t } = useLanguage();

  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.top}`}>
        <div className={styles.brand}>
          <img
            src="/assets/logo/gold_trans.png"
            alt=""
            width="56"
            height="56"
            loading="lazy"
          />
          <div>
            <p className={styles.name}>Goldener Kegel</p>
            <p className={styles.address}>Balthasarstraße 53, 50670 Köln</p>
          </div>
        </div>

        <nav className={styles.links} aria-label={t("footer.legalLabel")}>
          <Link to="/impressum">{t("footer.imprint")}</Link>
          <Link to="/datenschutz">{t("footer.privacy")}</Link>
          <button type="button" onClick={resetConsent}>
            {t("footer.cookieSettings")}
          </button>
        </nav>
      </div>

      <div className={`container ${styles.bottom}`}>
        <p className={styles.copy}>
          © {new Date().getFullYear()} Goldener Kegel
        </p>
        <a
          className={styles.madeBy}
          href="https://www.papafiogos.gr"
          target="_blank"
          rel="noopener"
        >
          <img
            src="/papafiogos-logo-white.svg"
            alt=""
            width="18"
            height="25"
            loading="lazy"
            decoding="async"
          />
          <span>
            Made by <strong>papafiogos</strong>
          </span>
        </a>
      </div>
    </footer>
  );
};

export default Footer;

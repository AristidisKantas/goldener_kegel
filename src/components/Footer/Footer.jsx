import React from "react";
import { Link } from "react-router-dom";
import styles from "./Footer.module.scss";
import { resetConsent } from "../../utils/consent";
import { useLanguage } from "../../i18n/useLanguage";

const Footer = () => {
  const { t } = useLanguage();

  return (
    <footer className={styles.footer}>
      <nav className={styles.links} aria-label={t("footer.legalLabel")}>
        <Link to="/impressum">{t("footer.imprint")}</Link>
        <Link to="/datenschutz">{t("footer.privacy")}</Link>
        <button type="button" onClick={resetConsent} className={styles.linkButton}>
          {t("footer.cookieSettings")}
        </button>
      </nav>
      <p className={styles.copy}>
        © {new Date().getFullYear()} Goldener Kegel · Balthasarstraße 53, 50670 Köln
      </p>
    </footer>
  );
};

export default Footer;

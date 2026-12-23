import React from "react";
import styles from "./TopBar.module.scss";
import { FaPhoneAlt, FaEnvelope, FaGlobe } from "react-icons/fa";
import { useLanguage } from "../../i18n/useLanguage";

const TopBar = () => {
  const { lang, t, toggleLang } = useLanguage();

  return (
    <div className={styles.topBar}>
      <div className={`container ${styles.inner}`}>
        <div className={styles.contacts}>
          <a href="tel:+49221 16943399" className={styles.link}>
            <FaPhoneAlt className={styles.icon} aria-hidden="true" /> 0221 16943399
          </a>
          <a
            href="mailto:goldenerkegel@gmail.com"
            className={`${styles.link} ${styles.email}`}
          >
            <FaEnvelope className={styles.icon} aria-hidden="true" />{" "}
            goldenerkegel@gmail.com
          </a>
        </div>
        <button
          type="button"
          className={styles.langButton}
          onClick={toggleLang}
          aria-label={t("lang.switchLabel")}
          lang={lang === "de" ? "en" : "de"}
        >
          <FaGlobe className={styles.icon} aria-hidden="true" />
          {t("lang.buttonText")}
        </button>
      </div>
    </div>
  );
};

export default TopBar;

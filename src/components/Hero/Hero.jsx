import React from "react";
import styles from "./Hero.module.scss";
import { useLanguage } from "../../i18n/useLanguage";

const Hero = () => {
  const { t } = useLanguage();

  return (
    <>
      <section className={styles.hero}>
        <div className={styles.overlay} />
        <div className={styles.content}>
          <h1>{t("hero.title")}</h1>
          <p>{t("hero.text")}</p>
          <div className={styles.buttons}>
            <a href="#kegel-alleys" className={styles.cta}>
              {t("hero.book")}
            </a>
            <a
              href="/gk_menu.pdf"
              className={styles.cta}
              target="_blank"
              rel="noopener noreferrer"
            >
              {t("hero.menu")}
            </a>
          </div>
        </div>
      </section>
    </>
  );
};

export default Hero;

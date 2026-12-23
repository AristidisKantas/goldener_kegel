import React from "react";
import styles from "./Hero.module.scss";
import { FaBowlingBall, FaMusic, FaFutbol } from "react-icons/fa";
import { Link } from "react-router-dom";
import { useLanguage } from "../../i18n/useLanguage";
import { useFlags } from "../../flags/useFlags";

const Hero = () => {
  const { t } = useLanguage();
  const { flags } = useFlags();

  const facts = [
    { icon: <FaBowlingBall aria-hidden="true" />, text: t("hero.fact1") },
    { icon: <FaMusic aria-hidden="true" />, text: t("hero.fact2") },
    { icon: <FaFutbol aria-hidden="true" />, text: t("hero.fact3") },
  ];

  return (
    <section className={styles.hero}>
      <div className={styles.bg} aria-hidden="true" />
      <div className={`container ${styles.content}`}>
        <span className="eyebrow">{t("hero.eyebrow")}</span>
        <h1>{t("hero.title")}</h1>
        <p className={styles.lead}>{t("hero.text")}</p>
        <div className={styles.actions}>
          {flags.customer_online_booking ? (
            <Link to="/buchen" className="btn btnPrimary">
              {t("reserve.online")}
            </Link>
          ) : (
            <a href="#kegel-alleys" className="btn btnPrimary">
              {t("hero.book")}
            </a>
          )}
          <a
            href="/gk_menu.pdf"
            className="btn btnGhost"
            target="_blank"
            rel="noopener noreferrer"
          >
            {t("hero.menu")}
          </a>
        </div>
      </div>

      <ul className={`container ${styles.facts}`}>
        {facts.map(({ icon, text }) => (
          <li key={text}>
            {icon}
            <span>{text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default Hero;

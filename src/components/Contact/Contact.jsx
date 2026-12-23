import React from "react";
import styles from "./Contact.module.scss";
import {
  FaEnvelope,
  FaPhoneAlt,
  FaInstagram,
  FaMapMarkerAlt,
} from "react-icons/fa";
import MapEmbed from "../MapEmbed/MapEmbed";
import { useLanguage } from "../../i18n/useLanguage";

const MAPS_LINK =
  "https://www.google.com/maps/search/?api=1&query=Balthasarstra%C3%9Fe%2053%2C%2050670%20K%C3%B6ln";

const Contact = () => {
  const { t } = useLanguage();

  const items = [
    {
      icon: <FaPhoneAlt aria-hidden="true" />,
      label: t("contact.phone"),
      text: "0221 16943399",
      href: "tel:+49221 16943399",
    },
    {
      icon: <FaEnvelope aria-hidden="true" />,
      label: t("contact.email"),
      text: "goldenerkegel@gmail.com",
      href: "mailto:goldenerkegel@gmail.com",
    },
    {
      icon: <FaInstagram aria-hidden="true" />,
      label: "Instagram",
      text: "@goldener_kegel",
      href: "https://www.instagram.com/goldener_kegel/",
      external: true,
    },
    {
      icon: <FaMapMarkerAlt aria-hidden="true" />,
      label: t("contact.address"),
      text: "Balthasarstraße 53, 50670 Köln",
      href: MAPS_LINK,
      external: true,
    },
  ];

  return (
    <section className={`section ${styles.section}`} id="contact">
      <div className="container">
        <div className={styles.head}>
          <span className="eyebrow">{t("contact.eyebrow")}</span>
          <h2>{t("contact.heading")}</h2>
        </div>

        <div className={styles.grid}>
          <ul className={styles.cards}>
            {items.map(({ icon, label, text, href, external }) => (
              <li key={label}>
                <a
                  href={href}
                  className={styles.card}
                  {...(external
                    ? { target: "_blank", rel: "noopener noreferrer" }
                    : {})}
                >
                  <span className={styles.iconWrap}>{icon}</span>
                  <span className={styles.cardText}>
                    <small>{label}</small>
                    <strong>{text}</strong>
                  </span>
                </a>
              </li>
            ))}
          </ul>

          <div className={styles.mapWrapper}>
            <MapEmbed />
          </div>
        </div>
      </div>
    </section>
  );
};

export default Contact;

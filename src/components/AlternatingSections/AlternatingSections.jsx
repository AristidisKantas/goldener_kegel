import React from "react";
import styles from "./AlternatingSections.module.scss";
import { useLanguage } from "../../i18n/useLanguage";

const sections = [
  {
    id: 1,
    image: "/assets/alternatingSections/image1.webp",
  },
  {
    id: 2,
    image: "/assets/alternatingSections/wide3.webp",
  },
  // You can add more sections here
];

const AlternatingSections = () => {
  const { t } = useLanguage();
  return (
    <>
      <section className={styles.container}>
        {sections.map((section, index) => (
          <div
            key={index}
            className={`${styles.section} ${
              index % 2 === 0 ? styles.normal : styles.reversed
            }`}
          >
            <div className={styles.imageWrapper}>
              <img src={section.image} alt={t(`sections.${section.id}.alt`)} />
            </div>
            <div className={styles.textWrapper}>
              <h2>{t(`sections.${section.id}.title`)}</h2>
              <p>{t(`sections.${section.id}.text`)}</p>
            </div>
          </div>
        ))}
      </section>
    </>
  );
};

export default AlternatingSections;

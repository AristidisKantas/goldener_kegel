import React from "react";
import styles from "./AlternatingSections.module.scss";
import { useLanguage } from "../../i18n/useLanguage";

const sections = [
  { id: 1, image: "/assets/alternatingSections/image1.webp" },
  { id: 2, image: "/assets/alternatingSections/wide3.webp" },
];

const AlternatingSections = () => {
  const { t } = useLanguage();

  return (
    <section className={`section ${styles.wrap}`}>
      <div className={`container ${styles.list}`}>
        {sections.map((section, index) => (
          <article
            key={section.id}
            className={`${styles.row} ${index % 2 === 1 ? styles.reversed : ""}`}
          >
            <div className={styles.imageWrapper}>
              <img
                src={section.image}
                alt={t(`sections.${section.id}.alt`)}
                loading="lazy"
              />
            </div>
            <div className={styles.textWrapper}>
              <h2>{t(`sections.${section.id}.title`)}</h2>
              <p>{t(`sections.${section.id}.text`)}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
};

export default AlternatingSections;

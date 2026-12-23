import React, { useState } from "react";
import styles from "./Gallery.module.scss";
import Lightbox from "yet-another-react-lightbox";
import "yet-another-react-lightbox/styles.css";
import { useLanguage } from "../../i18n/useLanguage";

const images = Array.from({ length: 11 }, (_, i) => ({
  src: `/assets/gallery/img${i + 1}.webp`,
  altKey: `gallery.alt${i + 1}`,
}));

const Gallery = () => {
  const { t } = useLanguage();
  const [index, setIndex] = useState(-1);

  const slides = images.map((img) => ({ src: img.src, alt: t(img.altKey) }));

  return (
    <section className={`section ${styles.section}`} id="gallery">
      <div className="container">
        <div className={styles.head}>
          <span className="eyebrow">{t("gallery.eyebrow")}</span>
          <h2>{t("gallery.heading")}</h2>
        </div>

        <div className={styles.grid}>
          {images.map((img, i) => (
            <button
              key={img.src}
              type="button"
              className={styles.item}
              onClick={() => setIndex(i)}
              aria-label={`${t("gallery.open")}: ${t(img.altKey)}`}
            >
              <img src={img.src} alt={t(img.altKey)} loading="lazy" />
            </button>
          ))}
        </div>
      </div>

      <Lightbox
        open={index >= 0}
        index={index}
        close={() => setIndex(-1)}
        slides={slides}
        labels={{
          Previous: t("gallery.prev"),
          Next: t("gallery.next"),
          Close: t("gallery.close"),
        }}
      />
    </section>
  );
};

export default Gallery;

import React from "react";
import { Carousel } from "react-responsive-carousel";
import "react-responsive-carousel/lib/styles/carousel.min.css"; // Import carousel styles
import styles from "./KegelAlleys.module.scss";
import { useLanguage } from "../../i18n/useLanguage";

const KegelAlleys = () => {
  const { t } = useLanguage();

  return (
    <>
      <section className={styles.kegelSection} id="kegel-alleys">
        <div className={styles.textContent}>
          <div className={styles.headingWithLogo}>
            <img
              src="/assets/logo/logo_dark.png"
              alt={t("alleys.logoAlt")}
              className={styles.logo}
            />
            <h2>{t("alleys.heading")}</h2>
          </div>
          <p>{t("alleys.p1")}</p>
          <p className={styles.phone}>
            📞 {t("alleys.reserve")}{" "}
            <a href="tel:0221 16943399">0221 16943399</a>
          </p>
          <p>{t("alleys.p2")}</p>
          <p>{t("alleys.p3")}</p>
        </div>

        <div className={styles.gallery}>
          <Carousel
            showThumbs={false}
            infiniteLoop
            axis="horizontal"
            preventMovementUntilSwipeScrollTolerance={true}
            swipeScrollTolerance={50}
          >
            <div>
              <img
                src="/assets/kegelalleys/image1.webp"
                alt={t("alleys.alt1")}
              />
            </div>
            <div>
              <img
                src="/assets/kegelalleys/apperol.webp"
                alt={t("alleys.alt2")}
              />
            </div>
          </Carousel>
        </div>
      </section>
    </>
  );
};

export default KegelAlleys;

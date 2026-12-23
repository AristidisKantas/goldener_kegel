import React, { useEffect, useState } from "react";
import styles from "./Gallery.module.scss";
import { Carousel } from "react-responsive-carousel";
import "react-responsive-carousel/lib/styles/carousel.min.css";
import { useLanguage } from "../../i18n/useLanguage";

const images = [
  {
    src: "/assets/gallery/img1.webp",
    alt: "gallery.alt1",
  },
  {
    src: "/assets/gallery/img2.webp",
    alt: "gallery.alt2",
  },
  {
    src: "/assets/gallery/img3.webp",
    alt: "gallery.alt3",
  },
  {
    src: "/assets/gallery/img4.webp",
    alt: "gallery.alt4",
  },
  {
    src: "/assets/gallery/img5.webp",
    alt: "gallery.alt5",
  },
  {
    src: "/assets/gallery/img6.webp",
    alt: "gallery.alt6",
  },
  {
    src: "/assets/gallery/img7.webp",
    alt: "gallery.alt7",
  },
  {
    src: "/assets/gallery/img8.webp",
    alt: "gallery.alt8",
  },
  {
    src: "/assets/gallery/img9.webp",
    alt: "gallery.alt9",
  },
  {
    src: "/assets/gallery/img10.webp",
    alt: "gallery.alt10",
  },
  {
    src: "/assets/gallery/img11.webp",
    alt: "gallery.alt11",
  },
];

const Gallery = () => {
  const { t } = useLanguage();
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  return (
    <>
      <section className={styles.gallerySection} id="gallery">
        <h2 className={styles.heading}>{t("gallery.heading")}</h2>
        {isMobile ? (
          <Carousel
          showThumbs={false}
          infiniteLoop
          axis="horizontal"
          preventMovementUntilSwipeScrollTolerance={true}
          swipeScrollTolerance={50}
          >
            {images.map((img, index) => (
              <div key={index}>
                <img loading="lazy" src={img.src} alt={t(img.alt)} />
              </div>
            ))}
          </Carousel>
        ) : (
          <div className={styles.gridGallery}>
            {images.map((img, index) => (
              <div key={index} className={styles.gridItem}>
                <img loading="lazy" src={img.src} alt={t(img.alt)} />
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
};

export default Gallery;

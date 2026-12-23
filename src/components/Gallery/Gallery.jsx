import React, { useEffect, useState } from "react";
import styles from "./Gallery.module.scss";
import { Carousel } from "react-responsive-carousel";
import "react-responsive-carousel/lib/styles/carousel.min.css";

const images = [
  {
    src: "/assets/gallery/img1.webp",
    alt: "Leuchtschriftzug „Goldener Kegel“ an der Wand zwischen zwei Wandlampen",
  },
  {
    src: "/assets/gallery/img2.webp",
    alt: "Barkeeper am Zapfhahn, darüber hängende Gläser",
  },
  {
    src: "/assets/gallery/img3.webp",
    alt: "Sitzecke mit Neon-Schriftzug, grüner Bankerlampe und Schwarz-Weiß-Porträts",
  },
  {
    src: "/assets/gallery/img4.webp",
    alt: "Goldener-Kegel-Logo in Gold vor unscharfem Hintergrund",
  },
  {
    src: "/assets/gallery/img5.webp",
    alt: "Wand mit Aperol-Spritz-Leuchtschrift, Trompeten und goldenen Spiegeln",
  },
  {
    src: "/assets/gallery/img6.webp",
    alt: "Außenschild des Goldenen Kegels mit Hinweis auf zwei Bundeskegelbahnen",
  },
  {
    src: "/assets/gallery/img7.webp",
    alt: "Kegelbahn mit Holzbahn, grüner Kugel, Kegeln und Anzeigetafel",
  },
  {
    src: "/assets/gallery/img8.webp",
    alt: "Fußballübertragung auf einem großen Fernseher, darunter gerahmte Whisky- und Gin-Spiegel",
  },
  {
    src: "/assets/gallery/img9.webp",
    alt: "Gastraum mit blauer Wand, Schwarz-Weiß-Fotos, altem Radio und Sitzbänken",
  },
  {
    src: "/assets/gallery/img10.webp",
    alt: "Zwei Gäste stoßen an der Theke mit Kölsch an",
  },
  {
    src: "/assets/gallery/img11.webp",
    alt: "Gin-Flaschen auf einem Holzregal an der Bar",
  },
];

const Gallery = () => {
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
        <h2 className={styles.heading}>Unsere Galerie</h2>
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
                <img loading="lazy" src={img.src} alt={img.alt} />
              </div>
            ))}
          </Carousel>
        ) : (
          <div className={styles.gridGallery}>
            {images.map((img, index) => (
              <div key={index} className={styles.gridItem}>
                <img loading="lazy" src={img.src} alt={img.alt} />
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
};

export default Gallery;

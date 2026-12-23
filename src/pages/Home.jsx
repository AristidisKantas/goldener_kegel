import React from "react";
import { Helmet } from "react-helmet-async";
import Hero from "../components/Hero/Hero";
import KegelAlleys from "../components/KegelAlleys/KegelAlleys";
import BowlingTerms from "../components/BowlingTerms/BowlingTerms";
import Contact from "../components/Contact/Contact";
import AlternatingSections from "../components/AlternatingSections/AlternatingSections";
import Gallery from "../components/Gallery/Gallery";
import { useLanguage } from "../i18n/useLanguage";

const Home = () => {
  const { t } = useLanguage();

  return (
    <>
      <Helmet>
        <title>{t("home.title")}</title>
        <meta name="description" content={t("home.description")} />
      </Helmet>
      <Hero />
      <KegelAlleys />
      <BowlingTerms />
      <AlternatingSections />
      <Gallery />
      <Contact />
    </>
  );
};

export default Home;

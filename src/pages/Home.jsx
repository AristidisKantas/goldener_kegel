import React from "react";
import { Helmet } from "react-helmet-async";
import Hero from "../components/Hero/Hero";
import KegelAlleys from "../components/KegelAlleys/KegelAlleys";
import Contact from "../components/Contact/Contact";
import AlternatingSections from "../components/AlternatingSections/AlternatingSections";
import Gallery from "../components/Gallery/Gallery";

const Home = () => {
  return (
    <>
      <Helmet>
        <title>Goldener Kegel – Bar &amp; Kegelbahnen in Köln</title>
        <meta
          name="description"
          content="Goldener Kegel in Köln: Bar mit zwei Kegelbahnen, frisch gezapftem Bier, Gin Tonics und saisonalen Cocktails. Jetzt reservieren unter 0221 16943399."
        />
      </Helmet>
      <Hero />
      <KegelAlleys />
      <AlternatingSections />
      <Gallery />
      <Contact />
    </>
  );
};

export default Home;

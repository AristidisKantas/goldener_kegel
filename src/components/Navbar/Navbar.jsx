import React, { useState } from "react";
import styles from "./Navbar.module.scss";
import { useTheme } from "../../hooks/useTheme";
import { Link } from "react-router-dom";
import { FiMenu, FiX } from "react-icons/fi";
import { useLanguage } from "../../i18n/useLanguage";

const Navbar = () => {
  useTheme(); // applies the data-theme attribute to <html>
  const { t } = useLanguage();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen((prev) => !prev);
  };

  const closeMenu = () => {
    setIsMobileMenuOpen(false);
  };

  return (
    <header className={styles.navbar}>
      <div className={styles.logo}>
        <Link to="/">
          <img
            src="/assets/logo/gold_trans.png"
            alt={t("nav.logoAlt")}
            className={styles.logoIcon}
          />
          <span className={styles.logoText}>Goldener Kegel</span>
        </Link>
      </div>

      {/* Hamburger icon for mobile */}
      <button
        type="button"
        className={styles.hamburger}
        onClick={toggleMobileMenu}
        aria-label={isMobileMenuOpen ? t("nav.menuClose") : t("nav.menuOpen")}
        aria-expanded={isMobileMenuOpen}
      >
        {isMobileMenuOpen ? <FiX aria-hidden="true" /> : <FiMenu aria-hidden="true" />}
      </button>

      {/* Navigation menu */}
      <nav
        className={`${styles.nav} ${
          isMobileMenuOpen ? styles.mobileNavOpen : ""
        }`}
      >
        <Link
          to="/"
          onClick={() => {
            closeMenu();
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        >
          {t("nav.home")}
        </Link>
        <a href="/#kegel-alleys" onClick={closeMenu}>
          {t("nav.book")}
        </a>
        <a href="/#gallery" onClick={closeMenu}>
          {t("nav.gallery")}
        </a>
        <a href="#contact" onClick={closeMenu}>
          {t("nav.contact")}
        </a>
      </nav>
    </header>
  );
};

export default Navbar;



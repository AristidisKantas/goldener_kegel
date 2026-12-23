import React, { useState } from "react";
import styles from "./Navbar.module.scss";
import { useTheme } from "../../hooks/useTheme";
import { Link } from "react-router-dom";
import { FiMenu, FiX } from "react-icons/fi";

const Navbar = () => {
  const { theme } = useTheme();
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
            alt="Goldener Kegel Logo"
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
        aria-label={isMobileMenuOpen ? "Menü schließen" : "Menü öffnen"}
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
          Startseite
        </Link>
        <a href="/#kegel-alleys" onClick={closeMenu}>
          Jetzt buchen
        </a>
        <a href="/#gallery" onClick={closeMenu}>
          Galerie
        </a>
        <a href="#contact" onClick={closeMenu}>
          Kontakt
        </a>
      </nav>
    </header>
  );
};

export default Navbar;



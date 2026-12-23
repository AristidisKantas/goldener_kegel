import React, { useState } from "react";
import styles from "./Navbar.module.scss";
import { Link } from "react-router-dom";
import { FiMenu, FiX } from "react-icons/fi";
import { FaPhoneAlt } from "react-icons/fa";
import { useLanguage } from "../../i18n/useLanguage";
import { useFlags } from "../../flags/useFlags";

const PHONE_HREF = "tel:+49221 16943399";

const Navbar = () => {
  const { t } = useLanguage();
  const { flags } = useFlags();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen((prev) => !prev);
  };

  const closeMenu = () => {
    setIsMobileMenuOpen(false);
  };

  return (
    <header className={styles.navbar}>
      <div className={`container ${styles.inner}`}>
        <Link to="/" className={styles.logo} onClick={closeMenu}>
          <img
            src="/assets/logo/gold_trans.png"
            alt={t("nav.logoAlt")}
            className={styles.logoIcon}
            width="48"
            height="48"
          />
          <span className={styles.logoText}>Goldener Kegel</span>
        </Link>

        <nav
          id="main-nav"
          aria-label={t("nav.aria")}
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
          <a href="/#contact" onClick={closeMenu}>
            {t("nav.contact")}
          </a>
          {flags.customer_online_booking ? (
            <Link
              to="/buchen"
              className={`btn btnPrimary ${styles.cta}`}
              onClick={closeMenu}
            >
              {t("reserve.online")}
            </Link>
          ) : (
            <a
              href={PHONE_HREF}
              className={`btn btnPrimary ${styles.cta}`}
              onClick={closeMenu}
            >
              <FaPhoneAlt aria-hidden="true" /> {t("nav.reserve")}
            </a>
          )}
        </nav>

        <div className={styles.actions}>
          <a
            href={PHONE_HREF}
            className={styles.callIcon}
            aria-label={t("nav.reserve")}
          >
            <FaPhoneAlt aria-hidden="true" />
          </a>
          <button
            type="button"
            className={styles.hamburger}
            onClick={toggleMobileMenu}
            aria-label={
              isMobileMenuOpen ? t("nav.menuClose") : t("nav.menuOpen")
            }
            aria-expanded={isMobileMenuOpen}
            aria-controls="main-nav"
          >
            {isMobileMenuOpen ? (
              <FiX aria-hidden="true" />
            ) : (
              <FiMenu aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;

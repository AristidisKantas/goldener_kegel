import React, { useEffect } from "react";
import { Routes, Route, Link, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar/Navbar";
import Home from "./pages/Home";
import TopBar from "./components/TopBar/TopBar";
import Footer from "./components/Footer/Footer";
import Impressum from "./pages/legal/Impressum";
import Datenschutz from "./pages/legal/Datenschutz";
import BookingPage from "./booking/BookingPage";
import BookingDone from "./booking/BookingDone";
import AdminPage from "./admin/AdminPage";
import CookieConsent from "react-cookie-consent";
import {
  CONSENT_COOKIE,
  hasAnalyticsConsent,
  loadGoogleAnalytics,
} from "./utils/consent";
import { useLanguage } from "./i18n/useLanguage";

const buttonBase = {
  fontSize: "13px",
  fontWeight: 600,
  borderRadius: "999px",
  padding: "10px 20px",
  margin: "8px 8px 8px 0",
  border: 0,
  cursor: "pointer",
};

const App = () => {
  const { t } = useLanguage();
  const { pathname } = useLocation();
  // The owner's admin dashboard is a standalone app screen: no top bar, header, footer,
  // cookie banner or analytics.
  const isAdmin = pathname === "/admin" || pathname.startsWith("/admin/");

  // Returning visitors who already consented: load Analytics again.
  useEffect(() => {
    if (!isAdmin && hasAnalyticsConsent()) loadGoogleAnalytics();
  }, [isAdmin]);

  if (isAdmin) {
    return (
      <Routes>
        <Route path="*" element={<AdminPage />} />
      </Routes>
    );
  }

  return (
    <>
      <TopBar />
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/impressum" element={<Impressum />} />
        <Route path="/datenschutz" element={<Datenschutz />} />
        {/* Always registered; each page shows "not available" unless its feature flag is on */}
        <Route path="/buchen" element={<BookingPage />} />
        <Route path="/buchen/danke" element={<BookingDone />} />
      </Routes>
      <Footer />

      <CookieConsent
        location="bottom"
        buttonText={t("cookie.accept")}
        declineButtonText={t("cookie.decline")}
        enableDeclineButton
        flipButtons
        cookieName={CONSENT_COOKIE}
        style={{
          background: "#261a17",
          color: "#f6ecd6",
          border: "1px solid rgba(243,219,159,.2)",
          borderRadius: "16px",
          boxShadow: "0 18px 50px rgba(0,0,0,.5)",
          width: "min(100% - 1.5rem, 880px)",
          left: "50%",
          transform: "translateX(-50%)",
          bottom: "0.75rem",
          fontSize: "14px",
          lineHeight: 1.55,
          alignItems: "center",
        }}
        contentStyle={{ flex: "1 1 320px", margin: "12px 16px" }}
        buttonStyle={{ ...buttonBase, background: "#ffb703", color: "#1b1210" }}
        declineButtonStyle={{
          ...buttonBase,
          background: "transparent",
          color: "#f3db9f",
          border: "1px solid rgba(243,219,159,.5)",
        }}
        expires={150}
        onAccept={loadGoogleAnalytics}
      >
        {t("cookie.text")}{" "}
        <Link to="/datenschutz" style={{ color: "#f3db9f", textDecoration: "underline" }}>
          {t("cookie.privacy")}
        </Link>
      </CookieConsent>
    </>
  );
};

export default App;

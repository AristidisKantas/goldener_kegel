import React, { useCallback, useEffect, useMemo, useState } from "react";
import { LanguageContext } from "./context";
import translations from "./translations";

const STORAGE_KEY = "gk-lang";

// Only the visitor's own choice (button click) is remembered. German is the default.
function readStoredLang() {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored === "en" ? "en" : "de";
  } catch {
    return "de";
  }
}

export const LanguageProvider = ({ children }) => {
  const [lang, setLang] = useState(readStoredLang);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Storage not available (e.g. private mode): the choice just isn't remembered.
    }
  }, [lang]);

  const toggleLang = useCallback(
    () => setLang((prev) => (prev === "de" ? "en" : "de")),
    []
  );

  const value = useMemo(() => {
    const t = (key, vars) => {
      const text = translations[lang][key] ?? translations.de[key] ?? key;
      if (!vars) return text;
      return text.replace(/\{(\w+)\}/g, (m, name) => (name in vars ? String(vars[name]) : m));
    };
    return { lang, t, toggleLang };
  }, [lang, toggleLang]);

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
};

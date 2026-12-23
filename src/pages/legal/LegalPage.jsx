import React, { useEffect } from "react";
import { Helmet } from "react-helmet-async";
import styles from "./LegalPage.module.scss";
import { useLanguage } from "../../i18n/useLanguage";

export const LegalPage = ({ title, children }) => {
  const { lang } = useLanguage();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <>
      <Helmet>
        <title>{`${title} – Goldener Kegel`}</title>
        <meta name="robots" content="noindex, follow" />
      </Helmet>
      <main className={styles.page} lang={lang}>
        {lang === "en" && (
          <p className={styles.langNote}>
            Note: this English text is a courtesy translation. The German text is
            the legally binding version.
          </p>
        )}
        <h1>{title}</h1>
        {children}
      </main>
    </>
  );
};

// Highlighted placeholder for information that still has to be filled in.
export const Todo = ({ children }) => {
  const { lang } = useLanguage();
  return (
    <mark className={styles.todo}>
      [{lang === "en" ? "TO BE COMPLETED" : "BITTE ERGÄNZEN"}: {children}]
    </mark>
  );
};

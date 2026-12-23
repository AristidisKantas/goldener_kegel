import React, { useEffect, useState } from "react";
import styles from "./Admin.module.scss";
import { useLanguage } from "../i18n/useLanguage";

const isStandalone = () =>
  window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true;

const isIos = () =>
  /iphone|ipad|ipod/i.test(window.navigator.userAgent) ||
  (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1);

const isMobile = () => /android|iphone|ipad|ipod/i.test(window.navigator.userAgent) || isIos();

// "Install app" helper: uses the browser's install prompt where available (Android/Chrome),
// otherwise shows how to do it by hand (iOS Safari has no install prompt). Hidden once installed.
const InstallHint = () => {
  const { t } = useLanguage();
  const [prompt, setPrompt] = useState(null);
  const [open, setOpen] = useState(false);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const onPrompt = (e) => {
      e.preventDefault();
      setPrompt(e);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed || isStandalone() || !isMobile()) return null;

  const click = async () => {
    if (prompt) {
      prompt.prompt();
      await prompt.userChoice.catch(() => {});
      setPrompt(null);
    } else {
      setOpen((o) => !o);
    }
  };

  return (
    <div className={styles.install}>
      <button type="button" onClick={click}>
        ⤓ {t("admin.install.button")}
      </button>
      {open && (
        <p>
          {isIos() ? t("admin.install.ios") : t("admin.install.android")}{" "}
          <button type="button" onClick={() => setOpen(false)}>
            {t("admin.install.close")}
          </button>
        </p>
      )}
    </div>
  );
};

export default InstallHint;

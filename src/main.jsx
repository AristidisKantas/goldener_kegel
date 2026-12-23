import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./styles/global.scss";
import { BrowserRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { LanguageProvider } from "./i18n/LanguageProvider";
import { FlagsProvider } from "./flags/FlagsProvider";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <HelmetProvider>
      <LanguageProvider>
        <FlagsProvider>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </FlagsProvider>
      </LanguageProvider>
    </HelmetProvider>
  </React.StrictMode>
);

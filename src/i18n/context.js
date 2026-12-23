import { createContext } from "react";

export const LanguageContext = createContext({
  lang: "de",
  t: (key) => key,
  toggleLang: () => {},
});

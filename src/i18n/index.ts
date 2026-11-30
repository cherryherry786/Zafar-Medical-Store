import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { STORAGE_KEYS } from "../config/constants";
import en from "./locales/en.json";
import ur from "./locales/ur.json";

const savedLang =
  typeof window !== "undefined"
    ? window.localStorage.getItem(STORAGE_KEYS.LANG) || "en"
    : "en";

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    ur: { translation: ur },
  },
  lng: savedLang === "ur" ? "ur" : "en",
  fallbackLng: "en",
  interpolation: {
    escapeValue: false,
  },
});

export function applyDocumentLanguage(lang: "en" | "ur", isAdminRoute = false): void {
  if (typeof document === "undefined") return;
  const effectiveLang = isAdminRoute ? "en" : lang;
  document.documentElement.lang = effectiveLang;
  document.documentElement.dir = effectiveLang === "ur" ? "rtl" : "ltr";
}

export default i18n;

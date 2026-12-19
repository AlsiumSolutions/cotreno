import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./locales/en.json";
import it from "./locales/it.json";

export const LANGUAGE_STORAGE_KEY = "cotreno:language";
export const DEFAULT_LANGUAGE = "it";

export const SUPPORTED_LANGUAGES = [
  { code: "it", short: "IT", nameKey: "language.it" },
  { code: "en", short: "EN", nameKey: "language.en" },
];

const supportedCodes = new Set(SUPPORTED_LANGUAGES.map(({ code }) => code));

function readStoredLanguage() {
  try {
    if (typeof window === "undefined") return DEFAULT_LANGUAGE;
    const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return supportedCodes.has(stored) ? stored : DEFAULT_LANGUAGE;
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

function applyDocumentLanguage(language) {
  if (typeof document !== "undefined") {
    document.documentElement.lang = language;
  }
}

function storeLanguage(language) {
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    }
  } catch {
    // La lingua resta attiva per la sessione anche senza storage.
  }
}

const initialLanguage = readStoredLanguage();

i18n.use(initReactI18next).init({
  resources: {
    it: { translation: it },
    en: { translation: en },
  },
  lng: initialLanguage,
  fallbackLng: DEFAULT_LANGUAGE,
  supportedLngs: SUPPORTED_LANGUAGES.map(({ code }) => code),
  interpolation: { escapeValue: false },
  returnNull: false,
});

i18n.on("languageChanged", (language) => {
  applyDocumentLanguage(language);
  storeLanguage(language);
});

applyDocumentLanguage(initialLanguage);

export default i18n;

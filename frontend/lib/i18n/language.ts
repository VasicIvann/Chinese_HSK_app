/**
 * The interface language (English or French), readable outside React: the API client
 * sends it in `X-Language` so the server answers in the same language.
 */

export type Language = "en" | "fr";
export const LANGUAGES: Language[] = ["en", "fr"];

const STORAGE_KEY = "hsk.language";
let current: Language | null = null;

/** French when the browser is in French, English otherwise (the main language). */
export function browserLanguage(): Language {
  if (typeof navigator === "undefined") return "en";
  return (navigator.language || "").toLowerCase().startsWith("fr") ? "fr" : "en";
}

export function storedLanguage(): Language | null {
  if (typeof window === "undefined") return null;
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === "en" || value === "fr" ? value : null;
  } catch {
    return null;
  }
}

export function getLanguage(): Language {
  if (current) return current;
  return storedLanguage() ?? browserLanguage();
}

export function rememberLanguage(language: Language) {
  current = language;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // private mode: the choice lasts for this page only
  }
  document.documentElement.lang = language;
}

/** Text in the current language, for code outside React (toasts, error messages). */
export function tr(en: string, fr: string): string {
  return getLanguage() === "fr" ? fr : en;
}

/** Locale for dates and numbers in the current language. */
export function currentLocale(): string {
  return getLanguage() === "fr" ? "fr-FR" : "en-GB";
}

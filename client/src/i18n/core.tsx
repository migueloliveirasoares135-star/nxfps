import { useCallback, useSyncExternalStore } from "react";
import { translations } from "./translations";

export type Language = "pt" | "en" | "es";
export type TranslationParams = Record<string, string | number>;

export const LANGUAGES: { id: Language; label: string; short: string }[] = [
  { id: "pt", label: "Português", short: "PT" },
  { id: "en", label: "English", short: "EN" },
  { id: "es", label: "Español", short: "ES" },
];

export const LANGUAGE_STORAGE_KEY = "nxfps.language";

const listeners = new Set<() => void>();

function isLanguage(value: string | null): value is Language {
  return value === "pt" || value === "en" || value === "es";
}

function readInitialLanguage(): Language {
  if (typeof window === "undefined") return "pt";
  try {
    const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (isLanguage(stored)) return stored;
  } catch {
    // Sem localStorage: segue no português.
  }
  return "pt";
}

function applyDocumentLanguage(lang: Language) {
  if (typeof document === "undefined") return;
  document.documentElement.lang =
    lang === "pt" ? "pt-BR" : lang === "es" ? "es-ES" : "en-US";
}

let currentLanguage: Language = readInitialLanguage();
applyDocumentLanguage(currentLanguage);

export function getLanguage(): Language {
  return currentLanguage;
}

export function subscribeLanguage(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function setLanguage(lang: Language) {
  if (!isLanguage(lang) || lang === currentLanguage) return;
  currentLanguage = lang;
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
  } catch {
    // Sem localStorage: o idioma vale só para esta sessão.
  }
  applyDocumentLanguage(lang);
  for (const listener of listeners) listener();
}

export function localeFor(lang: Language = currentLanguage) {
  if (lang === "en") return "en-US";
  if (lang === "es") return "es-ES";
  return "pt-BR";
}

export function interpolate(
  text: string,
  params?: TranslationParams
): string {
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in params ? String(params[key]) : match
  );
}

export function translate(
  lang: Language,
  text: string,
  params?: TranslationParams
): string {
  if (lang === "pt") return interpolate(text, params);
  const entry = translations[text];
  const translated = entry?.[lang] ?? text;
  return interpolate(translated, params);
}

/** Traduz na hora usando o idioma atual. Em componentes React prefira `useI18n()`. */
export function t(text: string, params?: TranslationParams): string {
  return translate(currentLanguage, text, params);
}

export function useLanguage(): Language {
  return useSyncExternalStore(
    subscribeLanguage,
    getLanguage,
    () => "pt" as Language
  );
}

export function useI18n() {
  const lang = useLanguage();
  const tr = useCallback(
    (text: string, params?: TranslationParams) =>
      translate(lang, text, params),
    [lang]
  );
  return { lang, setLang: setLanguage, t: tr, locale: localeFor(lang) };
}

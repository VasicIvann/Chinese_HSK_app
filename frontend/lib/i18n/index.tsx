"use client";

/**
 * Interface translations.
 *
 * Each component declares its texts next to it, in both languages:
 *
 *   const M = messages({
 *     en: { title: "Comprehension", count: (n: number) => `${n} words` },
 *     fr: { title: "Compréhension", count: (n: number) => `${n} mots` },
 *   });
 *   const t = useT(M);  // t.title, t.count(3)
 *
 * `messages` makes TypeScript require the same keys in both languages, so a missing
 * translation does not compile.
 */

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { getAccountSettings, putAccountSettings } from "@/lib/api/endpoints";
import type { AccountSettings } from "@/lib/api/types";
import { getStoredToken } from "@/lib/auth/storage";
import { getLanguage, rememberLanguage, type Language } from "@/lib/i18n/language";

export type { Language } from "@/lib/i18n/language";

/** Same keys as the English dictionary, at every depth; texts and text functions. */
type Shape<T> = {
  [K in keyof T]: T[K] extends (...args: infer A) => string
    ? (...args: A) => string
    : T[K] extends string
      ? string
      : Shape<T[K]>;
};

type Dict = { [key: string]: string | ((...args: never[]) => string) | Dict };

export function messages<T extends Dict>(m: {
  en: T;
  fr: Shape<T>;
}): { en: T; fr: Shape<T> } {
  return m;
}

type Ctx = { language: Language; setLanguage: (language: Language) => void };
// Outside the provider (isolated component tests): the stored / browser language.
const LanguageContext = createContext<Ctx | null>(null);

const SETTINGS_KEY = ["account-settings"] as const;

export function LanguageProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [language, setState] = useState<Language>("en");

  // After hydration: the saved choice, else the browser's language.
  useEffect(() => {
    const initial = getLanguage();
    rememberLanguage(initial);
    setState(initial);
  }, []);

  // Signed in: the account's choice wins (same language on every device).
  const settings = useQuery({
    queryKey: SETTINGS_KEY,
    queryFn: getAccountSettings,
    enabled: typeof window !== "undefined" && !!getStoredToken(),
    staleTime: 5 * 60_000,
  });
  const saved = settings.data?.language ?? null;
  useEffect(() => {
    if (saved && saved !== getLanguage()) {
      rememberLanguage(saved);
      setState(saved);
      void queryClient.invalidateQueries({ predicate: (q) => q.queryKey[0] !== SETTINGS_KEY[0] });
    }
  }, [saved, queryClient]);

  const setLanguage = useCallback(
    (next: Language) => {
      rememberLanguage(next);
      setState(next);
      // Content (word meanings, exercises…) comes from the API in the chosen language.
      void queryClient.invalidateQueries({ predicate: (q) => q.queryKey[0] !== SETTINGS_KEY[0] });
      if (getStoredToken()) {
        queryClient.setQueryData<AccountSettings>(SETTINGS_KEY, (old) => (old ? { ...old, language: next } : old));
        putAccountSettings({ language: next }).catch(() => undefined);
      }
    },
    [queryClient]
  );

  const value = useMemo(() => ({ language, setLanguage }), [language, setLanguage]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): Ctx {
  return useContext(LanguageContext) ?? { language: getLanguage(), setLanguage: rememberLanguage };
}

/** The texts of `m` in the current language. */
export function useT<T>(m: { en: T; fr: Shape<T> }): T {
  const { language } = useLanguage();
  return (language === "fr" ? m.fr : m.en) as T;
}

/** BCP-47 locale for dates and numbers. */
export function useLocale(): string {
  return useLanguage().language === "fr" ? "fr-FR" : "en-GB";
}

/** `tr(en, fr)` for a few inline texts; re-renders when the language changes. */
export function useTr(): (en: string, fr: string) => string {
  const { language } = useLanguage();
  return useCallback((en: string, fr: string) => (language === "fr" ? fr : en), [language]);
}

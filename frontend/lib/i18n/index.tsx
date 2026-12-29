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
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";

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
  // The stored/browser language is only known client-side: derive it after
  // hydration instead of copying it into state from an effect.
  const hydrated = useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false
  );
  // A choice made on this page, with the account's language at that moment: if the
  // account's language changes afterwards (sign-in to another account), it wins again.
  const [chosen, setChosen] = useState<{ language: Language; saved: Language | null } | null>(null);

  // After hydration: persist the initial choice (saved, else the browser's).
  useEffect(() => {
    if (hydrated) rememberLanguage(getLanguage());
  }, [hydrated]);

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
      void queryClient.invalidateQueries({ predicate: (q) => q.queryKey[0] !== SETTINGS_KEY[0] });
    }
  }, [saved, queryClient]);

  const language: Language =
    chosen && chosen.saved === saved ? chosen.language : (saved ?? chosen?.language ?? (hydrated ? getLanguage() : "en"));

  const setLanguage = useCallback(
    (next: Language) => {
      rememberLanguage(next);
      // Signed in, the account's language becomes `next` too (just below).
      const current = queryClient.getQueryData<AccountSettings>(SETTINGS_KEY)?.language ?? null;
      setChosen({ language: next, saved: getStoredToken() && current ? next : current });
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

/**
 * For pages written in one language (the public pages): everything inside uses `language`.
 * Choosing the other language there saves the choice, then calls `onLeave` to change page.
 */
export function FixedLanguage({
  language,
  onLeave,
  children,
}: {
  language: Language;
  onLeave: () => void;
  children: ReactNode;
}) {
  const { setLanguage } = useLanguage();
  const value = {
    language,
    setLanguage: (next: Language) => {
      setLanguage(next);
      if (next !== language) onLeave();
    },
  };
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

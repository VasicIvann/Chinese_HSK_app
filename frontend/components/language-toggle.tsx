"use client";

import { Languages } from "lucide-react";

import { Button } from "@/components/ui/button";
import { messages, useLanguage, useT } from "@/lib/i18n";

const M = messages({
  en: { label: "Langue : passer en français", short: "EN", title: "Switch to French" },
  fr: { label: "Language: switch to English", short: "FR", title: "Passer en anglais" },
});

/** FR / EN switch next to the theme button; saved on the account when signed in. */
export function LanguageToggle() {
  const { language, setLanguage } = useLanguage();
  const t = useT(M);
  return (
    <Button
      variant="ghost"
      size="sm"
      aria-label={t.label}
      title={t.title}
      onClick={() => setLanguage(language === "fr" ? "en" : "fr")}
      className="gap-1 px-2 font-semibold"
      data-testid="language-toggle"
    >
      <Languages className="h-4 w-4" />
      {t.short}
    </Button>
  );
}

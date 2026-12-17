"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { messages, useT } from "@/lib/i18n";

const M = messages({
  en: {
    dark: "Dark mode",
    light: "Light mode",
    system: "System mode",
    change: (current: string) => `Change theme (current: ${current})`,
  },
  fr: {
    dark: "Mode sombre",
    light: "Mode clair",
    system: "Mode système",
    change: (current: string) => `Changer le thème (actuel : ${current})`,
  },
});

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const t = useT(M);
  // False during SSR/hydration, true after: the theme is only known client-side.
  const mounted = useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false
  );

  if (!mounted) {
    return <Button variant="ghost" size="icon" aria-label="Theme" disabled />;
  }

  const next = theme === "dark" ? "system" : theme === "light" ? "dark" : "light";
  const Icon =
    theme === "dark" ? Moon : theme === "light" ? Sun : Monitor;
  const label = theme === "dark" ? t.dark : theme === "light" ? t.light : t.system;

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={t.change(label)}
      title={label}
      onClick={() => setTheme(next)}
    >
      <Icon className="h-5 w-5" />
    </Button>
  );
}

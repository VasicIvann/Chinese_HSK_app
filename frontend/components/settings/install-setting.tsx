"use client";

import { Download } from "lucide-react";

import { Button } from "@/components/ui/button";
import { messages, useT } from "@/lib/i18n";
import { install, PLAY_URL, useInstall } from "@/lib/pwa";

const M = messages({
  en: {
    label: "Install the app",
    how: "HSK Trainer on your home screen, full screen, with your account.",
    ios: "In Safari, touch Share, then “Add to Home Screen”.",
    install: "Install",
    play: "Get it on Google Play",
  },
  fr: {
    label: "Installer l'application",
    how: "HSK Trainer sur ton écran d'accueil, en plein écran, avec ton compte.",
    ios: "Dans Safari, touche Partager, puis « Sur l'écran d'accueil ».",
    install: "Installer",
    play: "Disponible sur Google Play",
  },
});

/** Shown only where it can be installed, and not once it is. */
export function InstallSetting() {
  const t = useT(M);
  const state = useInstall();
  if (state === "installed" || state === "no") return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 p-5 sm:px-6">
      <div className="min-w-[12rem] flex-1">
        <p className="font-medium">{t.label}</p>
        <p className="mt-0.5 text-sm text-muted-foreground">{state === "ios" ? t.ios : t.how}</p>
      </div>
      {state === "ready" &&
        (PLAY_URL && /Android/.test(navigator.userAgent) ? (
          <Button asChild variant="outline" size="sm">
            <a href={PLAY_URL}>{t.play}</a>
          </Button>
        ) : (
          <Button variant="outline" size="sm" onClick={() => void install()}>
            <Download className="h-4 w-4" aria-hidden />
            {t.install}
          </Button>
        ))}
    </div>
  );
}

"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef } from "react";

import { DesignPicker } from "@/components/settings/design-picker";
import { Button } from "@/components/ui/button";
import { markDesignOffered } from "@/lib/design";
import { messages, useT } from "@/lib/i18n";

const M = messages({
  en: {
    title: "New: choose your design",
    intro: "HSK Trainer now has four looks. Tap one to try it; your progress and the exercises do not change.",
    done: "Continue with this design",
    later: "You can switch at any time in Settings.",
    close: "Close",
  },
  fr: {
    title: "Nouveau : choisis ton design",
    intro: "HSK Trainer a maintenant quatre looks. Touche-en un pour l'essayer : ta progression et les exercices ne changent pas.",
    done: "Continuer avec ce design",
    later: "Tu peux en changer à tout moment dans les réglages.",
    close: "Fermer",
  },
});

/**
 * Presents the designs once on this device to learners who already had an account (new ones choose
 * in the welcome steps). Closing it, in any way, keeps the design on screen and never asks again.
 */
export function DesignPrompt({ onClose }: { onClose: () => void }) {
  const t = useT(M);
  const titleId = useId();
  const dialog = useRef<HTMLDivElement>(null);
  // Seen is enough: leaving the page with it open does not bring it back.
  useEffect(() => markDesignOffered(), []);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    dialog.current?.focus();
    return () => opener?.focus?.();
  }, []);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    // Lighter than the other dialogs: the design tried shows behind.
    <div className="fixed inset-0 z-[55] flex items-center justify-center bg-black/35 p-4" onClick={onClose}>
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative max-h-[94dvh] w-full max-w-lg overflow-y-auto rounded-3xl bg-card p-5 text-card-foreground shadow-2xl outline-none sm:p-6"
        onClick={(event) => event.stopPropagation()}
        // The quizzes behind have keyboard shortcuts.
        onKeyDown={(event) => event.key !== "Escape" && event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={t.close}
          className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <X className="h-5 w-5" />
        </button>
        <h2 id={titleId} className="pr-10 text-xl font-bold tracking-tight">
          {t.title}
        </h2>
        <p className="mb-4 mt-1.5 text-sm leading-relaxed text-muted-foreground">{t.intro}</p>
        <DesignPicker compact />
        <Button type="button" size="lg" className="mt-3 w-full" onClick={onClose}>
          {t.done}
        </Button>
        <p className="mt-2 text-center text-xs text-muted-foreground">{t.later}</p>
      </div>
    </div>
  );
}

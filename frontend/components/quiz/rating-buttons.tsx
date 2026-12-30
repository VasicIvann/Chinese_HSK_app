"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import type { RatingEnum } from "@/lib/api/types";
import { useTr } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const RATING_BUTTONS: { rating: RatingEnum; label: { en: string; fr: string }; key: string; tone: string }[] = [
  { rating: "again", label: { en: "Wrong", fr: "Faux" }, key: "1", tone: "border-destructive/40 hover:bg-destructive/10 text-destructive" },
  { rating: "hard", label: { en: "Hard", fr: "Difficile" }, key: "2", tone: "border-amber-500/40 hover:bg-amber-500/10 text-amber-600 dark:text-amber-400" },
  { rating: "good", label: { en: "Right", fr: "Juste" }, key: "3", tone: "border-emerald-500/40 hover:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
  { rating: "easy", label: { en: "I know it", fr: "Je connais" }, key: "4", tone: "border-sky-500/40 hover:bg-sky-500/10 text-sky-600 dark:text-sky-400" },
];

export function RatingButtons({
  onRate,
  disabled,
  enableShortcuts = true,
  compact = false,
}: {
  onRate: (rating: RatingEnum) => void;
  disabled?: boolean;
  enableShortcuts?: boolean;
  /** One low row, for the foot of an exercise (the keys belong to the large ones). */
  compact?: boolean;
}) {
  const tr = useTr();
  useEffect(() => {
    if (!enableShortcuts || compact || disabled) return;
    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) {
        return;
      }
      const match = RATING_BUTTONS.find((b) => b.key === event.key);
      if (match) {
        event.preventDefault();
        onRate(match.rating);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onRate, disabled, enableShortcuts, compact]);

  return (
    <div className={cn("grid", compact ? "grid-cols-[1fr_1.15fr_1fr_1.35fr] gap-1.5" : "grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3")}>
      {RATING_BUTTONS.map((btn) => (
        <Button
          key={btn.rating}
          type="button"
          variant="outline"
          size="xl"
          disabled={disabled}
          onClick={() => onRate(btn.rating)}
          className={cn(
            "flex flex-col items-center justify-center gap-0.5 font-semibold",
            compact ? "h-11 px-0 text-[13px] tracking-tight" : "h-16 text-base sm:h-20",
            btn.tone
          )}
        >
          <span>{tr(btn.label.en, btn.label.fr)}</span>
          {enableShortcuts && !compact && (
            <span className="hidden text-xs font-normal opacity-60 pointer-fine:inline">[{btn.key}]</span>
          )}
        </Button>
      ))}
    </div>
  );
}

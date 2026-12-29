"use client";

import type { DailyGoal } from "@/lib/api/types";
import { messages, useT } from "@/lib/i18n";
import { DAILY_GOALS } from "@/lib/study-settings";
import { cn } from "@/lib/utils";

const M = messages({
  en: {
    aria: "Daily goal",
    names: { "50": "Relaxed", "100": "Regular", "200": "Serious", "400": "Intense" } as Record<string, string>,
    words: (n: number) => `about ${n} words`,
  },
  fr: {
    aria: "Objectif quotidien",
    names: { "50": "Tranquille", "100": "Régulier", "200": "Sérieux", "400": "Intense" } as Record<string, string>,
    words: (n: number) => `environ ${n} mots`,
  },
});

/** A vocabulary card known earns 5 XP. */
const XP_PER_WORD = 5;

/** The four daily goals, as a radio group. */
export function GoalPicker({ value, onChange }: { value: DailyGoal; onChange: (goal: DailyGoal) => void }) {
  const t = useT(M);
  return (
    <div role="radiogroup" aria-label={t.aria} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {DAILY_GOALS.map((goal) => {
        const active = goal === value;
        return (
          <button
            key={goal}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(goal)}
            className={cn(
              "rounded-xl border-2 px-3 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              active ? "border-primary bg-accent/50" : "border-border hover:border-primary/50"
            )}
          >
            <span className="block text-sm font-semibold">{t.names[String(goal)]}</span>
            <span className="block text-xl font-bold tabular-nums">{goal} XP</span>
            <span className="block text-xs text-muted-foreground">{t.words(goal / XP_PER_WORD)}</span>
          </button>
        );
      })}
    </div>
  );
}

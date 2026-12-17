"use client";

import { useState } from "react";

import type { ExerciseLevel } from "@/lib/api/exercises";
import { useTr } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const KEY = "hsk.exercise-level";
const LEVELS: ExerciseLevel[] = [1, 2, 3, 4, 5];

function readLevel(fallback: ExerciseLevel): ExerciseLevel {
  try {
    const value = Number(window.localStorage.getItem(KEY));
    return (LEVELS as number[]).includes(value) ? (value as ExerciseLevel) : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Level shared by the exercise tabs and free writing (remembered on this device).
 * `fallback` is only the first-visit level, before anything is stored.
 */
export function useExerciseLevel(fallback: ExerciseLevel = 1): [ExerciseLevel, (level: ExerciseLevel) => void] {
  const [level, setLevelState] = useState<ExerciseLevel>(() =>
    typeof window === "undefined" ? fallback : readLevel(fallback)
  );
  const setLevel = (next: ExerciseLevel) => {
    setLevelState(next);
    try {
      window.localStorage.setItem(KEY, String(next));
    } catch {
      // private mode: the choice just isn't remembered
    }
  };
  return [level, setLevel];
}

export function LevelPicker({ level, onChange }: { level: ExerciseLevel; onChange: (level: ExerciseLevel) => void }) {
  const tr = useTr();
  return (
    <div role="radiogroup" aria-label={tr("HSK level", "Niveau HSK")} className="flex gap-1.5 sm:gap-2">
      {LEVELS.map((lv) => (
        <button
          key={lv}
          type="button"
          role="radio"
          aria-checked={lv === level}
          onClick={() => onChange(lv)}
          className={cn(
            "h-11 min-w-0 flex-1 whitespace-nowrap rounded-md border px-1 text-sm font-medium transition-colors sm:flex-none sm:px-5",
            lv === level ? "border-primary bg-primary text-primary-foreground shadow" : "border-input hover:bg-accent"
          )}
        >
          HSK {lv}
        </button>
      ))}
    </div>
  );
}

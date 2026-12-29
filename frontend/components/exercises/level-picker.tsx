"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { getAccountSettings } from "@/lib/api/endpoints";
import type { ExerciseLevel } from "@/lib/api/exercises";
import { accountSettingsKey } from "@/lib/hsk-version";
import { useTr } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const KEY = "hsk.exercise-level";
const LEVELS: ExerciseLevel[] = [1, 2, 3, 4, 5];

function readLevel(): ExerciseLevel | null {
  try {
    const value = Number(window.localStorage.getItem(KEY));
    return (LEVELS as number[]).includes(value) ? (value as ExerciseLevel) : null;
  } catch {
    return null;
  }
}

/** Remembers the level for the exercise tabs of this device (also set by Settings). */
export function rememberExerciseLevel(level: ExerciseLevel) {
  try {
    window.localStorage.setItem(KEY, String(level));
  } catch {
    // private mode: the choice just isn't remembered
  }
}

/**
 * Level shared by the exercise tabs and free writing (remembered on this device).
 * Before anything is picked on this device: the level of the account's settings, else `fallback`.
 */
export function useExerciseLevel(fallback: ExerciseLevel = 1): [ExerciseLevel, (level: ExerciseLevel) => void] {
  const [picked, setPicked] = useState<ExerciseLevel | null>(() => (typeof window === "undefined" ? null : readLevel()));
  const settings = useQuery({ queryKey: accountSettingsKey, queryFn: getAccountSettings, staleTime: 5 * 60_000 });
  const setLevel = (next: ExerciseLevel) => {
    setPicked(next);
    rememberExerciseLevel(next);
  };
  return [picked ?? settings.data?.hsk_level ?? fallback, setLevel];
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

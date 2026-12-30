"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { getAccountSettings } from "@/lib/api/endpoints";
import type { ExerciseLevel } from "@/lib/api/exercises";
import { accountSettingsKey, DEFAULT_HSK_VERSION, useHskVersion } from "@/lib/hsk-version";
import { useTr } from "@/lib/i18n";
import { levelsOf, type LevelTopic, withinLevels } from "@/lib/levels";
import { cn } from "@/lib/utils";

const KEY = "hsk.exercise-level";

function readLevel(): ExerciseLevel | null {
  try {
    const value = Number(window.localStorage.getItem(KEY));
    return (levelsOf("3.0") as number[]).includes(value) ? (value as ExerciseLevel) : null;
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
 * A section that does not go as high shows its highest level; the choice itself is kept.
 */
export function useExerciseLevel(
  topic: LevelTopic,
  fallback: ExerciseLevel = 1
): [ExerciseLevel, (level: ExerciseLevel) => void] {
  const [picked, setPicked] = useState<ExerciseLevel | null>(() => (typeof window === "undefined" ? null : readLevel()));
  const settings = useQuery({ queryKey: accountSettingsKey, queryFn: getAccountSettings, staleTime: 5 * 60_000 });
  const setLevel = (next: ExerciseLevel) => {
    setPicked(next);
    rememberExerciseLevel(next);
  };
  const level = picked ?? settings.data?.hsk_level ?? fallback;
  return [withinLevels(level, settings.data?.hsk_version ?? DEFAULT_HSK_VERSION, topic), setLevel];
}

export function LevelPicker({
  level,
  topic = "words",
  onChange,
}: {
  level: ExerciseLevel;
  topic?: LevelTopic;
  onChange: (level: ExerciseLevel) => void;
}) {
  const tr = useTr();
  const { version } = useHskVersion();
  return (
    <div role="radiogroup" aria-label={tr("HSK level", "Niveau HSK")} className="flex gap-1 sm:gap-2">
      {levelsOf(version, topic).map((lv) => (
        <button
          key={lv}
          type="button"
          role="radio"
          aria-checked={lv === level}
          onClick={() => onChange(lv)}
          className={cn(
            "h-11 min-w-0 flex-1 whitespace-nowrap rounded-md border px-0 text-[0.8125rem] font-medium tracking-tight transition-colors sm:flex-none sm:px-5 sm:text-sm sm:tracking-normal",
            lv === level ? "border-primary bg-primary text-primary-foreground shadow" : "border-input hover:bg-accent"
          )}
        >
          HSK {lv}
        </button>
      ))}
    </div>
  );
}

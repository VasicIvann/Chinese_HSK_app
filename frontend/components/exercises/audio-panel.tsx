"use client";

import { Headphones, RotateCcw, Square } from "lucide-react";
import { useEffect, useRef } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import type { AudioLine } from "@/lib/api/exercises";
import { AUDIO_SPEEDS, useAudioSpeed, useScriptPlayer, type AudioSpeed } from "@/lib/speech";
import { useTr } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * The recording of one question. Like the real paper, it plays on its own when the
 * question appears (twice up to HSK 3, once from HSK 4); "Réécouter" plays it once more.
 */
export function AudioPanel({
  script,
  autoPlay = true,
  times = 2,
  className,
}: {
  script: AudioLine[];
  autoPlay?: boolean;
  times?: number;
  className?: string;
}) {
  const { play, stop, playing, supported } = useScriptPlayer();
  const [speed, setSpeed] = useAudioSpeed();
  // 1x is the usual listening rate; 0.75x slows the recording down.
  const rate = 0.85 * speed;
  const started = useRef(false);
  const t = useTr();

  useEffect(() => {
    if (!autoPlay || started.current) return;
    started.current = true;
    // Let the voices load (first question of a set) before speaking.
    const timer = window.setTimeout(() => {
      const error = play(script, { times, rate });
      if (error) toast.error(error);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [autoPlay, play, script, times, rate]); // started once: a speed change applies from the next play

  const replay = () => {
    const error = play(script, { times: 1, rate });
    if (error) toast.error(error);
  };

  return (
    <div className={cn("flex flex-col items-center gap-3 rounded-xl border border-border bg-card px-4 py-6", className)}>
      <div
        className={cn(
          "flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary transition-transform",
          playing && "animate-pulse"
        )}
        aria-hidden
      >
        <Headphones className="h-7 w-7" />
      </div>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {!supported
          ? t("Audio is not available in this browser.", "Audio indisponible dans ce navigateur.")
          : playing
            ? t("Listening…", "Écoute…")
            : times === 1
              ? t("Listen to the recording (played once, as in the exam).", "Écoute l'enregistrement (lu une fois, comme à l'examen).")
              : t("Listen to the recording (played twice).", "Écoute l'enregistrement (lu deux fois).")}
      </p>
      {playing ? (
        <Button type="button" variant="outline" size="sm" onClick={stop}>
          <Square className="h-4 w-4" />
          {t("Stop", "Arrêter")}
        </Button>
      ) : (
        <Button type="button" variant="outline" size="sm" onClick={replay} disabled={!supported}>
          <RotateCcw className="h-4 w-4" />
          {t("Play again", "Réécouter")}
        </Button>
      )}
      <div className="flex items-center gap-1 text-xs text-muted-foreground" role="group" aria-label={t("Playback speed", "Vitesse de lecture")}>
        <span className="mr-1">{t("Speed", "Vitesse")}</span>
        {AUDIO_SPEEDS.map((value: AudioSpeed) => (
          <button
            key={value}
            type="button"
            aria-pressed={speed === value}
            onClick={() => setSpeed(value)}
            className={cn(
              "rounded-md border px-2 py-1 font-medium transition-colors",
              speed === value
                ? "border-primary bg-primary/10 text-primary"
                : "border-border hover:border-primary/60"
            )}
          >
            {value === 1 ? "1×" : "0.75×"}
          </button>
        ))}
      </div>
    </div>
  );
}

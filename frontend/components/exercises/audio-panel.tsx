"use client";

import { Headphones, RotateCcw, Square } from "lucide-react";
import { useEffect, useRef } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import type { AudioLine } from "@/lib/api/exercises";
import { useScriptPlayer } from "@/lib/speech";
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
  const started = useRef(false);
  const t = useTr();

  useEffect(() => {
    if (!autoPlay || started.current) return;
    started.current = true;
    // Let the voices load (first question of a set) before speaking.
    const timer = window.setTimeout(() => {
      const error = play(script, { times });
      if (error) toast.error(error);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [autoPlay, play, script, times]);

  const replay = () => {
    const error = play(script, { times: 1 });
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
    </div>
  );
}

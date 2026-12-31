"use client";

import { useQuery } from "@tanstack/react-query";
import { Lock, Play } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";

import { Coin } from "@/components/game/chest";
import { Wheel } from "@/components/game/wheel";
import { Button } from "@/components/ui/button";
import { getWheel, WHEEL_KEY } from "@/lib/api/wheel";
import { messages, useLocale, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const WheelGame = dynamic(() => import("@/components/game/wheel-game").then((m) => m.WheelGame), { ssr: false });

const M = messages({
  en: {
    locked: "Earn your wheel of the day",
    lockedHow: (n: number) => `A quiz of ${n} words to review, and the wheel is yours to spin.`,
    leftHow: (n: number) => (n === 1 ? "One more word and the wheel is yours to spin." : `${n} more words and the wheel is yours to spin.`),
    quiz: "Start the quiz",
    resume: "Continue",
    progress: "Quiz of the day",
    ready: "Your wheel of the day is ready",
    readyHow: "Coins or a chest to win, one free spin a day.",
    spin: "Spin",
    done: "The wheel comes back tomorrow",
    doneHow: "Or spin it again with your coins.",
    again: "Play again",
  },
  fr: {
    locked: "Gagne ta roue du jour",
    lockedHow: (n: number) => `Un quiz de ${n} mots de révision, et tu peux la lancer.`,
    leftHow: (n: number) => (n === 1 ? "Encore un mot et tu peux la lancer." : `Encore ${n} mots et tu peux la lancer.`),
    quiz: "Lancer le quiz",
    resume: "Continuer",
    progress: "Quiz du jour",
    ready: "Ta roue du jour est prête",
    readyHow: "Des pièces ou un coffre à gagner, un tour gratuit par jour.",
    spin: "Tourner",
    done: "La roue revient demain",
    doneHow: "Ou relance-la avec tes pièces.",
    again: "Rejouer",
  },
});

/**
 * At the top of the quiz home, and after its quiz: first the quiz of the day, which opens the wheel, then the
 * free spin, then a quieter line until tomorrow.
 */
export function WheelCard({ onQuiz, disabled }: { onQuiz: () => void; disabled?: boolean }) {
  const t = useT(M);
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const { data } = useQuery({ queryKey: WHEEL_KEY, queryFn: getWheel, staleTime: 60_000 });
  if (!data?.places) return null;
  const over = !data.free && data.paid_left === 0;
  const quiz = data.free && data.quiz && !data.quiz.open ? data.quiz : null;
  const title = quiz ? t.locked : data.free ? t.ready : t.done;
  const how = quiz ? (quiz.done > 0 ? t.leftHow(quiz.size - quiz.done) : t.lockedHow(quiz.size)) : data.free ? t.readyHow : t.doneHow;
  return (
    <>
      <section
        aria-label={title}
        className={cn(
          "flex items-center gap-4 rounded-2xl",
          data.free ? "wheel-stage relative overflow-hidden p-4 shadow-lg sm:gap-6 sm:p-5" : "border border-border bg-card px-4 py-3 text-card-foreground sm:px-6"
        )}
      >
        <div className={cn("relative shrink-0", data.free ? "w-24 sm:w-28" : "w-12 opacity-80", data.free && !quiz && "wheel-idle")}>
          <Wheel places={data.places} mini className={quiz ? "wheel-locked" : undefined} />
          {quiz && (
            <span className="wheel-lock" aria-hidden>
              <Lock className="h-1/2 w-1/2" strokeWidth={2.6} />
            </span>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className={cn("font-semibold leading-tight", data.free && "text-lg sm:text-xl")}>{title}</h2>
            {!over && <p className={cn("text-sm", data.free ? "opacity-85" : "text-muted-foreground")}>{how}</p>}
            {quiz && quiz.done > 0 && (
              <div className="wheel-progress mt-2" role="progressbar" aria-label={t.progress} aria-valuemin={0} aria-valuemax={quiz.size} aria-valuenow={quiz.done}>
                <span style={{ width: `${(quiz.done / quiz.size) * 100}%` }} />
              </div>
            )}
          </div>
          {quiz && (
            <Button size="lg" className="shrink-0 self-start sm:self-auto" disabled={disabled} onClick={onQuiz}>
              <Play className="h-4 w-4" />
              {quiz.done > 0 ? t.resume : t.quiz}
            </Button>
          )}
          {!over && !quiz && (
            <Button size={data.free ? "lg" : "sm"} variant={data.free ? "default" : "outline"} className="self-start sm:self-auto" onClick={() => setOpen(true)}>
              {data.free ? (
                t.spin
              ) : (
                <>
                  {t.again}
                  <span className="wheel-price">
                    <Coin className="h-4 w-4" />
                    {data.prices.again.toLocaleString(locale)}
                  </span>
                </>
              )}
            </Button>
          )}
        </div>
      </section>
      {open && <WheelGame initial={data} onClose={() => setOpen(false)} />}
    </>
  );
}

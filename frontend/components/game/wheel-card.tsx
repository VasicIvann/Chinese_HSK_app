"use client";

import { useQuery } from "@tanstack/react-query";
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
    ready: "Your wheel of the day is ready",
    readyHow: "Coins or a chest to win, one free spin a day.",
    spin: "Spin",
    done: "The wheel comes back tomorrow",
    doneHow: "Or spin it again with your coins.",
    again: "Play again",
  },
  fr: {
    ready: "Ta roue du jour est prête",
    readyHow: "Des pièces ou un coffre à gagner, un tour gratuit par jour.",
    spin: "Tourner",
    done: "La roue revient demain",
    doneHow: "Ou relance-la avec tes pièces.",
    again: "Rejouer",
  },
});

/** At the top of the quiz home: the free spin of the day, then a quieter line until tomorrow. */
export function WheelCard() {
  const t = useT(M);
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const { data } = useQuery({ queryKey: WHEEL_KEY, queryFn: getWheel, staleTime: 60_000 });
  if (!data?.places) return null;
  const over = !data.free && data.paid_left === 0;
  return (
    <>
      <section
        aria-label={data.free ? t.ready : t.done}
        className={cn(
          "flex items-center gap-4 rounded-2xl",
          data.free ? "wheel-stage relative overflow-hidden p-4 shadow-lg sm:gap-6 sm:p-5" : "border border-border bg-card px-4 py-3 text-card-foreground sm:px-6"
        )}
      >
        <div className={cn("shrink-0", data.free ? "wheel-idle w-24 sm:w-28" : "w-12 opacity-80")}>
          <Wheel places={data.places} mini />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className={cn("font-semibold leading-tight", data.free && "text-lg sm:text-xl")}>{data.free ? t.ready : t.done}</h2>
            {!over && <p className={cn("text-sm", data.free ? "opacity-85" : "text-muted-foreground")}>{data.free ? t.readyHow : t.doneHow}</p>}
          </div>
          {!over && (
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

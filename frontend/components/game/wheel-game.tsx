"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";

import { Chest, CHEST_TEXT, Coin } from "@/components/game/chest";
import { Particles } from "@/components/game/particles";
import { Wheel } from "@/components/game/wheel";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/client";
import { PROGRESS_KEY } from "@/lib/api/progress";
import { spinWheel, WHEEL_KEY, type WheelMode, type WheelSpin, type WheelState } from "@/lib/api/wheel";
import { sounds } from "@/lib/game/sounds";
import { doubledPlaces, ease, luckOf, SPIN_MS, stepOf, stopAngle } from "@/lib/game/wheel";
import { messages, useLocale, useT } from "@/lib/i18n";
import { haptic } from "@/lib/native";
import { useQuietNotices } from "@/lib/quiet";

const M = messages({
  en: {
    title: "The wheel of the day",
    ready: "One free spin a day",
    spin: "Spin the wheel",
    turning: "It turns…",
    luck: { great: "great luck", good: "luck", nothing: "neither good nor bad", bad: "a little bad luck" },
    won: (n: string) => `+${n} coins`,
    lost: (n: string) => `−${n} coins`,
    nothing: "Nothing this time",
    spared: "Nothing to lose: your purse is empty",
    chest: (name: string) => name,
    chests: (name: string) => `2 × ${name}`,
    again: "Spin again",
    double: "Double!",
    doubleHow: "It starts again, and everything counts twice.",
    turningTwice: "It turns, and everything counts twice…",
    doublePlace: "Double",
    left: (n: number) => (n === 1 ? "One more paid spin today" : `${n} more paid spins today`),
    none: "That is all for today. The wheel comes back tomorrow.",
    openChest: "See my chests",
    done: "Continue",
    have: "Your coins",
    odds: "The odds",
    oddsHow: "On Double, the wheel starts again by itself with everything ×2, losses included. On average a spin brings about 170 coins, chests included. Spinning again costs more than that: it is for fun, not to get rich.",
    failed: "The wheel is stuck. Please try again.",
    close: "Close",
  },
  fr: {
    title: "La roue du jour",
    ready: "Un tour gratuit par jour",
    spin: "Lancer la roue",
    turning: "Elle tourne…",
    luck: { great: "grande chance", good: "chance", nothing: "ni bien ni mal", bad: "petite malchance" },
    won: (n: string) => `+${n} pièces`,
    lost: (n: string) => `−${n} pièces`,
    nothing: "Rien, cette fois",
    spared: "Rien à perdre : ta bourse est vide",
    chest: (name: string) => name,
    chests: (name: string) => `2 × ${name}`,
    again: "Relancer",
    double: "Double !",
    doubleHow: "Elle repart, et tout compte deux fois.",
    turningTwice: "Elle tourne, et tout compte deux fois…",
    doublePlace: "Double",
    left: (n: number) => (n === 1 ? "Encore une relance aujourd'hui" : `Encore ${n} relances aujourd'hui`),
    none: "C'est tout pour aujourd'hui. La roue revient demain.",
    openChest: "Voir mes coffres",
    done: "Continuer",
    have: "Tes pièces",
    odds: "Les chances",
    oddsHow: "Sur Double, la roue repart toute seule avec tout en ×2, pertes comprises. Un tour rapporte en moyenne 170 pièces, coffres compris. Relancer coûte plus que ça : c'est pour s'amuser, pas pour s'enrichir.",
    failed: "La roue est coincée. Réessaie.",
    close: "Fermer",
  },
});

/** Time to see "Double", then to see the numbers change, before it starts again. */
const DOUBLE_MS = [1700, 900];
const COLORS = ["#ffd34a", "#f3a51d", "#fff0b8", "#d5402f", "#2c8a5f"];

/** Full screen: the wheel turns, then says what it gave. Decided by the server before it starts. */
export function WheelGame({ initial, onClose }: { initial: WheelState; onClose: () => void }) {
  const t = useT(M);
  const chestNames = useT(CHEST_TEXT);
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [state, setState] = useState(initial);
  const [turning, setTurning] = useState(false);
  const [times, setTimes] = useState<1 | 2>(1);
  const [result, setResult] = useState<WheelSpin | null>(null);
  /** It has just stopped on Double. */
  const [doubling, setDoubling] = useState(false);
  const [burst, setBurst] = useState(0);
  const disc = useRef<HTMLDivElement>(null);
  const pointer = useRef<SVGSVGElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const angle = useRef(0);
  const frame = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Badges and envelopes wait until the wheel is closed.
  useQuietNotices(true);

  const fmt = (n: number) => n.toLocaleString(locale);

  const arrive = useCallback(
    (spin: WheelSpin) => {
      setTurning(false);
      setResult(spin);
      setState(spin.state);
      queryClient.setQueryData(WHEEL_KEY, spin.state);
      void queryClient.invalidateQueries({ queryKey: PROGRESS_KEY });
      void queryClient.invalidateQueries({ queryKey: ["game"] });
      const luck = luckOf({ ...spin, places: spin.state.places }).key;
      if (luck === "great" || luck === "good") {
        setBurst((b) => b + 1);
        sounds.lucky(luck === "great");
        haptic("success", luck === "great" ? [30, 40, 30, 40, 80] : [25, 40, 25]);
      } else {
        sounds.unlucky();
        haptic("light", 20);
      }
    },
    [queryClient]
  );

  const turnTo = useCallback(
    (index: number, step: number, then: () => void) => {
      const from = angle.current;
      const to = stopAngle(from, index, step);
      const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      const lasts = still ? 0 : SPIN_MS;
      const start = performance.now();
      let place = Math.floor(from / step + 0.5);
      let kick = 0;
      let last = start;
      const draw = (now: number) => {
        const p = lasts ? Math.min(1, (now - start) / lasts) : 1;
        const at = from + (to - from) * ease(p);
        angle.current = at;
        disc.current?.style.setProperty("--turn", at.toFixed(2));
        // Each place that goes by lifts the pointer, which falls back.
        const passing = Math.floor(at / step + 0.5);
        if (passing !== place) {
          place = passing;
          kick = 24;
          sounds.tick(1 - p);
          if (p > 0.5) haptic("light", 6);
        }
        kick *= 0.86 ** ((now - last) / 16.7);
        last = now;
        pointer.current?.style.setProperty("--kick", kick.toFixed(1));
        if (p < 1) frame.current = requestAnimationFrame(draw);
        else {
          pointer.current?.style.setProperty("--kick", "0");
          then();
        }
      };
      frame.current = requestAnimationFrame(draw);
    },
    []
  );
  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
      clearTimeout(timer.current);
    },
    []
  );

  /** Straight to its place, or by Double: a stop, the wheel turns to gold, and off again. */
  const play = useCallback(
    (spin: WheelSpin) => {
      const { places } = spin.state;
      const double = places.findIndex((place) => place.double);
      if (spin.times === 1 || double < 0) return turnTo(spin.index, stepOf(places), () => arrive(spin));
      const golden = doubledPlaces(places);
      turnTo(double, stepOf(places), () => {
        setDoubling(true);
        setBurst((b) => b + 1);
        sounds.lucky(true);
        haptic("success", [30, 40, 30, 40, 80]);
        timer.current = setTimeout(() => {
          angle.current = 0;
          disc.current?.style.setProperty("--turn", "0");
          setTimes(2);
          setDoubling(false);
          sounds.upgrade();
          timer.current = setTimeout(() => turnTo(golden.indexOf(places[spin.index]), stepOf(golden), () => arrive(spin)), DOUBLE_MS[1]);
        }, DOUBLE_MS[0]);
      });
    },
    [turnTo, arrive]
  );

  const spin = useMutation({
    mutationFn: spinWheel,
    onSuccess: play,
    onError: (error) => {
      setTurning(false);
      toast.error(error instanceof ApiError && error.detail ? error.detail : t.failed);
      void queryClient.invalidateQueries({ queryKey: WHEEL_KEY });
    },
  });
  const launch = (mode: WheelMode) => {
    if (turning) return;
    setResult(null);
    setTurning(true);
    if (times === 2) {
      // Back to the wheel of every day.
      setTimes(1);
      angle.current = 0;
      disc.current?.style.setProperty("--turn", "0");
    }
    if (mode !== "free") setState((s) => ({ ...s, coins: s.coins - s.prices[mode] }));
    sounds.knock(1);
    spin.mutate(mode);
  };

  // Closed while it turns: what it gave is already paid.
  const close = () => {
    void queryClient.invalidateQueries({ queryKey: WHEEL_KEY });
    void queryClient.invalidateQueries({ queryKey: PROGRESS_KEY });
    onClose();
  };
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    box.current?.focus();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
      previous?.focus?.();
    };
  }, []);

  const luck = result && luckOf({ ...result, places: state.places });
  const said = !result
    ? null
    : result.chest
      ? (result.times === 2 ? t.chests : t.chest)(chestNames.name[result.chest])
      : result.change > 0
        ? t.won(fmt(result.change))
        : result.change < 0
          ? t.lost(fmt(-result.change))
          : state.places[result.index].coins < 0
            ? t.spared
            : t.nothing;
  // What is drawn: after Double, the wheel without that place.
  const places = times === 2 ? doubledPlaces(state.places) : state.places;
  const won = doubling ? places.findIndex((place) => place.double) : result ? places.indexOf(state.places[result.index]) : null;

  return createPortal(
    <div
      ref={box}
      role="dialog"
      aria-modal="true"
      aria-label={t.title}
      tabIndex={-1}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Escape") close();
      }}
      className="wheel-stage fixed inset-0 z-[70] flex flex-col overflow-y-auto outline-none"
    >
      <Particles burst={burst} colors={COLORS} count={luck?.key === "great" ? 170 : 80} origin={[0.5, 0.36]} />
      <div className="relative flex items-center justify-between gap-3 px-4 pb-1 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <p className="wheel-price text-base font-bold" aria-label={`${t.have}: ${fmt(state.coins)}`}>
          <Coin className="h-6 w-6" />
          {fmt(state.coins)}
        </p>
        <button type="button" onClick={close} aria-label={t.close} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
          <X className="h-6 w-6" />
        </button>
      </div>

      <div className="relative mx-auto flex w-full max-w-lg flex-col items-center gap-5 px-5 pt-[clamp(0rem,3dvh,2.5rem)] pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <h2 className="text-2xl font-bold">{t.title}</h2>
        <div className="relative w-full" style={{ maxWidth: "min(100%, 27rem, 54dvh)" } as CSSProperties}>
          <svg ref={pointer} viewBox="0 0 44 60" className="wheel-pointer" aria-hidden>
            <path d="M22 58 6 26a17 17 0 1 1 32 0Z" fill="var(--rim-edge)" />
            <path d="M22 50 10 25a13 13 0 1 1 24 0Z" fill="#cf2f25" />
            <circle cx="22" cy="18" r="6.5" fill="var(--rim-edge)" />
          </svg>
          <Wheel ref={disc} places={places} times={times} won={won} running={turning} />
        </div>

        <div aria-live="polite" className="flex min-h-[6.5rem] flex-col items-center justify-center text-center">
          {result && luck ? (
            <div key={burst + state.paid_left} className="wheel-result flex flex-col items-center gap-1" data-luck={luck.key}>
              <p className="flex items-center gap-2.5 text-balance font-extrabold tabular-nums data-[long]:text-2xl text-3xl" data-long={result.chest ? "" : undefined}>
                {result.chest ? <Chest kind={result.chest} className="!w-14" /> : result.change !== 0 && <Coin className="h-8 w-8" />}
                {said}
              </p>
              <p className="opacity-85">
                <span className="hanzi text-xl" lang="zh-CN">
                  {luck.hanzi}
                </span>{" "}
                {luck.pinyin}, « {t.luck[luck.key]} »
              </p>
            </div>
          ) : doubling ? (
            <div className="wheel-result flex flex-col items-center gap-1" data-luck="great">
              <p className="flex items-center gap-3 text-3xl font-extrabold">
                <span className="hanzi" lang="zh-CN">
                  加倍
                </span>
                {t.double}
              </p>
              <p className="opacity-85">{t.doubleHow}</p>
            </div>
          ) : (
            <p className="text-lg opacity-85">{turning ? (times === 2 ? t.turningTwice : t.turning) : state.free ? t.ready : state.paid_left > 0 ? t.left(state.paid_left) : t.none}</p>
          )}
        </div>

        <div className="flex w-full flex-col gap-2.5">
          {state.free ? (
            <Button size="lg" className="h-14 w-full text-lg" disabled={turning} onClick={() => launch("free")}>
              {t.spin}
            </Button>
          ) : (
            <>
              {result?.chest && (
                <Button asChild size="lg" className="w-full">
                  <Link href="/cards" onClick={close}>
                    {t.openChest}
                  </Link>
                </Button>
              )}
              {state.paid_left > 0 && (
                <button
                  type="button"
                  disabled={turning || state.coins < state.prices.again}
                  onClick={() => launch("again")}
                  className="flex min-h-14 flex-col items-center justify-center rounded-xl border-2 border-[#ffd968] bg-[#b97812]/70 px-2 py-1.5 font-bold transition-colors hover:bg-[#b97812] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-45"
                >
                  {t.again}
                  <span className="wheel-price text-sm font-semibold opacity-90">
                    <Coin className="h-4 w-4" />
                    {fmt(state.prices.again)}
                  </span>
                </button>
              )}
              {result && (
                <>
                  <p className="text-center text-sm opacity-80">{state.paid_left > 0 ? t.left(state.paid_left) : t.none}</p>
                  <button type="button" onClick={close} className="min-h-11 rounded-xl font-semibold underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                    {t.done}
                  </button>
                </>
              )}
            </>
          )}
          <details className="text-sm">
            <summary className="mx-auto w-fit cursor-pointer rounded px-2 py-1 opacity-80 hover:opacity-100">{t.odds}</summary>
            <ul className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-3">
              {[...state.places]
                .sort((a, b) => b.odds - a.odds)
                .map((place, i) => (
                  <li key={i} className="flex justify-between gap-2 tabular-nums">
                    <span className="truncate">{place.double ? t.doublePlace : place.chest ? chestNames.name[place.chest] : fmt(place.coins)}</span>
                    <span className="shrink-0 whitespace-nowrap opacity-80">{place.odds.toLocaleString(locale)} %</span>
                  </li>
                ))}
            </ul>
            <p className="mt-2 opacity-80">{t.oddsHow}</p>
          </details>
        </div>
      </div>
    </div>,
    document.body
  );
}

"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import { Coin } from "@/components/game/chest";
import { useRankName } from "@/components/progress/rank";
import { getProgress, onXp, PROGRESS_KEY, rankProgress, type ProgressSummary } from "@/lib/api/progress";
import { messages, useLanguage, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const M = messages({
  en: {
    earned: "XP earned",
    counting: "Counting your XP…",
    toNext: (xp: string, name: string) => `${xp} XP to ${name}`,
    top: "Highest rank reached",
    capped: "Daily limit reached: XP counts again tomorrow.",
    coins: (n: string) => `+${n} coins`,
    open: "Open a chest",
    see: "See my chests",
  },
  fr: {
    earned: "XP gagnés",
    counting: "Calcul de tes XP…",
    toNext: (xp: string, name: string) => `encore ${xp} XP avant ${name}`,
    top: "Rang le plus élevé atteint",
    capped: "Limite du jour atteinte : les XP comptent de nouveau demain.",
    coins: (n: string) => `+${n} pièces`,
    open: "Ouvrir un coffre",
    see: "Voir mes coffres",
  },
});

/** Price of the bamboo basket (backend/app/services/game_service.py). */
const CHEAPEST_CHEST = 150;

/** Always the server's current total (the cached one may predate the last answers). */
function useFreshProgress() {
  const queryClient = useQueryClient();
  return useCallback(
    () => queryClient.fetchQuery({ queryKey: PROGRESS_KEY, queryFn: getProgress, staleTime: 0 }),
    [queryClient]
  );
}

/**
 * XP total when a session starts (`active` turns true), to show what the session earned at
 * the end. Reset when `active` turns false (back to the setup screen).
 */
export function useXpBaseline(active: boolean): number | null {
  const fetchFresh = useFreshProgress();
  const [state, setState] = useState<{ active: boolean; xp: number | null }>({ active, xp: null });
  if (state.active !== active) setState({ active, xp: null }); // new session: new baseline
  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    fetchFresh()
      .then((p) => !cancelled && setState((s) => (s.active && s.xp === null ? { ...s, xp: p.xp } : s)))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [active, fetchFresh]);
  return active ? state.xp : null;
}

/**
 * "+N XP" on a quiz's end screen: the server total now minus the total when the session
 * started. Refreshed once the answers are saved (`pending` false) and on each XP event
 * (sets sent in the background announce what they earned).
 */
export function SessionXp({
  baseline,
  pending = false,
  className,
}: {
  baseline: number | null;
  pending?: boolean;
  className?: string;
}) {
  const t = useT(M);
  const { language } = useLanguage();
  const rankName = useRankName();
  const fetchFresh = useFreshProgress();
  const [now, setNow] = useState<ProgressSummary | null>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    const refresh = () =>
      fetchFresh()
        .then((p) => alive.current && setNow(p))
        .catch(() => undefined);
    if (!pending) refresh();
    const off = onXp(() => void refresh());
    return () => {
      alive.current = false;
      off();
    };
  }, [pending, fetchFresh]);

  if (baseline === null) return null;
  const fmt = (n: number) => new Intl.NumberFormat(language === "fr" ? "fr-FR" : "en-US").format(n);
  const gained = now ? Math.max(0, now.xp - baseline) : null;
  const capped = now !== null && now.today_xp >= now.daily_cap;
  const pct = now ? Math.round(rankProgress(now.xp, now.rank) * 100) : 0;

  return (
    <div
      data-testid="session-xp"
      aria-live="polite"
      className={cn(
        "flex w-full max-w-xs flex-col items-center gap-2 rounded-2xl border border-emerald-600/25 bg-emerald-50 px-5 py-3 text-center dark:border-emerald-400/25 dark:bg-emerald-950/40",
        className
      )}
    >
      {gained === null || pending ? (
        <p className="text-sm text-muted-foreground">{t.counting}</p>
      ) : (
        <>
          <p className="flex items-baseline gap-2">
            <span className="text-3xl font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
              +{fmt(gained)}
            </span>
            <span className="text-sm font-semibold text-emerald-800 dark:text-emerald-200">{t.earned}</span>
          </p>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-emerald-900/10 dark:bg-emerald-100/10" aria-hidden>
            <div className="h-full rounded-full bg-emerald-600 transition-[width] duration-700" style={{ width: `${pct}%` }} />
          </div>
          <p className="text-xs text-emerald-900/80 dark:text-emerald-100/80">
            {now!.rank.next_key && now!.rank.next_xp !== null
              ? t.toNext(fmt(now!.rank.next_xp - now!.xp), rankName(now!.rank.next_key))
              : t.top}
          </p>
          {capped && <p className="text-xs text-muted-foreground">{t.capped}</p>}
          {now?.game && (
            <Link
              href="/cards"
              className="mt-1 flex min-h-11 items-center gap-1.5 rounded-full bg-card px-4 text-sm font-semibold shadow-sm transition-colors hover:bg-accent"
            >
              <Coin />
              {gained > 0 && <span className="tabular-nums">{t.coins(fmt(gained))}</span>}
              <span className="text-primary">{now.game.chests > 0 || now.game.coins >= CHEAPEST_CHEST ? t.open : t.see}</span>
            </Link>
          )}
        </>
      )}
    </div>
  );
}

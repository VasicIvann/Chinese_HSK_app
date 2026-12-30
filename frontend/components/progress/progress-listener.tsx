"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { useProgress } from "@/components/progress/progress-chips";
import { RANK_INK, RankBadge, useRankName } from "@/components/progress/rank";
import { Button } from "@/components/ui/button";
import { LEADERBOARD_KEY, onXp, PROGRESS_KEY, putProfile, type RankInfo } from "@/lib/api/progress";
import { messages, useLanguage, useT } from "@/lib/i18n";
import { whenQuietEnds } from "@/lib/quiet";

const M = messages({
  en: {
    newRank: "New rank",
    youAre: (name: string) => `You are now ${name}`,
    reached: (xp: string) => `${xp} XP reached. Your new badge now goes with your nickname everywhere.`,
    goalReached: "Daily goal reached",
    goalReachedHow: (xp: string) => `${xp} XP today. Well done!`,
    next: (name: string, xp: string) => `Next rank: ${name}, at ${xp} XP.`,
    top: "You have reached the highest rank. Well done!",
    continue: "Continue",
    leaderboard: "See the leaderboard",
  },
  fr: {
    newRank: "Nouveau rang",
    youAre: (name: string) => `Tu es maintenant ${name}`,
    reached: (xp: string) => `${xp} XP atteints. Ton nouveau badge accompagne maintenant ton pseudo partout.`,
    goalReached: "Objectif du jour atteint",
    goalReachedHow: (xp: string) => `${xp} XP aujourd'hui. Bravo !`,
    next: (name: string, xp: string) => `Prochain rang : ${name}, à ${xp} XP.`,
    top: "Tu as atteint le rang le plus élevé. Bravo !",
    continue: "Continuer",
    leaderboard: "Voir le classement",
  },
});

/**
 * Mounted once in the app layout: shows the goal of the day and the new-rank dialog, refreshes the progress queries, and keeps the account's time zone in sync (the
 * streak's days follow it).
 */
export function ProgressListener() {
  const t = useT(M);
  const queryClient = useQueryClient();
  // A rank just reached, then its dialog once nothing is in progress.
  const [news, setNews] = useState<{ rank: RankInfo; total: number } | null>(null);
  const [rankUp, setRankUp] = useState<{ rank: RankInfo; total: number } | null>(null);
  const { data } = useProgress();
  const synced = useRef(false);

  // Vocabulary answers earn XP without an event: a new rank also shows in the refreshed totals.
  const [knownRank, setKnownRank] = useState<number | null>(null);
  if (data && (knownRank === null || data.rank.index > knownRank)) {
    setKnownRank(data.rank.index);
    if (knownRank !== null) setNews({ rank: data.rank, total: data.xp });
  }
  useEffect(() => {
    if (news) whenQuietEnds(() => setRankUp(news));
  }, [news]);

  // The goal is crossed between two readings of the same day's XP.
  const before = useRef<{ xp: number; goal: number } | null>(null);
  useEffect(() => {
    if (!data) return;
    const previous = before.current;
    before.current = { xp: data.today_xp, goal: data.daily_goal };
    if (previous && previous.goal === data.daily_goal && previous.xp < data.daily_goal && data.today_xp >= data.daily_goal) {
      whenQuietEnds(() => toast.success(t.goalReached, { description: t.goalReachedHow(String(data.today_xp)), duration: 5000 }));
    }
  }, [data, t]);

  useEffect(
    () =>
      onXp((award) => {
        queryClient.invalidateQueries({ queryKey: PROGRESS_KEY });
        queryClient.invalidateQueries({ queryKey: LEADERBOARD_KEY });
        if (award.ranked_up) {
          setKnownRank((known) => Math.max(known ?? 0, award.rank.index));
          setNews({ rank: award.rank, total: award.total });
        }
      }),
    [queryClient]
  );

  useEffect(() => {
    if (!data || synced.current) return;
    synced.current = true;
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && tz !== data.timezone) {
      putProfile({ timezone: tz })
        .then((fresh) => queryClient.setQueryData(PROGRESS_KEY, fresh))
        .catch(() => undefined);
    }
  }, [data, queryClient]);

  if (!rankUp) return null;
  return <RankUpDialog rank={rankUp.rank} total={rankUp.total} onClose={() => setRankUp(null)} />;
}

export function RankUpDialog({ rank, total, onClose }: { rank: RankInfo; total: number; onClose: () => void }) {
  const t = useT(M);
  const { language } = useLanguage();
  const rankName = useRankName();
  const button = useRef<HTMLButtonElement>(null);
  const fmt = (n: number) => new Intl.NumberFormat(language === "fr" ? "fr-FR" : "en-US").format(n);

  useEffect(() => {
    button.current?.focus();
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="rank-up-title"
        className="rank-up-card w-full max-w-sm rounded-3xl bg-card p-7 text-center shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="text-sm font-bold" style={{ color: RANK_INK[rank.key] }}>
          {t.newRank}
        </p>
        <div className="relative mx-auto my-4 flex h-40 w-40 items-center justify-center">
          <div
            className="absolute inset-0 rounded-full opacity-40 blur-2xl"
            style={{ background: RANK_INK[rank.key] }}
            aria-hidden
          />
          <RankBadge index={rank.index} size={148} className="rank-up-badge relative" />
        </div>
        <h2 id="rank-up-title" className="text-2xl font-bold tracking-tight">
          {t.youAre(rankName(rank.key))} <span className="hanzi" style={{ color: RANK_INK[rank.key] }}>{rank.hanzi}</span>
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {t.reached(fmt(total))}{" "}
          {rank.next_key && rank.next_xp !== null ? t.next(rankName(rank.next_key), fmt(rank.next_xp)) : t.top}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button ref={button} onClick={onClose}>
            {t.continue}
          </Button>
          <Button asChild variant="outline" onClick={onClose}>
            <Link href="/leaderboard">{t.leaderboard}</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

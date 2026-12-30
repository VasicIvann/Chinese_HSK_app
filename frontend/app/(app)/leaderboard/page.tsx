"use client";

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { ChevronDown, ChevronUp, Gift } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { useProgress } from "@/components/progress/progress-chips";
import { GiftDialog } from "@/components/gifts/gift-dialog";
import { CardChip } from "@/components/game/card-chip";
import { Flame, formatXp, ProfileAvatar, useRankName } from "@/components/progress/rank";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getLeaderboard, getMoreLeaderboard, LEADERBOARD_KEY, type LeaderboardEntry } from "@/lib/api/progress";
import { messages, useLanguage, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const M = messages({
  en: {
    title: "Leaderboard",
    intro: "Every HSK Learner, ranked by the XP earned since signing up.",
    settings: "Change your nickname or leave the leaderboard",
    place: "Place",
    learner: "HSK Learner",
    streak: "Streak",
    you: "You",
    streakDays: (n: number) => `${n}-day streak`,
    empty: "Nobody on the leaderboard yet: finish a practice set to be the first.",
    error: "The leaderboard could not be loaded.",
    hidden: "You are hidden from the leaderboard.",
    players: (n: number) => `${n} learner${n === 1 ? "" : "s"} ranked`,
    podium: "Podium",
    give: (name: string) => `Give coins to ${name}`,
    giveHow: "Pick a learner to send them a red envelope.",
    all: "See the whole leaderboard",
    more: (n: number) => `See ${n} more`,
    less: "Back to the top 10",
    moreFailed: "Could not load the rest. Please try again.",
    avatarOf: (name: string, rank: string) => `${name}, rank ${rank}`,
  },
  fr: {
    give: (name: string) => `Offrir des pièces à ${name}`,
    giveHow: "Choisis un joueur pour lui envoyer une enveloppe rouge.",
    all: "Voir tout le classement",
    more: (n: number) => `En voir ${n} de plus`,
    less: "Revenir au top 10",
    moreFailed: "Impossible de charger la suite. Réessaie.",
    title: "Classement",
    intro: "Tous les HSK Learners, rangés par XP gagnés depuis leur inscription.",
    settings: "Changer de pseudo ou quitter le classement",
    place: "Place",
    learner: "HSK Learner",
    streak: "Série",
    you: "Toi",
    streakDays: (n: number) => `série de ${n} jour${n > 1 ? "s" : ""}`,
    empty: "Personne au classement pour l'instant : termine une série pour être le premier.",
    error: "Le classement n'a pas pu être chargé.",
    hidden: "Tu n'apparais pas dans le classement.",
    players: (n: number) => `${n} learner${n > 1 ? "s" : ""} classé${n > 1 ? "s" : ""}`,
    podium: "Podium",
    avatarOf: (name: string, rank: string) => `${name}, rang ${rank}`,
  },
});

// Plinths: silver, gold, bronze; dark enough for white text (≥ 4.5:1).
const PLINTH: Record<number, { bg: string; height: string; badge: number }> = {
  1: { bg: "#8a6510", height: "h-36 sm:h-44", badge: 120 },
  2: { bg: "#5f6870", height: "h-24 sm:h-32", badge: 96 },
  3: { bg: "#93452a", height: "h-16 sm:h-24", badge: 88 },
};

export default function LeaderboardPage() {
  const t = useT(M);
  const { language } = useLanguage();
  const rankName = useRankName();
  const { data, isPending, isError } = useQuery({ queryKey: LEADERBOARD_KEY, queryFn: getLeaderboard, staleTime: 30_000 });
  const { data: progress } = useProgress();

  const [giftTo, setGiftTo] = useState<LeaderboardEntry | null>(null);

  // The rest, fifty at a time, once asked for.
  const [unfolded, setUnfolded] = useState(false);
  const shown = data?.top.length ?? 0;
  const more = useInfiniteQuery({
    queryKey: [...LEADERBOARD_KEY, "more", shown],
    queryFn: ({ pageParam }) => getMoreLeaderboard(pageParam),
    initialPageParam: shown,
    getNextPageParam: (last, pages) => {
      const next = shown + pages.reduce((n, p) => n + p.entries.length, 0);
      return last.entries.length > 0 && next < last.players ? next : undefined;
    },
    enabled: unfolded && shown > 0,
    staleTime: 30_000,
  });
  const others = unfolded ? (more.data?.pages.flatMap((p) => p.entries) ?? []) : [];
  const left = (data?.players ?? 0) - shown - others.length;

  const podium = (data?.top ?? []).slice(0, 3);
  const rest = (data?.top ?? []).slice(3);
  // Visual order 2 · 1 · 3; reading order stays 1, 2, 3 (order classes).
  const order: Record<number, string> = { 1: "order-2", 2: "order-1", 3: "order-3" };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t.title}</h1>
        <p className="max-w-xl text-muted-foreground">
          {t.intro}{" "}
          <Link href="/settings#profile" className="text-primary underline-offset-4 hover:underline">
            {t.settings}
          </Link>
        </p>
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Gift className="h-4 w-4 shrink-0 text-primary" aria-hidden />
          {t.giveHow}
        </p>
      </header>

      {isPending && <Skeleton className="h-80 w-full rounded-3xl" />}
      {isError && <p className="text-destructive">{t.error}</p>}
      {data && data.top.length === 0 && <p className="text-muted-foreground">{t.empty}</p>}

      {podium.length > 0 && (
        <section aria-label={t.podium}>
          <ol className="flex items-end gap-2 rounded-t-3xl border border-b-0 border-border bg-gradient-to-b from-muted to-background px-3 pt-6 sm:gap-4 sm:px-6 sm:pt-8">
            {podium.map((entry) => {
              const p = PLINTH[entry.position];
              return (
                <li key={entry.position} className={cn("group relative flex min-w-0 flex-1 flex-col items-center gap-2", order[entry.position])}>
                  <GiveButton entry={entry} onPick={setGiftTo} className="rounded-2xl" />
                  <ProfileAvatar
                    avatarUrl={entry.avatar_url}
                    rankIndex={entry.rank.index}
                    rankKey={entry.rank.key}
                    size={p.badge}
                    label={t.avatarOf(entry.nickname, rankName(entry.rank.key))}
                    className="max-w-[80%]"
                  />
                  <div className="flex w-full min-w-0 flex-col items-center text-center">
                    <span className="max-w-full truncate text-sm font-bold sm:text-base">
                      {entry.nickname}
                      {entry.is_me && <span className="text-primary"> · {t.you}</span>}
                    </span>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">
                      {rankName(entry.rank.key)}
                      <span className="hidden sm:inline">·</span>
                      <span className="hidden items-center gap-0.5 sm:inline-flex" aria-label={t.streakDays(entry.streak)}>
                        <Flame size={12} lit={entry.streak > 0} /> {entry.streak}
                      </span>
                    </span>
                    {entry.card && <CardChip card={entry.card} className="mt-1" />}
                  </div>
                  <div
                    className={cn("flex w-full flex-col items-center rounded-t-2xl pt-3 text-white", p.height)}
                    style={{ background: p.bg }}
                  >
                    <span className="text-3xl font-extrabold leading-none sm:text-5xl">{entry.position}</span>
                    <span className="mt-1 text-[11px] font-semibold tabular-nums sm:text-sm">
                      {formatXp(entry.xp, language)} XP
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {rest.length > 0 && (
        <div className="-mt-8 overflow-hidden rounded-2xl border border-border bg-card">
          <div className="hidden grid-cols-[2.5rem_3rem_minmax(0,1fr)_5rem_7rem] gap-3 px-4 py-2.5 text-xs font-semibold text-muted-foreground sm:grid">
            <span>{t.place}</span>
            <span />
            <span>{t.learner}</span>
            <span>{t.streak}</span>
            <span className="text-right">XP</span>
          </div>
          <ol>
            {[...rest, ...others].map((entry) => (
              <Row key={entry.position} entry={entry} onPick={setGiftTo} />
            ))}
          </ol>
          {more.isError && unfolded && <p role="alert" className="border-t border-border px-4 py-3 text-center text-sm text-destructive">{t.moreFailed}</p>}
          {(left > 0 || others.length > 0) && (
            <div className="flex flex-wrap justify-center gap-2 border-t border-border p-3">
              {left > 0 && (
                <Button variant="ghost" disabled={more.isFetching} onClick={() => (unfolded && !more.isError ? void more.fetchNextPage() : unfolded ? void more.refetch() : setUnfolded(true))}>
                  <ChevronDown className={cn("h-4 w-4", more.isFetching && "animate-bounce")} aria-hidden />
                  {unfolded ? t.more(Math.min(50, left)) : t.all}
                </Button>
              )}
              {others.length > 0 && (
                <Button variant="ghost" className="text-muted-foreground" onClick={() => setUnfolded(false)}>
                  <ChevronUp className="h-4 w-4" aria-hidden />
                  {t.less}
                </Button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Already in the list above once it is unfolded that far. */}
      {data?.me && !others.some((e) => e.is_me) && (
        <ol className="rounded-2xl bg-foreground text-background" aria-label={t.you}>
          <Row entry={data.me} highlight />
        </ol>
      )}
      {giftTo && <GiftDialog to={giftTo} onClose={() => setGiftTo(null)} />}
      {progress?.hidden && <p className="text-center text-sm text-muted-foreground">{t.hidden}</p>}
      {data && data.players > 0 && (
        <p className="text-center text-xs text-muted-foreground">{t.players(data.players)}</p>
      )}
    </div>
  );
}

/** The whole place of another learner is the button. */
function GiveButton({ entry, onPick, className }: { entry: LeaderboardEntry; onPick: (entry: LeaderboardEntry) => void; className?: string }) {
  const t = useT(M);
  if (entry.is_me) return null;
  return (
    <button
      type="button"
      aria-label={t.give(entry.nickname)}
      title={t.give(entry.nickname)}
      onClick={() => onPick(entry)}
      className={cn("absolute inset-0 z-[1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring", className)}
    />
  );
}

function Row({ entry, highlight = false, onPick }: { entry: LeaderboardEntry; highlight?: boolean; onPick?: (entry: LeaderboardEntry) => void }) {
  const t = useT(M);
  const { language } = useLanguage();
  const rankName = useRankName();
  return (
    <li
      className={cn(
        "relative grid list-none grid-cols-[2rem_2.5rem_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 sm:grid-cols-[2.5rem_3rem_minmax(0,1fr)_5rem_7rem]",
        onPick && !entry.is_me && "transition-colors hover:bg-accent/40",
        !highlight && "border-t border-border",
        entry.is_me && !highlight && "bg-accent/50"
      )}
    >
      <span className={cn("font-bold tabular-nums", highlight ? "" : "text-muted-foreground")}>{entry.position}</span>
      <ProfileAvatar avatarUrl={entry.avatar_url} rankIndex={entry.rank.index} rankKey={entry.rank.key} size={40} />
      <span className="flex min-w-0 flex-col">
        <span className="truncate font-semibold">
          {entry.is_me ? `${t.you} · ${entry.nickname}` : entry.nickname}
        </span>
        <span className={cn("text-xs", highlight ? "opacity-75" : "text-muted-foreground")}>
          {rankName(entry.rank.key)} <span className="hanzi">{entry.rank.hanzi}</span>
          {entry.card && <CardChip card={entry.card} className="ml-2" />}
          <span className="sm:hidden">
            {" · "}
            <span aria-label={t.streakDays(entry.streak)}>
              <Flame size={11} lit={entry.streak > 0} className="inline align-[-1px]" /> {entry.streak}
            </span>
          </span>
        </span>
      </span>
      <span
        className={cn(
          "hidden items-center gap-1 text-sm font-semibold sm:flex",
          highlight ? "text-orange-300" : "text-orange-700 dark:text-orange-400"
        )}
        aria-label={t.streakDays(entry.streak)}
      >
        <Flame size={15} lit={entry.streak > 0} />
        {entry.streak}
      </span>
      <span className="flex items-center justify-end gap-2 text-right text-sm font-bold tabular-nums">
        {formatXp(entry.xp, language)} XP
        {onPick && <Gift className={cn("h-4 w-4 shrink-0 text-muted-foreground", entry.is_me && "invisible")} aria-hidden />}
      </span>
      {onPick && <GiveButton entry={entry} onPick={onPick} />}
    </li>
  );
}

"use client";

import { useQuery } from "@tanstack/react-query";
import { Snowflake, Trophy } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

import { Coin } from "@/components/game/chest";
import { Flame, formatXp, ProfileAvatar, useRankName } from "@/components/progress/rank";
import { getProgress, onXp, PROGRESS_KEY, rankProgress, type ProgressSummary } from "@/lib/api/progress";
import { messages, useLanguage, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const M = messages({
  en: {
    streakLabel: (n: number) => `Streak: ${n} day${n === 1 ? "" : "s"}`,
    days: (n: number) => `${n} day${n === 1 ? "" : "s"}`,
    doneToday: (next: number) => `Streak kept for today. Come back tomorrow for day ${next}.`,
    notYet: (next: number) => `Practise today to reach day ${next}.`,
    start: "Finish any practice today to start a streak.",
    weekday: (i: number) => "MTWTFSS"[i] ?? "",
    weekdayName: (i: number) => ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"][i] ?? "",
    dayState: (day: string, active: boolean) => `${day}: ${active ? "practised" : "no practice"}`,
    nextMilestone: (n: number) => `Next milestone: ${n} days`,
    milestoneReward: (xp: number) => `+${xp} XP · +1 joker`,
    jokers: (n: number, max: number) => `Jokers: ${n} of ${max}`,
    jokersHow: "Used by themselves if you miss a day.",
    best: (n: number) => `Best streak: ${n} day${n === 1 ? "" : "s"}`,
    xpLabel: (xp: string, rank: string) => `${xp} XP, rank ${rank}: see your profile`,
    goal: "Daily goal",
    goalCount: (xp: string, goal: string) => `${xp} / ${goal} XP`,
    leaderboard: "Leaderboard",
    cards: (coins: string, chests: number) => `${coins} coins${chests > 0 ? `, ${chests} chest${chests === 1 ? "" : "s"} to open` : ""}: see your chests`,
  },
  fr: {
    streakLabel: (n: number) => `Série : ${n} jour${n > 1 ? "s" : ""}`,
    days: (n: number) => `${n} jour${n > 1 ? "s" : ""}`,
    doneToday: (next: number) => `Série gardée pour aujourd'hui. Reviens demain pour le jour ${next}.`,
    notYet: (next: number) => `Entraîne-toi aujourd'hui pour passer à ${next}.`,
    start: "Termine un entraînement aujourd'hui pour lancer ta série.",
    weekday: (i: number) => "LMMJVSD"[i] ?? "",
    weekdayName: (i: number) => ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"][i] ?? "",
    dayState: (day: string, active: boolean) => `${day} : ${active ? "entraîné" : "pas d'entraînement"}`,
    nextMilestone: (n: number) => `Prochain palier : ${n} jours`,
    milestoneReward: (xp: number) => `+${xp} XP · +1 joker`,
    jokers: (n: number, max: number) => `Jokers : ${n} sur ${max}`,
    jokersHow: "Utilisés tout seuls si tu manques un jour.",
    best: (n: number) => `Record : ${n} jour${n > 1 ? "s" : ""}`,
    xpLabel: (xp: string, rank: string) => `${xp} XP, rang ${rank} : voir ton profil`,
    goal: "Objectif du jour",
    goalCount: (xp: string, goal: string) => `${xp} / ${goal} XP`,
    leaderboard: "Classement",
    cards: (coins: string, chests: number) => `${coins} pièces${chests > 0 ? `, ${chests} coffre${chests > 1 ? "s" : ""} à ouvrir` : ""} : voir tes coffres`,
  },
});

export function useProgress(enabled = true) {
  return useQuery({ queryKey: PROGRESS_KEY, queryFn: getProgress, staleTime: 30_000, enabled });
}

/** 950, 4,2 k: short enough for a phone's top bar. */
function shortNumber(n: number, language: "en" | "fr") {
  return new Intl.NumberFormat(language === "fr" ? "fr-FR" : "en-US", { notation: n >= 10_000 ? "compact" : "standard", maximumFractionDigits: 1 }).format(n);
}

/** Streak, coins, XP and rank in the top bar. */
export function ProgressChips() {
  const t = useT(M);
  const { language } = useLanguage();
  const rankName = useRankName();
  const { data } = useProgress();
  if (!data) return null;
  const pct = Math.round(rankProgress(data.xp, data.rank) * 100);
  return (
    <div className="flex items-center gap-1.5">
      <StreakButton progress={data} />
      {data.game && (
        <Link
          href="/cards"
          aria-label={t.cards(formatXp(data.game.coins, language), data.game.chests)}
          className="relative flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-border bg-card pl-2 pr-3 text-sm font-bold tabular-nums transition-colors hover:border-foreground/20"
        >
          <Coin />
          {shortNumber(data.game.coins, language)}
          {data.game.chests > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] text-primary-foreground" aria-hidden>
              {data.game.chests}
            </span>
          )}
        </Link>
      )}
      <Link
        href="/leaderboard"
        aria-label={t.leaderboard}
        className="hidden h-10 w-10 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground sm:inline-flex"
      >
        <Trophy className="h-[18px] w-[18px]" aria-hidden />
      </Link>
      <Link
        href="/account#progress"
        aria-label={t.xpLabel(formatXp(data.xp, language), rankName(data.rank.key))}
        className="relative flex h-10 shrink-0 items-center gap-2.5 rounded-full border border-border bg-card pl-3 pr-1 text-xs font-semibold transition-colors hover:border-foreground/20"
      >
        {/* With the full menu shown (xl) the links need the room: the badge alone stays. */}
        <span className="hidden flex-col items-end gap-1 md:flex xl:hidden" aria-hidden>
          <span className="tabular-nums">{formatXp(data.xp, language)} XP</span>
          <span className="block h-1 w-20 overflow-hidden rounded-full bg-muted">
            <span className="block h-1 rounded-full bg-[#2f8a6c]" style={{ width: `${pct}%` }} />
          </span>
        </span>
        <ProfileAvatar
          avatarUrl={data.avatar_url}
          rankIndex={data.rank.index}
          rankKey={data.rank.key}
          size={32}
          className="-ml-1 md:ml-0 xl:-ml-1"
        />
        <XpGained />
      </Link>
    </div>
  );
}

/** "+15 XP" under the picture for a moment; gains close together add up. */
function XpGained() {
  const [gain, setGain] = useState({ xp: 0, shown: 0 });
  useEffect(() => {
    let hide: ReturnType<typeof setTimeout> | undefined;
    const off = onXp(({ gained }) => {
      if (gained <= 0) return;
      clearTimeout(hide);
      setGain((g) => ({ xp: g.xp + gained, shown: g.shown + 1 }));
      hide = setTimeout(() => setGain((g) => ({ ...g, xp: 0 })), 2400);
    });
    return () => {
      off();
      clearTimeout(hide);
    };
  }, []);
  return (
    <span role="status" className="pointer-events-none absolute -bottom-2.5 right-0">
      {gain.xp > 0 && (
        <span key={gain.shown} className="xp-gained block whitespace-nowrap rounded-full bg-[#1f7a5c] px-2 py-0.5 text-xs font-bold leading-4 text-white">
          +{gain.xp} XP
        </span>
      )}
    </span>
  );
}

function StreakButton({ progress }: { progress: ProgressSummary }) {
  const t = useT(M);
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const wrapper = useRef<HTMLDivElement>(null);
  const { language } = useLanguage();
  const { streak } = progress;
  const goalPct = Math.min(100, Math.round((progress.today_xp / progress.daily_goal) * 100));
  const lit = streak.today_done;

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const sinceLast = streak.current % 10;
  const milestonePct = streak.current === 0 ? 0 : ((sinceLast === 0 ? 10 : sinceLast) / 10) * 100;

  return (
    <div ref={wrapper} className="relative">
      <button
        type="button"
        aria-label={t.streakLabel(streak.current)}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex h-10 items-center gap-1 rounded-full border pl-2 pr-3 text-sm font-bold tabular-nums transition-colors",
          lit
            ? "border-orange-300/70 bg-orange-50 text-orange-700 hover:bg-orange-100 dark:border-orange-400/30 dark:bg-orange-950/40 dark:text-orange-300"
            : "border-border bg-card text-muted-foreground hover:text-foreground"
        )}
      >
        <Flame size={20} lit={lit} />
        {streak.current}
      </button>
      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label={t.streakLabel(streak.current)}
          // Phones: pinned under the header across the screen (the flame sits near the left edge,
          // so a panel anchored to it would run off-screen). From sm: anchored under the flame.
          className="fixed inset-x-4 top-[4.5rem] z-50 space-y-4 sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-[22rem] rounded-2xl border border-border bg-popover p-5 text-popover-foreground shadow-xl shadow-black/10"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-b from-orange-50 to-orange-100 dark:from-orange-950/60 dark:to-orange-900/40">
              <Flame size={34} lit={lit || streak.current > 0} />
            </div>
            <div className="min-w-0">
              <p className="text-2xl font-bold tracking-tight tabular-nums">{t.days(streak.current)}</p>
              <p className="text-sm text-muted-foreground">
                {streak.current === 0
                  ? t.start
                  : lit
                    ? t.doneToday(streak.current + 1)
                    : t.notYet(streak.current + 1)}
              </p>
            </div>
          </div>

          <ol className="flex justify-between" aria-label={t.streakLabel(streak.current)}>
            {streak.week.map((day, i) => (
              <li key={day.date} className="flex flex-col items-center gap-1.5">
                <span className="text-xs font-semibold text-muted-foreground" aria-hidden>
                  {t.weekday(i)}
                </span>
                <span
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-full",
                    day.active
                      ? "border-[1.5px] border-orange-300 bg-orange-50 dark:border-orange-400/50 dark:bg-orange-950/50"
                      : "border-[1.5px] border-dashed border-border bg-muted/50"
                  )}
                >
                  {day.active && <Flame size={16} />}
                  <span className="sr-only">{t.dayState(t.weekdayName(i), day.active)}</span>
                </span>
              </li>
            ))}
          </ol>

          <div className="space-y-2">
            <div className="flex justify-between gap-2 text-xs">
              <span className="font-semibold">{t.goal}</span>
              <span className="tabular-nums text-muted-foreground">
                {t.goalCount(formatXp(progress.today_xp, language), formatXp(progress.daily_goal, language))}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-2 rounded-full bg-emerald-600" style={{ width: `${goalPct}%` }} />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between gap-2 text-xs">
              <span className="font-semibold">{t.nextMilestone(streak.next_milestone)}</span>
              <span className="text-muted-foreground">{t.milestoneReward(streak.next_milestone_xp)}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div
                className="h-2 rounded-full bg-gradient-to-r from-orange-300 to-orange-600"
                style={{ width: `${milestonePct}%` }}
              />
            </div>
          </div>

          <div className="space-y-0.5 rounded-xl bg-sky-50 px-3.5 py-3 text-sky-900 dark:bg-sky-950/40 dark:text-sky-100">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <Snowflake className="h-4 w-4" aria-hidden />
              {t.jokers(streak.freezes, streak.max_freezes)}
            </p>
            <p className="text-xs opacity-80">{t.jokersHow}</p>
          </div>
          <p className="text-xs text-muted-foreground">{t.best(streak.best)}</p>
        </div>
      )}
    </div>
  );
}

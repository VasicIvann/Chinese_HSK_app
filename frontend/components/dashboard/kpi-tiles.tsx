"use client";

import { CalendarClock, Flame, Target, Trophy } from "lucide-react";

import type { StreakSummary, SuccessRate, UpcomingReviews } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { useTr } from "@/lib/i18n";
import { currentLocale } from "@/lib/i18n/language";

const NBSP = "\u00a0"; // keeps "62 %" or "7 jours : 66" from wrapping mid-value
// French counts 0 and 1 as singular, English only 1.
const plural = (n: number, one: string, many: string) => `${n}${NBSP}${(currentLocale() === "fr-FR" ? n > 1 : n !== 1) ? many : one}`;
const pct = (rate: number | null) => (rate === null ? "—" : `${Math.round(rate * 100)}${NBSP}%`);

type Props = {
  streak: StreakSummary;
  successRate: SuccessRate;
  upcoming: UpcomingReviews;
};

/** The four headline numbers of the vocabulary dashboard (the streak here counts vocabulary
 * reviews only; the HSK Learner streak above counts every kind of practice). */
export function KpiTiles({ streak, successRate, upcoming }: Props) {
  const t = useTr();
  const streakHint =
    streak.current === 0
      ? t("Take a quiz today to start one.", "Fais un quiz aujourd'hui pour la lancer.")
      : streak.studied_today
        ? t("Today's goal reached.", "Objectif du jour atteint.")
        : t("Review today to keep it.", "Révise aujourd'hui pour la garder.");

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Tile
        icon={<Flame className="h-4 w-4" />}
        label={t("Vocabulary streak", "Série en vocabulaire")}
        value={plural(streak.current, t("day", "jour"), t("days", "jours"))}
        hint={streakHint}
        highlight={streak.current > 0 && !streak.studied_today}
      />
      <Tile
        icon={<Trophy className="h-4 w-4" />}
        label={t("Best vocabulary streak", "Record en vocabulaire")}
        value={plural(streak.best, t("day", "jour"), t("days", "jours"))}
        hint={
          successRate.tracking_since
            ? t(`Since ${shortDate(successRate.tracking_since)}`, `Depuis le ${shortDate(successRate.tracking_since)}`)
            : t("No review recorded yet.", "Pas encore de révision enregistrée.")
        }
      />
      <Tile
        icon={<Target className="h-4 w-4" />}
        label={t("Success (7 days)", "Réussite (7 jours)")}
        value={pct(successRate.last_7_days)}
        hint={
          successRate.reviews_7_days
            ? t(
                `${plural(successRate.reviews_7_days, "answer", "answers")} · 30${NBSP}d: ${pct(successRate.last_30_days)}`,
                `${plural(successRate.reviews_7_days, "réponse", "réponses")} · 30${NBSP}j${NBSP}: ${pct(successRate.last_30_days)}`
              )
            : t("No answers this week.", "Aucune réponse cette semaine.")
        }
      />
      <Tile
        icon={<CalendarClock className="h-4 w-4" />}
        label={t("Due now", "À réviser maintenant")}
        value={plural(upcoming.due_now, t("word", "mot"), t("words", "mots"))}
        hint={t(
          `Tomorrow: ${upcoming.due_tomorrow} · 7${NBSP}days: ${upcoming.due_next_7_days}`,
          `Demain${NBSP}: ${upcoming.due_tomorrow} · 7${NBSP}jours${NBSP}: ${upcoming.due_next_7_days}`
        )}
      />
    </div>
  );
}

function shortDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString(currentLocale(), { day: "numeric", month: "long" });
}

function Tile({
  icon,
  label,
  value,
  hint,
  highlight = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-lg border bg-card p-4",
        highlight ? "border-primary/60" : "border-border"
      )}
    >
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        {icon}
        <span>{label}</span>
      </div>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

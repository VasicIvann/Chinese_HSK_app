"use client";

import { motion } from "framer-motion";
import { ArrowLeft, RotateCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SessionStamp, ShareSession } from "@/components/progress/session-end";
import { SessionXp } from "@/components/progress/session-xp";
import type { RatingEnum } from "@/lib/api/types";
import type { HistoryItem } from "@/lib/hooks/use-quiz-session";
import { messages, useT } from "@/lib/i18n";
import { COMMON } from "@/lib/i18n/common";
import { serverDate } from "@/lib/utils";

const RATING_TONE: Record<RatingEnum, string> = {
  again: "text-destructive",
  hard: "text-amber-600 dark:text-amber-400",
  good: "text-emerald-600 dark:text-emerald-400",
  easy: "text-sky-600 dark:text-sky-400",
};

const M = messages({
  en: {
    now: "right away",
    inMin: (n: number) => `in ${n} min`,
    inHours: (n: number) => `in ${n} h`,
    inDays: (n: number) => `in ${n} d`,
    inMonths: (n: number) => `in ${n} mo`,
    inYears: (n: number) => `in ${n} yr`,
    stopped: "Session stopped",
    done: "Session complete",
    reviewedOf: (n: number, of: number) => `${n} word${n === 1 ? "" : "s"} reviewed out of ${of}. `,
    mastered: (c: number, n: number, pct: number) => `${c} / ${n} mastered (${pct}%). `,
    saving: "Saving your answers…",
    savedEarly: "Your answers are saved, the next reviews are already scheduled.",
    saved: "The next reviews are already scheduled.",
    fixLast: "Fix the last word",
    newSession: "New session",
    details: "Words in this session",
    word: "Word",
    meaning: "Meaning",
    rating: "Answer",
    next: "Next review",
  },
  fr: {
    now: "tout de suite",
    inMin: (n: number) => `dans ${n} min`,
    inHours: (n: number) => `dans ${n} h`,
    inDays: (n: number) => `dans ${n} j`,
    inMonths: (n: number) => `dans ${n} mois`,
    inYears: (n: number) => `dans ${n} an(s)`,
    stopped: "Session arrêtée",
    done: "Session terminée",
    reviewedOf: (n: number, of: number) => `${n} mot${n > 1 ? "s" : ""} révisé${n > 1 ? "s" : ""} sur ${of}. `,
    mastered: (c: number, n: number, pct: number) => `${c} / ${n} maîtrisés (${pct}%). `,
    saving: "Enregistrement de tes réponses…",
    savedEarly: "Tes réponses sont enregistrées, les prochaines révisions sont déjà planifiées.",
    saved: "Les prochaines révisions sont déjà planifiées.",
    fixLast: "Corriger le dernier mot",
    newSession: "Nouvelle session",
    details: "Détail des mots vus",
    word: "Mot",
    meaning: "Traduction",
    rating: "Réponse",
    next: "À revoir",
  },
});

function formatNextReview(iso: string | null | undefined, t: typeof M.en): string {
  if (!iso) return "—";
  const ms = serverDate(iso).getTime() - Date.now();
  if (ms <= 0) return t.now;
  const minutes = Math.round(ms / 60_000);
  if (minutes < 60) return t.inMin(minutes);
  const hours = Math.round(minutes / 60);
  if (hours < 24) return t.inHours(hours);
  const days = Math.round(hours / 24);
  if (days < 30) return t.inDays(days);
  const months = Math.round(days / 30);
  if (months < 12) return t.inMonths(months);
  return t.inYears(Math.round(days / 365));
}

export function QuizSummary({
  history,
  onRestart,
  onBack,
  plannedCount,
  saving = false,
  xpBaseline,
  reward,
}: {
  history: HistoryItem[];
  onRestart: () => void;
  /** Back to the last card to change its rating. */
  onBack?: () => void;
  /** Number of cards the session had: shown when it was ended before the last one. */
  plannedCount?: number;
  /** Ratings still being sent to the server. */
  saving?: boolean;
  /** XP total when the session started (see useXpBaseline). */
  xpBaseline?: number | null;
  /** What the session has opened (the wheel), above its words. */
  reward?: React.ReactNode;
}) {
  const t = useT(M);
  const c = useT(COMMON);
  const total = history.length;
  const correct = history.filter((h) => h.rating === "good" || h.rating === "easy").length;
  const pct = total ? Math.round((correct / total) * 100) : 0;
  const endedEarly = plannedCount !== undefined && plannedCount > total;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="flex flex-col gap-6"
    >
      <Card>
        <CardHeader className="items-center text-center">
          <SessionStamp
            right={correct}
            total={total}
            words={history.filter((h) => h.rating === "good" || h.rating === "easy").map((h) => h.entry.hanzi)}
          />
          <CardTitle>{endedEarly ? t.stopped : t.done}</CardTitle>
          <CardDescription>
            {endedEarly && t.reviewedOf(total, plannedCount)}
            {t.mastered(correct, total, pct)}
            {saving ? (
              <span data-testid="saving">{t.saving}</span>
            ) : (
              <span data-testid="saved">{endedEarly ? t.savedEarly : t.saved}</span>
            )}
          </CardDescription>
        </CardHeader>
        {xpBaseline != null && (
          <CardContent className="pb-4">
            <SessionXp baseline={xpBaseline} pending={saving} className="mx-auto max-w-md" />
          </CardContent>
        )}
        <CardContent className="flex flex-col flex-wrap justify-center gap-2 sm:flex-row">
          {onBack && (
            <Button onClick={onBack} size="lg" variant="outline" className="w-full sm:w-auto">
              <ArrowLeft className="mr-1 h-4 w-4" />
              {t.fixLast}
            </Button>
          )}
          <Button onClick={onRestart} size="lg" className="w-full sm:w-auto">
            <RotateCw className="mr-1 h-4 w-4" />
            {t.newSession}
          </Button>
          <ShareSession kind="vocab" right={correct} total={total} className="w-full sm:w-auto" />
        </CardContent>
      </Card>

      {reward}

      <Card>
        <CardHeader>
          <CardTitle>{t.details}</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-muted/50 text-muted-foreground">
              <tr>
                <th className="px-2 first:pl-4 last:pr-4 sm:px-4 py-2 text-left">{t.word}</th>
                <th className="hidden px-2 first:pl-4 last:pr-4 sm:px-4 py-2 text-left sm:table-cell">Pinyin</th>
                <th className="px-2 first:pl-4 last:pr-4 sm:px-4 py-2 text-left">{t.meaning}</th>
                <th className="px-2 first:pl-4 last:pr-4 sm:px-4 py-2 text-left">{t.rating}</th>
                <th className="px-2 first:pl-4 last:pr-4 sm:px-4 py-2 text-left">{t.next}</th>
              </tr>
            </thead>
            <tbody>
              {history.map((item) => (
                <tr key={item.entry.id} className="border-b border-border last:border-0">
                  <td className="px-2 first:pl-4 last:pr-4 sm:px-4 py-3">
                    <span className="hanzi whitespace-nowrap text-lg">{item.entry.hanzi}</span>
                    {/* On phones the pinyin goes under the word: the table fits the screen. */}
                    <span className="block text-xs text-muted-foreground sm:hidden">{item.entry.pinyin}</span>
                  </td>
                  <td className="hidden px-2 first:pl-4 last:pr-4 sm:px-4 py-3 text-muted-foreground sm:table-cell">{item.entry.pinyin}</td>
                  <td className="px-2 first:pl-4 last:pr-4 sm:px-4 py-3">{item.entry.translation}</td>
                  <td className={`px-2 first:pl-4 last:pr-4 sm:px-4 py-3 font-medium ${RATING_TONE[item.rating]}`}>
                    {c.ratings[item.rating]}
                  </td>
                  <td className="px-2 first:pl-4 last:pr-4 sm:px-4 py-3 text-muted-foreground">
                    {formatNextReview(item.nextReviewAt, t)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </motion.div>
  );
}

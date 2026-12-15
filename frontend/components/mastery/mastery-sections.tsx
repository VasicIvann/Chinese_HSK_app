"use client";

import { useQuery } from "@tanstack/react-query";
import { BookOpenCheck, GraduationCap, RotateCw } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getMastery, getQuizzes } from "@/lib/api/endpoints";
import type { MasteryItem } from "@/lib/api/types";
import { messages, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type Bucket = "mastered" | "known" | "review";

const MASTERED_THRESHOLD = 0.9;
const KNOWN_THRESHOLD = 0.5;

const BUCKETS: { id: Bucket; icon: typeof BookOpenCheck; tone: string }[] = [
  { id: "mastered", icon: BookOpenCheck, tone: "text-emerald-600 dark:text-emerald-400" },
  { id: "known", icon: GraduationCap, tone: "text-sky-600 dark:text-sky-400" },
  { id: "review", icon: RotateCw, tone: "text-destructive" },
];

const M = messages({
  en: {
    buckets: { mastered: "Mastered", known: "Known", review: "To review" },
    now: "Now",
    days: (n: number) => `${n} d`,
    months: (n: number) => `${n} mo`,
    years: (n: number) => `${n} yr`,
    title: "My words by mastery",
    how: "Mastered: score > 0.9 · Known: between 0.5 and 0.9 · To review: under 0.5.",
    filter: "Filter:",
    all: "All",
    empty: { mastered: "No word mastered yet. Keep reviewing.", known: "No word in the middle zone.", review: "No word in trouble. 🎉" },
    quiz: "Quiz",
    meaning: "Meaning",
    score: "Score",
    reviews: "Reviews",
    next: "Next",
  },
  fr: {
    buckets: { mastered: "Maîtrisés", known: "Connus", review: "À revoir" },
    now: "Maintenant",
    days: (n: number) => `${n} j`,
    months: (n: number) => `${n} mois`,
    years: (n: number) => `${n} an(s)`,
    title: "Mes mots par niveau de maîtrise",
    how: "Maîtrisés : score > 0,9 · Connus : entre 0,5 et 0,9 · À revoir : sous 0,5.",
    filter: "Filtrer :",
    all: "Tous",
    empty: { mastered: "Aucun mot encore maîtrisé. Continue tes révisions.", known: "Aucun mot dans la zone intermédiaire.", review: "Aucun mot en difficulté. 🎉" },
    quiz: "Quiz",
    meaning: "Traduction",
    score: "Score",
    reviews: "Reviews",
    next: "Prochaine",
  },
});

function bucketOf(score: number): Bucket {
  if (score > MASTERED_THRESHOLD) return "mastered";
  if (score >= KNOWN_THRESHOLD) return "known";
  return "review";
}

function formatNextReview(iso: string | null, t: typeof M.en): string {
  if (!iso) return "—";
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return t.now;
  const minutes = Math.round(ms / 60_000);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h`;
  const days = Math.round(hours / 24);
  if (days < 30) return t.days(days);
  const months = Math.round(days / 30);
  if (months < 12) return t.months(months);
  return t.years(Math.round(days / 365));
}

export function MasterySections() {
  const [activeBucket, setActiveBucket] = useState<Bucket>("mastered");
  const t = useT(M);
  const [quizFilter, setQuizFilter] = useState<string>("ALL");

  const quizzesQuery = useQuery({ queryKey: ["quizzes"], queryFn: () => getQuizzes() });
  const masteryQuery = useQuery({
    queryKey: ["mastery", quizFilter],
    queryFn: () => getMastery(quizFilter === "ALL" ? undefined : quizFilter),
  });

  const buckets = useMemo(() => {
    const result: Record<Bucket, MasteryItem[]> = { mastered: [], known: [], review: [] };
    if (!masteryQuery.data) return result;
    for (const item of masteryQuery.data) {
      result[bucketOf(item.confidence_score)].push(item);
    }
    // Sort by hanzi within each bucket for stable display.
    for (const key of Object.keys(result) as Bucket[]) {
      result[key].sort((a, b) => a.hanzi.localeCompare(b.hanzi));
    }
    return result;
  }, [masteryQuery.data]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t.title}</CardTitle>
        <CardDescription>
          {t.how}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">{t.filter}</span>
          <Button
            type="button"
            size="sm"
            variant={quizFilter === "ALL" ? "default" : "outline"}
            onClick={() => setQuizFilter("ALL")}
          >
            {t.all}
          </Button>
          {quizzesQuery.data?.map((quiz) => (
            <Button
              key={quiz.key}
              type="button"
              size="sm"
              variant={quizFilter === quiz.key ? "default" : "outline"}
              onClick={() => setQuizFilter(quiz.key)}
            >
              {quiz.title}
            </Button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2 border-b border-border pb-3">
          {BUCKETS.map((bucket) => {
            const Icon = bucket.icon;
            const count = buckets[bucket.id].length;
            const isActive = activeBucket === bucket.id;
            return (
              <button
                key={bucket.id}
                type="button"
                onClick={() => setActiveBucket(bucket.id)}
                className={cn(
                  "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-accent/60 hover:text-foreground"
                )}
              >
                <Icon className={cn("h-4 w-4", isActive ? bucket.tone : "")} />
                <span>{t.buckets[bucket.id]}</span>
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs">
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {masteryQuery.isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : buckets[activeBucket].length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            {t.empty[activeBucket]}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-muted/40 text-left text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">{t.quiz}</th>
                  <th className="px-3 py-2 font-medium">Hanzi</th>
                  <th className="px-3 py-2 font-medium">Pinyin</th>
                  <th className="px-3 py-2 font-medium">{t.meaning}</th>
                  <th className="px-3 py-2 text-right font-medium">{t.score}</th>
                  <th className="px-3 py-2 text-right font-medium">{t.reviews}</th>
                  <th className="px-3 py-2 font-medium">{t.next}</th>
                </tr>
              </thead>
              <tbody>
                {buckets[activeBucket].map((item) => (
                  <tr
                    key={item.entry_id}
                    className="border-b border-border last:border-0 hover:bg-accent/30"
                  >
                    <td className="px-3 py-2 text-muted-foreground">{item.quiz_title}</td>
                    <td className="hanzi px-3 py-2 text-lg">{item.hanzi}</td>
                    <td className="px-3 py-2 text-muted-foreground">{item.pinyin}</td>
                    <td className="px-3 py-2">{item.translation}</td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {item.confidence_score.toFixed(2)}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums text-muted-foreground">
                      {item.review_count}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {formatNextReview(item.next_review_at, t)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

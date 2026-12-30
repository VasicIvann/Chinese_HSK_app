"use client";

import { Check } from "lucide-react";
import Link from "next/link";

import type { QuizStartParams } from "@/components/quiz/quiz-setup";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { dayOf, useExam, useSaveExam, type ExamPlan } from "@/lib/api/exam";
import { messages, useLanguage, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export const EXAM_M = messages({
  en: {
    daysLeft: (n: number) => (n === 1 ? "day left" : "days left"),
    today: "today",
    passed: "done",
    learn: (n: number) => `${n} new word${n === 1 ? "" : "s"} to go today`,
    learnt: "Today's new words are done",
    review: "Now, only reviews",
    allSeen: "You have seen every word",
    day: "It is today. Good luck!",
    over: (level: number) => `Your HSK ${level} is behind you`,
    overHow: "Take a rest, then choose the next one.",
    seen: (seen: string, total: string) => `${seen} words seen out of ${total}`,
    on: (date: string) => `on ${date}`,
    ahead: (n: number) => `${n} day${n === 1 ? "" : "s"} ahead`,
    behind: (n: number) => `${n} day${n === 1 ? "" : "s"} behind`,
    onTime: "on schedule",
    start: (n: number) => `Learn ${n} word${n === 1 ? "" : "s"}`,
    revise: (n: number) => `Review ${n} word${n === 1 ? "" : "s"}`,
    change: "Change",
    choose: "Choose the next one",
    remove: "Remove",
    label: "Your exam",
  },
  fr: {
    daysLeft: (n: number) => (n === 1 ? "jour restant" : "jours restants"),
    today: "aujourd'hui",
    passed: "passé",
    learn: (n: number) => `Encore ${n} ${n > 1 ? "nouveaux mots" : "nouveau mot"} aujourd'hui`,
    learnt: "Les nouveaux mots du jour sont faits",
    review: "Place aux révisions",
    allSeen: "Tu as vu tous les mots",
    day: "C'est aujourd'hui. Bonne chance !",
    over: (level: number) => `Ton HSK ${level} est passé`,
    overHow: "Repose-toi, puis choisis le prochain.",
    seen: (seen: string, total: string) => `${seen} mots vus sur ${total}`,
    on: (date: string) => `le ${date}`,
    ahead: (n: number) => `${n} jour${n > 1 ? "s" : ""} d'avance`,
    behind: (n: number) => `${n} jour${n > 1 ? "s" : ""} de retard`,
    onTime: "dans les temps",
    start: (n: number) => `Apprendre ${n} mot${n > 1 ? "s" : ""}`,
    revise: (n: number) => `Réviser ${n} mot${n > 1 ? "s" : ""}`,
    change: "Modifier",
    choose: "Choisir le prochain",
    remove: "Retirer",
    label: "Ton examen",
  },
});

/** A session stays short, even when many words are left. */
const SESSION = 20;

/** 日历: the page of a wall calendar, with the days left. */
export function CalendarPage({ plan }: { plan: ExamPlan }) {
  const t = useT(EXAM_M);
  return (
    <div className="flex w-[5.5rem] shrink-0 flex-col overflow-hidden rounded-xl border border-border bg-background text-center">
      <p className="bg-primary py-1 text-sm font-bold text-primary-foreground">HSK {plan.level}</p>
      {plan.phase === "passed" || plan.phase === "day" ? (
        <p className="flex h-[4.25rem] flex-col items-center justify-center gap-0.5 text-xs font-medium">
          <Check className="h-6 w-6 text-primary" aria-hidden />
          {plan.phase === "day" ? t.today : t.passed}
        </p>
      ) : (
        <p className="px-1 pb-2 pt-1">
          <span className="block text-4xl font-bold leading-10 tabular-nums">{plan.days_left}</span>
          <span className="block text-xs leading-tight text-muted-foreground">{t.daysLeft(plan.days_left)}</span>
        </p>
      )}
    </div>
  );
}

export function ExamPace({ plan }: { plan: ExamPlan }) {
  const t = useT(EXAM_M);
  if (plan.phase !== "learn") return null;
  const late = plan.ahead_days < 0;
  return (
    <span
      className={cn(
        "rounded-full px-2.5 py-0.5 text-xs font-semibold",
        late ? "bg-amber-500/15 text-amber-800 dark:text-amber-300" : "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300"
      )}
    >
      {late ? t.behind(-plan.ahead_days) : plan.ahead_days > 0 ? t.ahead(plan.ahead_days) : t.onTime}
    </span>
  );
}

/** What there is to do today for the exam. Nothing at all without an exam chosen. */
export function ExamSummary({ plan, action }: { plan: ExamPlan; action?: React.ReactNode }) {
  const t = useT(EXAM_M);
  const { language } = useLanguage();
  const locale = language === "fr" ? "fr-FR" : "en-GB";
  const fmt = (n: number) => n.toLocaleString(locale);
  const title =
    plan.phase === "passed" ? t.over(plan.level)
    : plan.phase === "day" ? t.day
    : plan.phase === "review" ? (plan.seen >= plan.total ? t.allSeen : t.review)
    : plan.left_today > 0 ? t.learn(plan.left_today)
    : t.learnt;
  return (
    <div className="flex items-start gap-4">
      <CalendarPage plan={plan} />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h2 className="text-lg font-semibold leading-tight">{title}</h2>
          <ExamPace plan={plan} />
        </div>
        {plan.phase === "passed" ? (
          <p className="text-sm text-muted-foreground">{t.overHow}</p>
        ) : (
          <>
            <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
              <div className="h-full rounded-full bg-primary" style={{ width: `${Math.round((plan.seen / Math.max(1, plan.total)) * 100)}%` }} />
            </div>
            <p className="text-sm text-muted-foreground">
              {t.seen(fmt(plan.seen), fmt(plan.total))}, HSK {plan.level}{" "}
              {t.on(dayOf(plan.date).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" }))}
            </p>
          </>
        )}
        {action}
      </div>
    </div>
  );
}

export function ExamPassedActions() {
  const t = useT(EXAM_M);
  const save = useSaveExam();
  return (
    <div className="flex flex-wrap gap-2 pt-1">
      <Button asChild size="sm">
        <Link href="/settings#study">{t.choose}</Link>
      </Button>
      <Button size="sm" variant="outline" disabled={save.isPending} onClick={() => save.mutate(null)}>
        {t.remove}
      </Button>
    </div>
  );
}

/** Above the choice of a session. */
export function ExamCard({ onStart, disabled }: { onStart: (params: QuizStartParams) => void; disabled?: boolean }) {
  const t = useT(EXAM_M);
  const { data: plan } = useExam();
  if (!plan) return null;
  const learn = Math.min(SESSION, plan.left_today);
  const due = Math.min(SESSION, plan.due);
  const go = (words: "new" | "seen", count: number) => onStart({ quizzes: plan.quizzes, count, mode: "auto-assess", words });
  return (
    <Card>
      <CardContent className="p-5 sm:p-6">
        <section aria-label={t.label}>
          <ExamSummary
            plan={plan}
            action={
              plan.phase === "passed" ? (
                <ExamPassedActions />
              ) : (
                <div className="flex flex-wrap gap-2 pt-1">
                  {learn > 0 && (
                    <Button disabled={disabled} onClick={() => go("new", learn)}>
                      {t.start(learn)}
                    </Button>
                  )}
                  {due > 0 && (
                    <Button variant={learn > 0 ? "outline" : "default"} disabled={disabled} onClick={() => go("seen", due)}>
                      {t.revise(due)}
                    </Button>
                  )}
                </div>
              )
            }
          />
        </section>
      </CardContent>
    </Card>
  );
}

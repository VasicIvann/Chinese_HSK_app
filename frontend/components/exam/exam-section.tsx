"use client";

import Link from "next/link";
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { EXAM_M, ExamPassedActions, ExamSummary } from "@/components/exam/exam-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { dayOf, useExam, type ExamPlan } from "@/lib/api/exam";
import { messages, useLanguage, useT } from "@/lib/i18n";

const M = messages({
  en: {
    you: "Words seen",
    ideal: "The plan",
    chart: "Words seen, day by day, against the plan",
    today: "Today",
    figures: { perDay: "New words a day", due: "To review now", left: "Left to see", target: "Last new words" },
  },
  fr: {
    you: "Mots vus",
    ideal: "Le plan",
    chart: "Mots vus jour après jour, comparés au plan",
    today: "Aujourd'hui",
    figures: { perDay: "Nouveaux mots par jour", due: "À réviser", left: "Encore à voir", target: "Derniers nouveaux mots" },
  },
});

const DAY = 86_400_000;

/** One point a day until the exam: what the plan asks, and what was done until today. */
export function planPoints(plan: ExamPlan) {
  const start = dayOf(plan.start).getTime();
  const span = Math.round((dayOf(plan.target).getTime() - start) / DAY) + 1;
  const days = Math.max(1, Math.round((dayOf(plan.date).getTime() - start) / DAY));
  return Array.from({ length: days + 1 }, (_, i) => ({
    day: i,
    time: start + i * DAY,
    ideal: Math.round(plan.seen_at_start + (plan.total - plan.seen_at_start) * Math.min(1, (i + 1) / span)),
    seen: plan.series[i]?.seen,
  }));
}

/** Account page: the exam with the curve. Nothing without an exam chosen. */
export function ExamSection() {
  const t = useT(M);
  const c = useT(EXAM_M);
  const { language } = useLanguage();
  const { data: plan } = useExam();
  if (!plan) return null;
  const locale = language === "fr" ? "fr-FR" : "en-GB";
  const short = (time: number) => new Date(time).toLocaleDateString(locale, { day: "numeric", month: "short" });
  const points = planPoints(plan);
  const figures: [string, string][] = [
    [t.figures.perDay, plan.per_day.toLocaleString(locale)],
    [t.figures.due, plan.due.toLocaleString(locale)],
    [t.figures.left, (plan.total - plan.seen).toLocaleString(locale)],
    [t.figures.target, short(dayOf(plan.target).getTime())],
  ];
  return (
    <Card>
      <CardContent className="flex flex-col gap-5 p-5 sm:p-6">
        <section aria-label={c.label} className="flex flex-col gap-5">
          <ExamSummary
            plan={plan}
            action={
              plan.phase === "passed" ? (
                <ExamPassedActions />
              ) : (
                <div>
                  <Button asChild variant="outline" size="sm">
                    <Link href="/settings#study">{c.change}</Link>
                  </Button>
                </div>
              )
            }
          />
          {plan.phase !== "passed" && (
            <>
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {figures.map(([label, value]) => (
                  <div key={label} className="flex flex-col-reverse justify-end">
                    <dt className="text-xs text-muted-foreground">{label}</dt>
                    <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
              <figure className="flex flex-col gap-2" aria-label={t.chart}>
                <figcaption className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
                  <span className="flex items-center gap-2">
                    <span className="h-[3px] w-5 rounded bg-primary" aria-hidden />
                    {t.you}
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="w-5 border-t-2 border-dashed border-muted-foreground" aria-hidden />
                    {t.ideal}
                  </span>
                </figcaption>
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={points} margin={{ top: 16, right: 12, left: -12, bottom: 0 }}>
                      <CartesianGrid vertical={false} stroke="var(--color-border)" strokeDasharray="3 3" />
                      <XAxis dataKey="time" type="number" domain={["dataMin", "dataMax"]} tickFormatter={short} tickCount={5} stroke="var(--color-muted-foreground)" fontSize={11} minTickGap={24} />
                      <YAxis domain={[0, plan.total]} stroke="var(--color-muted-foreground)" fontSize={11} width={52} allowDecimals={false} />
                      <Tooltip
                        contentStyle={{ background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: "8px", fontSize: 13 }}
                        labelStyle={{ color: "var(--color-popover-foreground)" }}
                        itemStyle={{ color: "var(--color-popover-foreground)" }}
                        labelFormatter={(time) => short(Number(time))}
                      />
                      <ReferenceLine
                        x={points[Math.min(points.length, plan.series.length) - 1].time}
                        stroke="var(--color-muted-foreground)"
                        strokeOpacity={0.5}
                        label={{ value: t.today, position: "top", fontSize: 11, fill: "var(--color-muted-foreground)" }}
                      />
                      <Line dataKey="ideal" name={t.ideal} stroke="var(--color-muted-foreground)" strokeWidth={2} strokeDasharray="5 5" dot={false} isAnimationActive={false} />
                      <Line dataKey="seen" name={t.you} stroke="var(--color-primary)" strokeWidth={3} dot={plan.series.length === 1 ? { r: 4, fill: "var(--color-primary)" } : false} isAnimationActive={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </figure>
            </>
          )}
        </section>
      </CardContent>
    </Card>
  );
}

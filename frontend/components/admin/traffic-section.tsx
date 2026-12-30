"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getTraffic, TRAFFIC_PERIODS, type Traffic, type TrafficPeriod } from "@/lib/api/site";
import { messages, useLocale, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const M = messages({
  en: {
    title: "Visits",
    how: "Counted without cookies and without knowing who. A visit is someone arriving on the site from outside; days are in UTC.",
    failed: "Could not load the visits.",
    period: "Period",
    days: (n: string) => `${n} days`,
    visits: "visits",
    pages: (n: string) => `${n} pages seen`,
    signups: "sign-ups",
    rate: (p: string) => `${p} of the visits`,
    practised: "did a first exercise",
    cameBack: "came back another day",
    ofSignups: (p: string) => `${p} of the sign-ups`,
    perDay: "Visits per day",
    perDaySignups: "Sign-ups per day",
    sources: "Where visits come from",
    signupSources: "Where sign-ups come from",
    topPages: "Most seen pages",
    devices: "Devices and language",
    exercises: "What learners use",
    people: (n: number) => `${n} ${n === 1 ? "person" : "people"}`,
    none: "Nothing yet.",
    ai: (spent: string, budget: string) => `Claude today: $${spent} of a $${budget} daily limit.`,
    aiNoLimit: (spent: string) => `Claude today: $${spent}, no daily limit.`,
    names: {
      direct: "Direct or unknown", "android-app": "Android app", "android-widget": "Android widget", "ios-app": "iPhone app", installed: "Installed from the browser", mobile: "Phone", desktop: "Computer", en: "English", fr: "French", other: "Other",
      vocabulary: "Vocabulary", listening: "Listening", reading: "Reading", writing: "Writing", grammar: "Grammar",
      classifiers: "Measure words", tones: "Tones", expression: "Free writing", speaking: "Speaking", handwriting: "Handwriting",
    },
  },
  fr: {
    title: "Visites",
    how: "Comptées sans cookie et sans savoir qui. Une visite, c'est quelqu'un qui arrive sur le site depuis l'extérieur ; les jours sont en UTC.",
    failed: "Impossible de charger les visites.",
    period: "Période",
    days: (n: string) => `${n} jours`,
    visits: "visites",
    pages: (n: string) => `${n} pages vues`,
    signups: "inscriptions",
    rate: (p: string) => `${p} des visites`,
    practised: "ont fait un premier exercice",
    cameBack: "sont revenus un autre jour",
    ofSignups: (p: string) => `${p} des inscrits`,
    perDay: "Visites par jour",
    perDaySignups: "Inscriptions par jour",
    sources: "D'où viennent les visites",
    signupSources: "D'où viennent les inscriptions",
    topPages: "Pages les plus vues",
    devices: "Appareils et langue",
    exercises: "Ce que les gens utilisent",
    people: (n: number) => `${n} personne${n > 1 ? "s" : ""}`,
    none: "Rien pour l'instant.",
    ai: (spent: string, budget: string) => `Claude aujourd'hui : ${spent} $ sur une limite de ${budget} $ par jour.`,
    aiNoLimit: (spent: string) => `Claude aujourd'hui : ${spent} $, sans limite par jour.`,
    names: {
      direct: "Direct ou inconnu", "android-app": "Application Android", "android-widget": "Widget Android", "ios-app": "Application iPhone", installed: "Installé depuis le navigateur", mobile: "Téléphone", desktop: "Ordinateur", en: "Anglais", fr: "Français", other: "Autre",
      vocabulary: "Vocabulaire", listening: "Écoute", reading: "Lecture", writing: "Écriture", grammar: "Grammaire",
      classifiers: "Classificateurs", tones: "Tons", expression: "Expression", speaking: "Parler", handwriting: "Écrire à la main",
    },
  },
});

const SITES: Record<string, string> = {
  linkedin: "LinkedIn", google: "Google", bing: "Bing", reddit: "Reddit", producthunt: "Product Hunt",
  facebook: "Facebook", instagram: "Instagram", x: "X", chatgpt: "ChatGPT",
};

export function TrafficSection() {
  const t = useT(M);
  const locale = useLocale();
  const [days, setDays] = useState<TrafficPeriod>(30);
  const query = useQuery({ queryKey: ["admin-traffic", days], queryFn: () => getTraffic(days), retry: false });
  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
        <div className="max-w-xl space-y-1.5">
          <CardTitle>{t.title}</CardTitle>
          <CardDescription>{t.how}</CardDescription>
        </div>
        <div role="group" aria-label={t.period} className="flex rounded-md border border-input p-0.5">
          {TRAFFIC_PERIODS.map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={days === n}
              onClick={() => setDays(n)}
              className={cn(
                "h-9 rounded px-3 text-sm font-medium",
                days === n ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {t.days(String(n))}
            </button>
          ))}
        </div>
      </CardHeader>
      <CardContent>
        {query.isError ? (
          <p className="text-sm text-muted-foreground">{t.failed}</p>
        ) : !query.data ? (
          <Skeleton className="h-80 w-full" />
        ) : (
          <Report data={query.data} locale={locale} />
        )}
      </CardContent>
    </Card>
  );
}

function Report({ data, locale }: { data: Traffic; locale: string }) {
  const t = useT(M);
  const nf = (n: number) => n.toLocaleString(locale);
  const pct = (part: number, whole: number) =>
    (whole ? part / whole : 0).toLocaleString(locale, { style: "percent", maximumFractionDigits: 0 });
  const money = (n: number) => n.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const names: Record<string, string> = { ...SITES, ...t.names };
  const { funnel } = data;
  const named = (rows: { key: string; count: number }[]) =>
    rows.map((r) => ({ label: names[r.key] ?? r.key, value: r.count, text: nf(r.count) }));
  return (
    <div className="flex flex-col gap-8">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
        <Figure value={nf(data.visits)} label={t.visits} sub={t.pages(nf(data.pages_seen))} />
        <Figure value={nf(funnel.signups)} label={t.signups} sub={data.visits >= funnel.signups && data.visits > 0 ? t.rate(pct(funnel.signups, data.visits)) : undefined} />
        <Figure value={nf(funnel.practised)} label={t.practised} sub={t.ofSignups(pct(funnel.practised, funnel.signups))} />
        <Figure value={nf(funnel.came_back)} label={t.cameBack} sub={t.ofSignups(pct(funnel.came_back, funnel.signups))} />
      </dl>
      <div className="grid gap-8 lg:grid-cols-2">
        <Days title={t.perDay} data={data.per_day} field="visits" color="var(--viz-vocab)" locale={locale} />
        <Days title={t.perDaySignups} data={data.per_day} field="signups" color="var(--viz-vocab)" locale={locale} />
      </div>
      <div className="grid gap-8 sm:grid-cols-2">
        <Bars title={t.sources} rows={named(data.sources)} />
        <Bars title={t.signupSources} rows={named(data.signup_sources)} />
        <Bars title={t.topPages} rows={named(data.pages)} />
        <Bars
          title={t.exercises}
          rows={data.exercises.map((e) => ({ label: names[e.section] ?? e.section, value: e.people, text: t.people(e.people) }))}
        />
        <Bars title={t.devices} rows={named([...data.devices, ...data.languages])} />
      </div>
      <p className="text-sm text-muted-foreground">
        {data.ai.budget > 0 ? t.ai(money(data.ai.spent_today), money(data.ai.budget)) : t.aiNoLimit(money(data.ai.spent_today))}
      </p>
    </div>
  );
}

function Figure({ value, label, sub }: { value: string; label: string; sub?: string }) {
  return (
    <div className="flex flex-col-reverse justify-end">
      <dt className="text-sm text-muted-foreground">
        {label}
        {sub && <span className="block text-xs">{sub}</span>}
      </dt>
      <dd className="text-3xl font-semibold tabular-nums tracking-tight">{value}</dd>
    </div>
  );
}

function Days({
  title,
  data,
  field,
  color,
  locale,
}: {
  title: string;
  data: Traffic["per_day"];
  field: "visits" | "signups";
  color: string;
  locale: string;
}) {
  const day = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "short" });
  return (
    <div>
      <h3 className="text-sm font-medium">{title}</h3>
      <div className="mt-3 h-40">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 0, left: 0, bottom: 0 }} barCategoryGap="20%">
            <CartesianGrid vertical={false} stroke="var(--color-border)" strokeDasharray="3 3" />
            <XAxis dataKey="day" tickFormatter={day} stroke="var(--color-muted-foreground)" fontSize={11} tickLine={false} axisLine={false} minTickGap={28} />
            <YAxis stroke="var(--color-muted-foreground)" fontSize={11} tickLine={false} axisLine={false} width={30} allowDecimals={false} />
            <Tooltip
              contentStyle={{ background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: 8, fontSize: 12 }}
              labelStyle={{ color: "var(--color-popover-foreground)", fontWeight: 600 }}
              itemStyle={{ color: "var(--color-popover-foreground)" }}
              cursor={{ fill: "var(--color-muted)", opacity: 0.6 }}
              labelFormatter={(d) => day(String(d))}
              formatter={(v) => [Number(v).toLocaleString(locale), title]}
            />
            <Bar dataKey={field} fill={color} radius={[3, 3, 0, 0]} maxBarSize={24} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function Bars({ title, rows }: { title: string; rows: { label: string; value: number; text: string }[] }) {
  const t = useT(M);
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="min-w-0">
      <h3 className="text-sm font-medium">{title}</h3>
      {rows.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">{t.none}</p>
      ) : (
        <ul className="mt-2 space-y-1">
          {rows.map((r) => (
            <li key={r.label} className="relative flex justify-between gap-3 px-2 py-1.5 text-sm">
              <span aria-hidden className="absolute inset-y-0 left-0 rounded bg-primary/10" style={{ width: `${(r.value / max) * 100}%` }} />
              <span className="relative truncate" title={r.label}>
                {r.label}
              </span>
              <span className="relative shrink-0 tabular-nums text-muted-foreground">{r.text}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

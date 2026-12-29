"use client";

import { useQuery } from "@tanstack/react-query";
import { Activity, BookOpenText, Clock } from "lucide-react";
import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getStudyStats, STAT_PERIODS, TABS, type StatPeriod, type StatTab, type StudyStats } from "@/lib/api/stats";
import { useHskVersion } from "@/lib/hsk-version";
import { messages, useT } from "@/lib/i18n";
import { currentLocale } from "@/lib/i18n/language";
import { cn } from "@/lib/utils";

export const STATS_M = messages({
  en: {
    /** Name of each tab and the unit of its daily count (kept separate: one small chart per tab). */
    tabs: {
      vocab: { label: "Vocabulary", unit: "cards", one: "card" },
      listening: { label: "Listening", unit: "questions", one: "question" },
      reading: { label: "Reading", unit: "questions", one: "question" },
      writing: { label: "HSK Writing", unit: "questions", one: "question" },
      grammar: { label: "Grammar", unit: "questions", one: "question" },
      classifiers: { label: "Measure words", unit: "questions", one: "question" },
      tones: { label: "Tones", unit: "words", one: "word" },
      speaking: { label: "Speaking", unit: "words", one: "word" },
      handwriting: { label: "Handwriting", unit: "words", one: "word" },
      expression: { label: "Free writing", unit: "texts", one: "text" },
      drawings: { label: "Drawings", unit: "drawings", one: "drawing" },
    },
    weekdays: { d0: "Mon", d1: "Tue", d2: "Wed", d3: "Thu", d4: "Fri", d5: "Sat", d6: "Sun" },
    weekdayNames: { d0: "Monday", d1: "Tuesday", d2: "Wednesday", d3: "Thursday", d4: "Friday", d5: "Saturday", d6: "Sunday" },
    title: "Study statistics",
    activeDays: "active day",
    activeDaysMany: "active days",
    summary: (active: string, days: number, from: string, to: string) => `${active} out of ${days} · from ${from} to ${to}`,
    intro: "Your activity day by day, on every tab of the site.",
    period: "Period",
    nDays: (n: number) => `${n} days`,
    loadFailed: "Could not load the statistics.",
    perTab: "Activity per tab",
    perTabHow: "What you did each day on each tab. Each chart has its own scale.",
    noActivity: "No activity in this period.",
    nothing: (list: string) => `Nothing in this period: ${list}.`,
    perDay: (label: string) => `${label} per day`,
    day: "day",
    days: "days",
    perActiveDay: "per active day",
    table: "See the data as a table",
    dayCol: "Day",
    growth: "Vocabulary growth",
    growthHow: (v: string) => `Words of the ${v} list seen at least once in a quiz.`,
    seenTotal: "words seen in total",
    newIn: (n: number) => `new in ${n} days`,
    reviewed: "different words reviewed",
    seenCumul: "Words seen (cumulative)",
    seenOne: "word seen",
    seenMany: "words seen",
    total: "Total",
    newPerDay: "New words per day",
    newOne: "new word",
    newMany: "new words",
    thatDay: "That day",
    time: "Time and habits",
    timeHow: "Time spent on vocabulary cards (a card left open counts 2 min at most), and when you study.",
    onCards: (n: number) => `on cards in ${n} days`,
    perQuizDay: "per quiz day",
    busiest: "busiest hour",
    mostlyOn: (d: string) => `, mostly on ${d}`,
    minutesAria: "Minutes on cards per day",
    minutesTitle: "Minutes per day (vocabulary)",
    card: "card",
    cards: "cards",
    timeLabel: "Time",
    byHourAria: "Activity by hour",
    byHour: "By hour",
    hourRange: (h: number) => `${h}:00 to ${h + 1}:00`,
    action: "action",
    actions: "actions",
    activity: "Activity",
    byDayAria: "Activity by day of the week",
    byDay: "By day",
    actionHow: "One action = one card, one exercise question, one text or one drawing.",
  },
  fr: {
    tabs: {
      vocab: { label: "Vocabulaire", unit: "cartes", one: "carte" },
      listening: { label: "Écoute", unit: "questions", one: "question" },
      reading: { label: "Lecture", unit: "questions", one: "question" },
      writing: { label: "Écriture HSK", unit: "questions", one: "question" },
      grammar: { label: "Grammaire", unit: "questions", one: "question" },
      classifiers: { label: "Classificateurs", unit: "questions", one: "question" },
      tones: { label: "Tons", unit: "mots", one: "mot" },
      speaking: { label: "Parler", unit: "mots", one: "mot" },
      handwriting: { label: "Écrire à la main", unit: "mots", one: "mot" },
      expression: { label: "Expression", unit: "textes", one: "texte" },
      drawings: { label: "Dessins", unit: "dessins", one: "dessin" },
    },
    weekdays: { d0: "Lun", d1: "Mar", d2: "Mer", d3: "Jeu", d4: "Ven", d5: "Sam", d6: "Dim" },
    weekdayNames: { d0: "lundi", d1: "mardi", d2: "mercredi", d3: "jeudi", d4: "vendredi", d5: "samedi", d6: "dimanche" },
    title: "Statistiques d'étude",
    activeDays: "jour actif",
    activeDaysMany: "jours actifs",
    summary: (active: string, days: number, from: string, to: string) => `${active} sur ${days} · du ${from} au ${to}`,
    intro: "Ton activité jour par jour, sur chaque onglet du site.",
    period: "Période",
    nDays: (n: number) => `${n} jours`,
    loadFailed: "Impossible de charger les statistiques.",
    perTab: "Activité par onglet",
    perTabHow: "Ce que tu as fait chaque jour sur chaque onglet. Chaque graphique a sa propre échelle.",
    noActivity: "Aucune activité sur cette période.",
    nothing: (list: string) => `Rien sur la période : ${list}.`,
    perDay: (label: string) => `${label} par jour`,
    day: "jour",
    days: "jours",
    perActiveDay: "par jour actif",
    table: "Voir les données en tableau",
    dayCol: "Jour",
    growth: "Évolution du vocabulaire",
    growthHow: (v: string) => `Mots de la liste ${v} déjà vus au moins une fois en quiz.`,
    seenTotal: "mots vus au total",
    newIn: (n: number) => `nouveaux en ${n} jours`,
    reviewed: "mots différents révisés",
    seenCumul: "Mots vus (cumulé)",
    seenOne: "mot vu",
    seenMany: "mots vus",
    total: "Total",
    newPerDay: "Nouveaux mots par jour",
    newOne: "nouveau mot",
    newMany: "nouveaux mots",
    thatDay: "Ce jour-là",
    time: "Temps et habitudes",
    timeHow: "Temps passé sur les cartes de vocabulaire (une carte laissée ouverte compte 2 min au plus), et quand tu étudies.",
    onCards: (n: number) => `sur les cartes en ${n} jours`,
    perQuizDay: "par jour de quiz",
    busiest: "heure la plus active",
    mostlyOn: (d: string) => `, surtout le ${d}`,
    minutesAria: "Minutes sur les cartes par jour",
    minutesTitle: "Minutes par jour (vocabulaire)",
    card: "carte",
    cards: "cartes",
    timeLabel: "Temps",
    byHourAria: "Activité selon l'heure",
    byHour: "Selon l'heure",
    hourRange: (h: number) => `De ${h} h à ${h + 1} h`,
    action: "action",
    actions: "actions",
    activity: "Activité",
    byDayAria: "Activité selon le jour de la semaine",
    byDay: "Selon le jour",
    actionHow: "Une action = une carte, une question d'exercice, un texte ou un dessin.",
  },
});

/** Name and units of each stats tab, in the current language. */
export function useTabInfo(): Record<StatTab, { label: string; unit: string; one: string }> {
  return useT(STATS_M).tabs;
}

const AXIS = { stroke: "var(--color-muted-foreground)", fontSize: 10, tickLine: false, axisLine: false } as const;
const TOOLTIP = {
  contentStyle: {
    background: "var(--color-popover)",
    border: "1px solid var(--color-border)",
    borderRadius: "8px",
    fontSize: 12,
  },
  labelStyle: { color: "var(--color-popover-foreground)", fontWeight: 600 },
  itemStyle: { color: "var(--color-popover-foreground)" },
  cursor: { fill: "var(--color-muted)", opacity: 0.6 },
} as const;

const day = (iso: string) => new Date(`${iso}T12:00:00`);
const shortDate = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
const longDate = (iso: unknown) =>
  typeof iso === "string" ? day(iso).toLocaleDateString(currentLocale(), { weekday: "short", day: "numeric", month: "short" }) : "";
// French counts 0 and 1 as singular, English only 1.
const unit = (n: number, one: string, many: string) => ((currentLocale() === "fr-FR" ? n > 1 : n !== 1) ? many : one);
const plural = (n: number, one: string, many: string) => `${n.toLocaleString(currentLocale())} ${unit(n, one, many)}`;
const minutesText = (m: number) => (m < 60 ? `${Math.round(m)} min` : `${Math.floor(m / 60)} h ${String(Math.round(m % 60)).padStart(2, "0")}`);

type SectionProps = {
  /** Another account's statistics (Admin page); the signed-in user's when omitted. */
  load?: (days: StatPeriod) => Promise<StudyStats>;
  queryKey?: readonly unknown[];
};

export function StudyStatsSection({ load, queryKey }: SectionProps = {}) {
  const { version } = useHskVersion();
  const [days, setDays] = useState<StatPeriod>(30);
  const t = useT(STATS_M);
  const query = useQuery({
    queryKey: [...(queryKey ?? ["study-stats", version]), days],
    queryFn: () => (load ? load(days) : getStudyStats(days, version)),
  });
  const stats = query.data;

  return (
    <section className="flex flex-col gap-4" aria-labelledby="study-stats-title">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="study-stats-title" className="text-xl font-semibold tracking-tight">
            {t.title}
          </h2>
          <p className="text-sm text-muted-foreground">
            {stats
              ? t.summary(plural(stats.active_days, t.activeDays, t.activeDaysMany), stats.days, longDate(stats.from_date), longDate(stats.to_date))
              : t.intro}
          </p>
        </div>
        <div role="radiogroup" aria-label={t.period} className="flex gap-1 rounded-lg bg-muted p-1">
          {STAT_PERIODS.map((p) => (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={days === p}
              onClick={() => setDays(p)}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                days === p ? "bg-background text-foreground shadow" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {t.nDays(p)}
            </button>
          ))}
        </div>
      </div>

      {query.isLoading ? (
        <Skeleton className="h-96 w-full" />
      ) : !stats ? (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">{t.loadFailed}</CardContent>
        </Card>
      ) : (
        <>
          <TabActivity stats={stats} />
          <WordsGrowth stats={stats} />
          <TimeAndHabits stats={stats} />
        </>
      )}
    </section>
  );
}

// --------------------------------------------------------------------------- activity per tab

function TabActivity({ stats }: { stats: StudyStats }) {
  const t = useT(STATS_M);
  const active = TABS.filter((tab) => stats.totals[tab] > 0);
  const idle = TABS.filter((tab) => stats.totals[tab] === 0);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-primary" />
          {t.perTab}
        </CardTitle>
        <CardDescription>{t.perTabHow}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {active.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">{t.noActivity}</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {active.map((tab) => (
              <TabChart key={tab} tab={tab} stats={stats} />
            ))}
          </div>
        )}
        {idle.length > 0 && active.length > 0 && (
          <p className="text-xs text-muted-foreground">{t.nothing(idle.map((tab) => t.tabs[tab].label).join(", "))}</p>
        )}
        {active.length > 0 && <ActivityTable stats={stats} tabs={active} />}
      </CardContent>
    </Card>
  );
}

function TabChart({ tab, stats }: { tab: StatTab; stats: StudyStats }) {
  const t = useT(STATS_M);
  const info = t.tabs[tab];
  const total = stats.totals[tab];
  const activeDays = stats.activity.filter((d) => d[tab] > 0).length;
  return (
    <figure className="flex flex-col gap-2 rounded-lg border border-border p-3" aria-label={t.perDay(info.label)}>
      <figcaption className="flex items-baseline justify-between gap-2">
        <span className="flex items-center gap-2 text-sm font-medium">
          <span aria-hidden className="h-2.5 w-2.5 rounded-sm" style={{ background: `var(--viz-${tab})` }} />
          {info.label}
        </span>
        <span className="text-sm">
          <span className="font-semibold">{total.toLocaleString(currentLocale())}</span>{" "}
          <span className="text-muted-foreground">{unit(total, info.one, info.unit)}</span>
        </span>
      </figcaption>
      <div className="h-24 sm:h-28">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={stats.activity} margin={{ top: 4, right: 4, left: 0, bottom: 0 }} barCategoryGap="15%">
            <CartesianGrid vertical={false} stroke="var(--color-border)" strokeDasharray="3 3" />
            <XAxis dataKey="date" {...AXIS} tickFormatter={shortDate} interval="preserveStartEnd" minTickGap={24} />
            <YAxis {...AXIS} width={28} allowDecimals={false} tickCount={3} />
            <Tooltip
              {...TOOLTIP}
              labelFormatter={longDate}
              formatter={(value) => [plural(Number(value), info.one, info.unit), info.label]}
            />
            <Bar dataKey={tab} fill={`var(--viz-${tab})`} radius={[3, 3, 0, 0]} maxBarSize={18} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="text-xs text-muted-foreground">
        {plural(activeDays, t.day, t.days)} · {plural(Math.round(total / Math.max(1, activeDays)), info.one, info.unit)} {t.perActiveDay}
      </p>
    </figure>
  );
}

function ActivityTable({ stats, tabs }: { stats: StudyStats; tabs: StatTab[] }) {
  const t = useT(STATS_M);
  const rows = stats.activity.filter((d) => tabs.some((tab) => d[tab] > 0)).reverse();
  return (
    <details className="text-sm">
      <summary className="cursor-pointer text-muted-foreground hover:text-foreground">{t.table}</summary>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full min-w-[28rem] text-left">
          <thead className="text-xs text-muted-foreground">
            <tr>
              <th className="py-1 pr-3 font-medium">{t.dayCol}</th>
              {tabs.map((tab) => (
                <th key={tab} className="py-1 pr-3 text-right font-medium">
                  {t.tabs[tab].label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((d) => (
              <tr key={d.date} className="border-t border-border">
                <td className="py-1 pr-3">{longDate(d.date)}</td>
                {tabs.map((tab) => (
                  <td key={tab} className="py-1 pr-3 text-right tabular-nums">
                    {d[tab] || "·"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

// --------------------------------------------------------------------------- vocabulary growth

function WordsGrowth({ stats }: { stats: StudyStats }) {
  const t = useT(STATS_M);
  const { words } = stats;
  const levels = words.level_totals;
  // The axis goes up to the next level to reach (or the whole list once everything is seen).
  const next = levels.find((l) => l.total > words.seen_total) ?? levels[levels.length - 1];
  const top = Math.max(next?.total ?? 0, words.seen_total, 1);
  const shown = levels.filter((l) => l.total <= top);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BookOpenText className="h-5 w-5 text-primary" />
          {t.growth}
        </CardTitle>
        <CardDescription>{t.growthHow(stats.version === "2.0" ? "HSK 2.0" : "HSK 3.0")}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid grid-cols-3 gap-3">
          <Figure value={words.seen_total} label={t.seenTotal} />
          <Figure value={words.new_in_period} label={t.newIn(stats.days)} signed />
          <Figure value={words.reviewed_in_period} label={t.reviewed} />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <figure className="flex flex-col gap-1" aria-label={t.seenCumul}>
            <figcaption className="text-sm font-medium">{t.seenCumul}</figcaption>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={words.per_day} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="var(--color-border)" strokeDasharray="3 3" />
                  <XAxis dataKey="date" {...AXIS} tickFormatter={shortDate} interval="preserveStartEnd" minTickGap={28} />
                  <YAxis {...AXIS} width={36} domain={[0, top]} allowDecimals={false} />
                  {shown.map((l) => (
                    <ReferenceLine
                      key={l.level}
                      y={l.total}
                      stroke="var(--color-muted-foreground)"
                      strokeDasharray="4 4"
                      strokeOpacity={0.6}
                      label={{
                        value: `HSK 1${l.level > 1 ? `–${l.level}` : ""} · ${l.total}`,
                        position: "insideTopLeft",
                        fontSize: 10,
                        fill: "var(--color-muted-foreground)",
                      }}
                    />
                  ))}
                  <Tooltip
                    {...TOOLTIP}
                    cursor={{ stroke: "var(--color-muted-foreground)", strokeDasharray: "3 3" }}
                    labelFormatter={longDate}
                    formatter={(value) => [plural(Number(value), t.seenOne, t.seenMany), t.total]}
                  />
                  <Line
                    type="monotone"
                    dataKey="seen"
                    stroke="var(--viz-vocab)"
                    strokeWidth={2}
                    dot={false}
                    isAnimationActive={false}
                    activeDot={{ r: 4, stroke: "var(--color-card)", strokeWidth: 2 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </figure>
          <figure className="flex flex-col gap-1" aria-label={t.newPerDay}>
            <figcaption className="text-sm font-medium">{t.newPerDay}</figcaption>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={words.per_day} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap="15%">
                  <CartesianGrid vertical={false} stroke="var(--color-border)" strokeDasharray="3 3" />
                  <XAxis dataKey="date" {...AXIS} tickFormatter={shortDate} interval="preserveStartEnd" minTickGap={28} />
                  <YAxis {...AXIS} width={36} allowDecimals={false} />
                  <Tooltip
                    {...TOOLTIP}
                    labelFormatter={longDate}
                    formatter={(value) => [plural(Number(value), t.newOne, t.newMany), t.thatDay]}
                  />
                  <Bar dataKey="new" fill="var(--viz-vocab)" radius={[3, 3, 0, 0]} maxBarSize={18} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </figure>
        </div>
      </CardContent>
    </Card>
  );
}

function Figure({ value, label, signed }: { value: number; label: string; signed?: boolean }) {
  return (
    <div className="rounded-lg border border-border p-3">
      <p className="text-xl font-semibold tabular-nums sm:text-2xl">
        {signed && value > 0 ? "+" : ""}
        {value.toLocaleString(currentLocale())}
      </p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

// --------------------------------------------------------------------------- time and habits

function TimeAndHabits({ stats }: { stats: StudyStats }) {
  const t = useT(STATS_M);
  const { time } = stats;
  const studied = time.per_day.filter((d) => d.minutes > 0);
  const avg = studied.length ? time.total_minutes / studied.length : 0;
  const totalActions = time.by_hour.reduce((n, h) => n + h.count, 0);
  const peak = time.by_hour.reduce((best, h) => (h.count > best.count ? h : best), time.by_hour[0]);
  const bestDay = time.by_weekday.reduce((best, w) => (w.count > best.count ? w : best), time.by_weekday[0]);
  const hours = time.by_hour.map((h) => ({ ...h, label: `${h.hour} h` }));
  const weekdayKey = (w: number) => `d${w}` as keyof typeof t.weekdays;
  const weekdays = time.by_weekday.map((w) => ({ ...w, label: t.weekdays[weekdayKey(w.weekday)] }));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="h-5 w-5 text-primary" />
          {t.time}
        </CardTitle>
        <CardDescription>{t.timeHow}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-lg border border-border p-3">
            <p className="text-xl font-semibold tabular-nums sm:text-2xl">{minutesText(time.total_minutes)}</p>
            <p className="text-xs text-muted-foreground">{t.onCards(stats.days)}</p>
          </div>
          <div className="rounded-lg border border-border p-3">
            <p className="text-xl font-semibold tabular-nums sm:text-2xl">{minutesText(avg)}</p>
            <p className="text-xs text-muted-foreground">{t.perQuizDay}</p>
          </div>
          <div className="rounded-lg border border-border p-3">
            <p className="text-xl font-semibold tabular-nums sm:text-2xl">{totalActions ? `${peak.hour} h` : "—"}</p>
            <p className="text-xs text-muted-foreground">
              {t.busiest}
              {totalActions ? t.mostlyOn(t.weekdayNames[weekdayKey(bestDay.weekday)]) : ""}
            </p>
          </div>
        </div>

        <figure className="flex flex-col gap-1" aria-label={t.minutesAria}>
          <figcaption className="text-sm font-medium">{t.minutesTitle}</figcaption>
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={time.per_day} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap="15%">
                <CartesianGrid vertical={false} stroke="var(--color-border)" strokeDasharray="3 3" />
                <XAxis dataKey="date" {...AXIS} tickFormatter={shortDate} interval="preserveStartEnd" minTickGap={28} />
                <YAxis {...AXIS} width={36} allowDecimals={false} />
                <Tooltip
                  {...TOOLTIP}
                  labelFormatter={longDate}
                  formatter={(value, _name, item) => [
                    `${minutesText(Number(value))} · ${plural(item.payload.cards, t.card, t.cards)}`,
                    t.timeLabel,
                  ]}
                />
                <Bar dataKey="minutes" fill="var(--viz-vocab)" radius={[3, 3, 0, 0]} maxBarSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </figure>

        <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
          <figure className="flex flex-col gap-1" aria-label={t.byHourAria}>
            <figcaption className="text-sm font-medium">{t.byHour}</figcaption>
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hours} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap="12%">
                  <CartesianGrid vertical={false} stroke="var(--color-border)" strokeDasharray="3 3" />
                  <XAxis dataKey="label" {...AXIS} interval={2} />
                  <YAxis {...AXIS} width={36} allowDecimals={false} />
                  <Tooltip
                    {...TOOLTIP}
                    labelFormatter={(l) => t.hourRange(Number(String(l).replace(" h", "")))}
                    formatter={(value) => [plural(Number(value), t.action, t.actions), t.activity]}
                  />
                  <Bar dataKey="count" fill="var(--viz-drawings)" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </figure>
          <figure className="flex flex-col gap-1" aria-label={t.byDayAria}>
            <figcaption className="text-sm font-medium">{t.byDay}</figcaption>
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weekdays} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap="15%">
                  <CartesianGrid vertical={false} stroke="var(--color-border)" strokeDasharray="3 3" />
                  <XAxis dataKey="label" {...AXIS} interval={0} />
                  <YAxis {...AXIS} width={36} allowDecimals={false} />
                  <Tooltip {...TOOLTIP} formatter={(value) => [plural(Number(value), t.action, t.actions), t.activity]} />
                  <Bar dataKey="count" fill="var(--viz-drawings)" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </figure>
        </div>
        <p className="text-xs text-muted-foreground">{t.actionHow}</p>
      </CardContent>
    </Card>
  );
}

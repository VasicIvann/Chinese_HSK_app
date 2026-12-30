"use client";

import { useQuery } from "@tanstack/react-query";
import { BarChart3, BookOpen, Calendar, CalendarRange, Mail, Settings, Sparkles, Target, TrendingUp, UserCircle } from "lucide-react";

import Link from "next/link";

import { ActivityHeatmap } from "@/components/charts/activity-heatmap";
import { MasteryDonut } from "@/components/charts/mastery-donut";
import { NewWordsChart } from "@/components/charts/new-words-chart";
import { TrendChart } from "@/components/charts/trend-chart";
import { KpiTiles } from "@/components/dashboard/kpi-tiles";
import { LevelProgress } from "@/components/dashboard/level-progress";
import { ReviewForecast } from "@/components/dashboard/review-forecast";
import { StudyStatsSection } from "@/components/dashboard/study-stats";
import { AttemptsList } from "@/components/expression/attempts-list";
import { HskVersionToggle } from "@/components/hsk-version-toggle";
import { MasterySections } from "@/components/mastery/mastery-sections";
import { AchievementsSection } from "@/components/progress/achievements";
import { ExamSection } from "@/components/exam/exam-section";
import { ReferralCard } from "@/components/referral/referral-card";
import { ProfileProgress } from "@/components/progress/profile-progress";
import { SavedWordsSection } from "@/components/vocab/saved-words";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { DrawingsGallery } from "@/components/writing/drawings-gallery";
import { getAccountOverview } from "@/lib/api/endpoints";
import { getStudyStats } from "@/lib/api/stats";
import { useHskVersion, VERSION_INFO } from "@/lib/hsk-version";
import { messages, useLocale, useT } from "@/lib/i18n";
import { serverDate } from "@/lib/utils";

const M = messages({
  en: {
    loadFailed: "Could not load the dashboard.",
    title: "Dashboard",
    settings: "Settings",
    intro: (label: string) => `Overview of your HSK progress. Levels and words follow ${label}.`,
    levels: "Progress by level",
    levelsHow: "Share of the words of each HSK level mastered, in progress and new.",
    upcoming: "Upcoming reviews",
    upcomingHow: "Words the algorithm will show you again each day.",
    profile: "Profile",
    email: "Email",
    since: "Member since",
    reviews: "Total reviews",
    expressions: "Texts corrected",
    mastery: "Your mastery",
    masteryHow: "Current state of each HSK word.",
    activity: "Activity (last 90 days)",
    activityHow: "Intensity = number of words reviewed each day.",
    success: "Success rate",
    successHow: "Share of “Right” or “I know it” answers, per day (last 30 days).",
    successEmpty: "Take a quiz: your success rate will show here.",
    quizzes: "Quiz progress",
    quizzesHow: "Average rating per day (1 = Wrong, 4 = I know it).",
    quizzesEmpty: "No quiz session yet.",
    writing: "Free-writing progress",
    writingHow: "Claude scores (out of 100) over the last 30 days.",
    writingEmpty: "No text written yet.",
    newWords: "New words per day",
    newWordsHow: (label: string) =>
      `Words seen for the first time each day (last 30 days, ${label} list). The dotted line is your average: to keep a steady pace, neither too much nor too little.`,
  },
  fr: {
    loadFailed: "Impossible de charger le tableau de bord.",
    title: "Tableau de bord",
    settings: "Réglages",
    intro: (label: string) => `Vue d'ensemble de ta progression HSK. Niveaux et mots selon le ${label}.`,
    levels: "Progression par niveau",
    levelsHow: "Part des mots de chaque niveau HSK maîtrisés, en cours et nouveaux.",
    upcoming: "Révisions à venir",
    upcomingHow: "Mots que l'algorithme te redonnera chaque jour.",
    profile: "Profil",
    email: "Email",
    since: "Membre depuis",
    reviews: "Reviews totales",
    expressions: "Expressions corrigées",
    mastery: "Répartition de ta maîtrise",
    masteryHow: "État actuel de chaque mot HSK.",
    activity: "Activité (90 derniers jours)",
    activityHow: "Intensité = nombre de mots revus chaque jour.",
    success: "Taux de réussite",
    successHow: "Part de réponses « Juste » ou « Je connais », par jour (30 derniers jours).",
    successEmpty: "Fais un quiz : ton taux de réussite s'affichera ici.",
    quizzes: "Progression des quiz",
    quizzesHow: "Note moyenne par jour (1 = Faux, 4 = Je connais).",
    quizzesEmpty: "Pas encore de session de quiz.",
    writing: "Progression de l'expression écrite",
    writingHow: "Scores Claude (sur 100) sur les 30 derniers jours.",
    writingEmpty: "Pas encore de production écrite.",
    newWords: "Nouveaux mots par jour",
    newWordsHow: (label: string) =>
      `Mots vus pour la première fois chaque jour (30 derniers jours, liste ${label}). Le pointillé est ta moyenne : pour garder un rythme régulier, ni trop ni trop peu.`,
  },
});

export default function AccountPage() {
  const overviewQuery = useQuery({
    queryKey: ["account-overview"],
    queryFn: getAccountOverview,
  });
  const { version } = useHskVersion();
  const t = useT(M);
  const locale = useLocale();
  // Same key as the 30-day view of the study statistics below: fetched once.
  const stats30 = useQuery({ queryKey: ["study-stats", version, 30], queryFn: () => getStudyStats(30, version) });

  if (overviewQuery.isLoading) {
    return (
      <div className="grid gap-6">
        <Skeleton className="h-32 w-full" />
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-72 w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
      </div>
    );
  }

  if (!overviewQuery.data) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-muted-foreground">
          {t.loadFailed}
        </CardContent>
      </Card>
    );
  }

  const {
    profile,
    mastery,
    activity_heatmap,
    quiz_progression,
    expression_progression,
    level_progress,
    streak,
    success_rate,
    upcoming,
  } = overviewQuery.data;

  const successTrend = success_rate.daily
    .filter((d) => d.rate !== null)
    .map((d) => ({ date: d.date, value: Math.round((d.rate ?? 0) * 100) }));

  const quizTrend = quiz_progression.map((p) => ({ date: p.date, value: p.avg_rating }));
  const exprTrend = expression_progression.map((p) => ({
    date: p.date.slice(0, 10),
    value: p.score,
  }));

  const joined = serverDate(profile.joined_at).toLocaleDateString(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t.title}</h1>
          <p className="mt-1 text-muted-foreground">{t.intro(VERSION_INFO[overviewQuery.data.hsk_version ?? "3.0"].label)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <HskVersionToggle />
          <Button asChild variant="outline">
            <Link href="/settings">
              <Settings className="h-4 w-4" aria-hidden />
              {t.settings}
            </Link>
          </Button>
        </div>
      </div>

      <ProfileProgress />

      <ExamSection />

      <ReferralCard />

      <AchievementsSection />

      <KpiTiles streak={streak} successRate={success_rate} upcoming={upcoming} />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-primary" />
              {t.levels}
            </CardTitle>
            <CardDescription>{t.levelsHow}</CardDescription>
          </CardHeader>
          <CardContent>
            <LevelProgress levels={level_progress} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarRange className="h-5 w-5 text-primary" />
              {t.upcoming}
            </CardTitle>
            <CardDescription>{t.upcomingHow}</CardDescription>
          </CardHeader>
          <CardContent>
            <ReviewForecast upcoming={upcoming} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserCircle className="h-5 w-5 text-primary" />
            {t.profile}
          </CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Tile icon={<Mail className="h-4 w-4" />} label={t.email} value={profile.email} />
          <Tile icon={<Calendar className="h-4 w-4" />} label={t.since} value={joined} />
          <Tile
            icon={<BookOpen className="h-4 w-4" />}
            label={t.reviews}
            value={profile.total_reviews.toLocaleString(locale)}
          />
          <Tile
            icon={<Sparkles className="h-4 w-4" />}
            label={t.expressions}
            value={profile.total_expressions.toLocaleString(locale)}
          />
        </CardContent>
      </Card>

      <SavedWordsSection />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t.mastery}</CardTitle>
            <CardDescription>{t.masteryHow}</CardDescription>
          </CardHeader>
          <CardContent>
            <MasteryDonut data={mastery} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              {t.activity}
            </CardTitle>
            <CardDescription>{t.activityHow}</CardDescription>
          </CardHeader>
          <CardContent>
            <ActivityHeatmap data={activity_heatmap} />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5 text-primary" />
              {t.success}
            </CardTitle>
            <CardDescription>{t.successHow}</CardDescription>
          </CardHeader>
          <CardContent>
            <TrendChart
              data={successTrend}
              yDomain={[0, 100]}
              unit="%"
              emptyMessage={t.successEmpty}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t.quizzes}</CardTitle>
            <CardDescription>{t.quizzesHow}</CardDescription>
          </CardHeader>
          <CardContent>
            <TrendChart
              data={quizTrend}
              yDomain={[1, 4]}
              emptyMessage={t.quizzesEmpty}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t.writing}</CardTitle>
            <CardDescription>{t.writingHow}</CardDescription>
          </CardHeader>
          <CardContent>
            <TrendChart
              data={exprTrend}
              yDomain={[0, 100]}
              emptyMessage={t.writingEmpty}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t.newWords}</CardTitle>
            <CardDescription>{t.newWordsHow(VERSION_INFO[version].label)}</CardDescription>
          </CardHeader>
          <CardContent>
            {stats30.data ? (
              <NewWordsChart days={stats30.data.words.per_day} />
            ) : (
              <div className="h-48 animate-pulse rounded-md bg-muted/50" aria-hidden />
            )}
          </CardContent>
        </Card>
      </div>

      <StudyStatsSection />

      <MasterySections />

      <DrawingsGallery />

      <AttemptsList limit={50} />
    </div>
  );
}

function Tile({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-3">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        {icon}
        <span>{label}</span>
      </div>
      <p className="mt-1 truncate font-medium">{value}</p>
    </div>
  );
}

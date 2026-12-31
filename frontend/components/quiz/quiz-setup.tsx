"use client";

import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Check, History, Layers, Lock, Play, Sparkles } from "lucide-react";
import { useState } from "react";

import { ExamCard } from "@/components/exam/exam-card";
import { WheelCard } from "@/components/game/wheel-card";
import { HskVersionToggle } from "@/components/hsk-version-toggle";
import { Button } from "@/components/ui/button";
import { WeakCard } from "@/components/weak/weak-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { getQuizzes, getStats, MAX_SESSION_SIZE } from "@/lib/api/endpoints";
import { useStudySettings } from "@/lib/study-settings";
import type { QuizMode } from "@/lib/hooks/use-quiz-session";
import { quizLabel, useHskVersion, usePinyinLock, VERSION_INFO } from "@/lib/hsk-version";
import { messages, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Which words a session may use: everything, never-seen words only, or already-seen words only. */
export type WordSet = "all" | "new" | "seen";

export type QuizStartParams = {
  quizzes: string[];
  count: number;
  mode: QuizMode;
  words: WordSet;
};

const M = messages({
  en: {
    words: {
      all: { label: "All words", description: "Words due for review first, with a few new words." },
      new: { label: "New only", description: "Only words you have never seen in your quizzes." },
      seen: { label: "Review only", description: "No new words: words already seen, the due ones first." },
    },
    modes: {
      "auto-assess": { label: "Self-assessment", description: "You judge whether you know it. The fastest, great on a phone." },
      "pinyin-input": { label: "Type the pinyin", description: "You type the pinyin before judging. Forces active recall." },
      "hanzi-input": { label: "Type the hanzi", description: "You see the meaning and write the word in characters. The other way round." },
    },
    title: "Vocabulary",
    intro: "Set up your session. The FSRS algorithm picks which words to show first.",
    due: "Due",
    newWords: "New",
    upcoming: "Upcoming",
    levelsTitle: "Choose your levels",
    levelsIntro: "One or more HSK levels: the words are mixed in the same session.",
    wordsTitle: "Words",
    wordsAria: "Session words",
    nWords: (n: number) => `${n} word${n === 1 ? "" : "s"}`,
    dueNow: (n: number) => ` · ${n} due now`,
    allSeen: "You have already seen every word of these levels. Pick another option or add a level.",
    noneSeen: "You have not seen any word of these levels yet: start with “All words” or “New only”.",
    mode: "Mode",
    pinyinShown: "Always show pinyin",
    pinyinUnderMeaning: "The pinyin shows under the meaning from the start of the card. Saved on your account.",
    pinyinUnderWord: "The pinyin shows under each word from the start of the card. Saved on your account.",
    pinyinUnavailable: "Not available when typing the pinyin: showing it would give the answer away.",
    countTitle: "Number of questions",
    available: (n: number, words: WordSet, levels: string, version: string) =>
      `${n} ${words === "new" ? "never-seen " : words === "seen" ? "already-seen " : ""}word${n === 1 ? "" : "s"} available in ${levels} (${version}).`,
    otherNumber: "Other number (e.g. 27)",
    customAria: "Custom number of questions",
    onlyN: (n: number) => `Only ${n} words available: the session will have ${n}.`,
    preparing: "Preparing…",
    start: "Start the session",
  },
  fr: {
    words: {
      all: { label: "Tous les mots", description: "Les mots à réviser en priorité, avec quelques nouveaux mots." },
      new: { label: "Nouveaux uniquement", description: "Seulement des mots que tu n'as jamais vus dans tes quiz." },
      seen: { label: "Révision uniquement", description: "Aucun nouveau mot : les mots déjà vus, ceux à réviser d'abord." },
    },
    modes: {
      "auto-assess": { label: "Auto-évaluation", description: "Tu juges si tu connais ou pas. Le plus rapide, parfait sur mobile." },
      "pinyin-input": { label: "Saisie pinyin", description: "Tu tapes le pinyin avant de juger. Force la production active." },
      "hanzi-input": { label: "Saisie hanzi", description: "Tu vois la traduction et tu écris le mot en caractères. Le sens inverse." },
    },
    title: "Compréhension écrite",
    intro: "Configure ta session. L'algorithme FSRS choisit les mots à voir en priorité.",
    due: "À réviser",
    newWords: "Nouveaux",
    upcoming: "À venir",
    levelsTitle: "Choisis tes niveaux",
    levelsIntro: "Un ou plusieurs niveaux HSK : les mots sont mélangés dans la même session.",
    wordsTitle: "Mots",
    wordsAria: "Mots de la session",
    nWords: (n: number) => `${n} mot${n > 1 ? "s" : ""}`,
    dueNow: (n: number) => ` · ${n} à réviser maintenant`,
    allSeen: "Tu as déjà vu tous les mots de ces niveaux. Choisis un autre mode ou ajoute un niveau.",
    noneSeen: "Tu n'as encore vu aucun mot de ces niveaux : commence par « Tous les mots » ou « Nouveaux uniquement ».",
    mode: "Mode",
    pinyinShown: "Pinyin toujours affiché",
    pinyinUnderMeaning: "Le pinyin apparaît sous la traduction dès le début de la carte. Réglage gardé sur ton compte.",
    pinyinUnderWord: "Le pinyin apparaît sous chaque mot dès le début de la carte. Réglage gardé sur ton compte.",
    pinyinUnavailable: "Indisponible en saisie pinyin : le pinyin affiché donnerait la réponse.",
    countTitle: "Nombre de questions",
    available: (n: number, words: WordSet, levels: string, version: string) =>
      `${n} mot${n > 1 ? "s" : ""} disponible${n > 1 ? "s" : ""}${words === "new" ? " jamais vus" : words === "seen" ? " déjà vus" : ""} dans ${levels} (${version}).`,
    otherNumber: "Autre nombre (ex. 27)",
    customAria: "Nombre de questions personnalisé",
    onlyN: (n: number) => `Seulement ${n} mots disponibles : la session en aura ${n}.`,
    preparing: "Préparation…",
    start: "Lancer la session",
  },
});

const WORD_SETS: { value: WordSet; icon: typeof Layers }[] = [
  { value: "all", icon: Layers },
  { value: "new", icon: Sparkles },
  { value: "seen", icon: History },
];

type Props = {
  onStart: (params: QuizStartParams) => void;
  /** The quiz of the day that opens the wheel. */
  onWheelQuiz: () => void;
  isLoading?: boolean;
};

const COUNT_OPTIONS = [10, 20, 50];

type CountChoice = number | "max" | "custom";

const MODES: QuizMode[] = ["auto-assess", "pinyin-input", "hanzi-input"];

export function QuizSetup({ onStart, onWheelQuiz, isLoading }: Props) {
  const { version } = useHskVersion();
  const t = useT(M);
  // Selection kept per version: switching back restores it.
  const [selectionByVersion, setSelectionByVersion] = useState<Record<string, string[]>>({});
  const quizzesQuery = useQuery({ queryKey: ["quizzes", version], queryFn: () => getQuizzes(version) });
  // Until something is picked here: the level of the account's settings.
  const { level: accountLevel } = useStudySettings();
  const preselected = quizzesQuery.data?.filter((q) => q.level !== null && q.level === accountLevel).map((q) => q.key) ?? [];
  const selectedQuizzes = selectionByVersion[version] ?? preselected;
  const setSelectedQuizzes = (update: (current: string[]) => string[]) =>
    setSelectionByVersion((all) => ({ ...all, [version]: update(all[version] ?? preselected) }));
  const [countChoice, setCountChoice] = useState<CountChoice>(10);
  const [customCount, setCustomCount] = useState("");
  const [words, setWords] = useState<WordSet>("all");
  const [mode, setMode] = useState<QuizMode>("auto-assess");
  const pinyinLock = usePinyinLock();
  // Showing the pinyin would give the answer away when it has to be typed.
  const lockApplies = mode !== "pinyin-input";

  const statsQuery = useQuery({
    queryKey: ["srs-stats", version, ...selectedQuizzes],
    queryFn: () => getStats(selectedQuizzes),
    enabled: !quizzesQuery.isLoading,
  });

  const toggleQuiz = (key: string) => {
    const order = quizzesQuery.data?.map((q) => q.key) ?? [];
    setSelectedQuizzes((current) =>
      current.includes(key)
        ? current.filter((k) => k !== key)
        : [...current, key].sort((a, b) => order.indexOf(a) - order.indexOf(b))
    );
  };

  const stats = statsQuery.data;
  const hasSelection = selectedQuizzes.length > 0;
  // Words the session can draw from with the current settings (null until stats load).
  const available =
    hasSelection && stats
      ? words === "new"
        ? stats.new
        : words === "seen"
          ? stats.due + stats.upcoming
          : stats.due + stats.new + stats.upcoming
      : null;
  const maxCount = available === null ? null : Math.min(available, MAX_SESSION_SIZE);

  const parsedCustom = /^\d+$/.test(customCount.trim()) ? Number(customCount.trim()) : NaN;
  const requested =
    countChoice === "max"
      ? maxCount
      : countChoice === "custom"
        ? Number.isFinite(parsedCustom) && parsedCustom >= 1
          ? Math.min(parsedCustom, MAX_SESSION_SIZE)
          : null
        : countChoice;
  const finalCount = requested !== null && maxCount !== null ? Math.min(requested, maxCount) : requested;

  const customInvalid = countChoice === "custom" && customCount.trim() !== "" && requested === null;
  const nothingLeft = available === 0;
  const canStart =
    hasSelection && !isLoading && finalCount !== null && finalCount >= 1 && !nothingLeft;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="flex flex-col gap-6"
    >
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t.title}</h1>
        <p className="mt-1 text-muted-foreground">{t.intro}</p>
      </div>

      <WheelCard onQuiz={onWheelQuiz} disabled={isLoading} />
      <ExamCard onStart={onStart} disabled={isLoading} />
      <WeakCard />

      {statsQuery.data && (
        <div className="grid grid-cols-3 gap-3 sm:max-w-md">
          <StatTile label={t.due} value={statsQuery.data.due} tone="text-primary" />
          <StatTile label={t.newWords} value={statsQuery.data.new} tone="text-emerald-600 dark:text-emerald-400" />
          <StatTile label={t.upcoming} value={statsQuery.data.upcoming} tone="text-muted-foreground" />
        </div>
      )}

      <Card>
        <CardHeader className="flex-row flex-wrap items-start justify-between gap-x-4 gap-y-3">
          <div className="flex min-w-0 flex-col gap-1.5">
            <CardTitle>{t.levelsTitle}</CardTitle>
            <CardDescription>
              {t.levelsIntro}
              <span className="block">{VERSION_INFO[version].hint}</span>
            </CardDescription>
          </div>
          <HskVersionToggle />
        </CardHeader>
        <CardContent
          className={cn("gap-1.5 sm:flex sm:gap-2", (quizzesQuery.data?.length ?? 0) > 5 ? "grid grid-cols-3" : "flex")}
        >
          {quizzesQuery.isLoading ? (
            <>
              <Skeleton className="h-11 w-24" />
              <Skeleton className="h-11 w-24" />
              <Skeleton className="h-11 w-24" />
            </>
          ) : (
            quizzesQuery.data?.map((quiz) => {
              const active = selectedQuizzes.includes(quiz.key);
              return (
                <Button
                  key={quiz.key}
                  type="button"
                  variant={active ? "default" : "outline"}
                  size="lg"
                  aria-pressed={active}
                  onClick={() => toggleQuiz(quiz.key)}
                  className="min-w-0 flex-1 px-1 sm:flex-none sm:px-8"
                >
                  {active && <Check className="hidden h-4 w-4 sm:block" />}
                  {quiz.title}
                </Button>
              );
            })
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t.wordsTitle}</CardTitle>
        </CardHeader>
        <CardContent>
          <div role="radiogroup" aria-label={t.wordsAria} className="flex flex-col gap-2 sm:flex-row sm:gap-3">
            {WORD_SETS.map((w) => {
              const Icon = w.icon;
              const count = stats ? (w.value === "new" ? stats.new : w.value === "seen" ? stats.due + stats.upcoming : null) : null;
              return (
                <button
                  key={w.value}
                  type="button"
                  role="radio"
                  aria-checked={words === w.value}
                  onClick={() => setWords(w.value)}
                  className={cn(
                    "flex-1 rounded-lg border-2 p-4 text-left transition-colors",
                    words === w.value ? "border-primary bg-accent/50" : "border-border hover:border-primary/50"
                  )}
                >
                  <span className="flex items-center gap-2 font-semibold">
                    <Icon className="h-4 w-4 text-primary" />
                    {t.words[w.value].label}
                  </span>
                  <span className="mt-1 block text-sm text-muted-foreground">{t.words[w.value].description}</span>
                  {hasSelection && count !== null && (
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {t.nWords(count)}
                      {w.value === "seen" && stats ? t.dueNow(stats.due) : ""}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {words === "new" && hasSelection && nothingLeft && (
            <p className="mt-3 text-sm text-destructive">
              {t.allSeen}
            </p>
          )}
          {words === "seen" && hasSelection && nothingLeft && (
            <p className="mt-3 text-sm text-destructive">
              {t.noneSeen}
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t.mode}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2 sm:flex-row sm:gap-3">
          {MODES.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={cn(
                "flex-1 rounded-lg border-2 p-4 text-left transition-colors",
                mode === m
                  ? "border-primary bg-accent/50"
                  : "border-border hover:border-primary/50"
              )}
            >
              <p className="font-semibold">{t.modes[m].label}</p>
              <p className="mt-1 text-sm text-muted-foreground">{t.modes[m].description}</p>
            </button>
          ))}
        </CardContent>
        <CardContent className="border-t border-border pt-4">
          <button
            type="button"
            role="switch"
            aria-checked={lockApplies && pinyinLock.locked}
            disabled={!lockApplies}
            onClick={pinyinLock.toggle}
            className="flex w-full items-center justify-between gap-4 text-left disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span>
              <span className="flex items-center gap-2 font-semibold">
                <Lock className="h-4 w-4 text-primary" />
                {t.pinyinShown}
              </span>
              <span className="mt-1 block text-sm text-muted-foreground">
                {lockApplies
                  ? mode === "hanzi-input"
                    ? t.pinyinUnderMeaning
                    : t.pinyinUnderWord
                  : t.pinyinUnavailable}
              </span>
            </span>
            <SwitchTrack on={lockApplies && pinyinLock.locked} />
          </button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t.countTitle}</CardTitle>
          {available !== null && (
            <CardDescription>
              {t.available(available, words, selectedQuizzes.map(quizLabel).join(" + "), VERSION_INFO[version].label)}
            </CardDescription>
          )}
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            {COUNT_OPTIONS.map((opt) => (
              <Button
                key={opt}
                type="button"
                variant={countChoice === opt ? "default" : "outline"}
                onClick={() => setCountChoice(opt)}
                size="lg"
              >
                {opt}
              </Button>
            ))}
            <Button
              type="button"
              variant={countChoice === "max" ? "default" : "outline"}
              onClick={() => setCountChoice("max")}
              size="lg"
              disabled={!hasSelection}
            >
              MAX{maxCount !== null ? ` (${maxCount})` : ""}
            </Button>
          </div>
          <div className="flex items-center gap-2">
            <Input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder={t.otherNumber}
              aria-label={t.customAria}
              value={customCount}
              onFocus={() => setCountChoice("custom")}
              onChange={(e) => {
                setCustomCount(e.target.value.replace(/[^0-9]/g, ""));
                setCountChoice("custom");
              }}
              className={cn(
                "max-w-56",
                countChoice === "custom" && "border-primary",
                customInvalid && "border-destructive"
              )}
            />
          </div>
          {countChoice === "custom" &&
            requested !== null &&
            maxCount !== null &&
            requested > maxCount && (
              <p className="text-sm text-muted-foreground">
                {t.onlyN(maxCount)}
              </p>
            )}
        </CardContent>
      </Card>

      <div className="sticky bottom-4 mt-2 sm:static">
        <Button
          size="xl"
          className="w-full"
          disabled={!canStart}
          onClick={() =>
            canStart &&
            finalCount !== null &&
            onStart({ quizzes: selectedQuizzes, count: finalCount, mode, words })
          }
        >
          <Play className="h-5 w-5" />
          {isLoading
            ? t.preparing
            : finalCount !== null && hasSelection
              ? `${t.start} (${finalCount})`
              : t.start}
        </Button>
      </div>
    </motion.div>
  );
}

export function SwitchTrack({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden
      className={cn("relative block h-7 w-12 shrink-0 rounded-full transition-colors", on ? "bg-primary" : "bg-muted")}
    >
      <span
        className={cn(
          "absolute left-0 top-1 h-5 w-5 rounded-full bg-background shadow transition-transform",
          on ? "translate-x-6" : "translate-x-1"
        )}
      />
    </span>
  );
}

function StatTile({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-3 text-center">
      <p className={cn("text-2xl font-semibold", tone)}>{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

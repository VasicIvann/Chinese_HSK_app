"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { BookOpen, ChevronDown, Keyboard, ListChecks, PenLine, Search, Sparkles, Target } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { ClassifierQuiz } from "@/components/classifiers/classifier-quiz";
import { LevelPicker, useExerciseLevel } from "@/components/exercises/level-picker";
import { toPinyin, ZhText } from "@/components/exercises/zh-text";
import { HskVersionToggle } from "@/components/hsk-version-toggle";
import { ListenButton } from "@/components/listen-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api/client";
import {
  generateClassifierSentences,
  getClassifierQuiz,
  getClassifiers,
  type Classifier,
  type ClassifierQuiz as Quiz,
  type QuizMode,
} from "@/lib/api/classifiers";
import { postExerciseResult, type ExerciseLevel } from "@/lib/api/exercises";
import { useHskVersion, VERSION_INFO } from "@/lib/hsk-version";
import { messages, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type Tab = "fiches" | "fill" | "write" | "usage";
type KindFilter = "all" | "nominal" | "verbal";
/** `typed`: fill-in sentences answered by writing the classifier (no options). */
type Running = { quiz: Quiz; title: string; typed: boolean; request: () => Promise<Quiz> };

const M = messages({
  en: {
    kinds: { nominal: "nominal", verbal: "verbal", both: "nominal and verbal" },
    noQuestions: "No questions for this choice yet.",
    generated: (n: number, left: number) => `${n} new sentences (${left} generations left today).`,
    loadQuestionsFailed: "Could not load the questions.",
    write: "Write the classifier",
    fill: "Fill-in sentences",
    usage: "Usage quiz",
    newSentences: " · new sentences",
    title: "Measure words",
    intro:
      "The measure words (量词) of the chosen level and the levels before: what each is for, with which words, and exercises so you stop mixing them up.",
    section: "Section",
    tabs: {
      fiches: { label: "Cards", short: "Cards" },
      fill: { label: "Fill-in sentences", short: "Sentences" },
      write: { label: "Write the classifier", short: "Write" },
      usage: { label: "Usage quiz", short: "Usage" },
    },
    loadFailed: "Could not load the measure words.",
    fillHow: (label: string, level: number) =>
      `One sentence, one gap: choose the right measure word among four. The sentences stay within the level's vocabulary (${label}); half of them are about measure words new at HSK ${level}.`,
    available: (n: number, c: number) => `${n} sentences available · ${c} measure words`,
    start10: "Start (10 sentences)",
    more: "More sentences (Claude)",
    moreNote: "“More sentences” asks Claude for 10 new sentences; they are added to your bank.",
    writeHow:
      "The same sentences, without options: write the missing measure word yourself in Chinese characters (your device's Chinese keyboard), then see if it is right. A hint gives the usage in English if you get stuck.",
    writeAvailable: (n: number) => `${n} sentences available · only the expected answer counts as right`,
    usageHow: "Three kinds of questions, mixed:",
    usage1: "a usage (“vehicles with wheels”) → which measure word?",
    usage2a: "a noun (",
    usage2b: ") → which measure word?",
    usage3a: "a measure word (",
    usage3b: ") → what is it for?",
    start10q: "Start (10 questions)",
    filters: { all: "All", nominal: "Nominal", verbal: "Verbal" },
    search: "Search (车, book, zhāng…)",
    kindsNote: "Nominal: counts things (一本书). Verbal: counts actions (去过两次).",
    noMatch: "No measure word matches.",
    newAt: (lv: number) => `New at HSK ${lv}`,
    seenAt: (lv: number) => `Seen at HSK ${lv}`,
    usedWith: "Used with",
    higher: "Word from a higher level",
    examples: "Examples",
    traps: "Pitfalls",
    practise: (hz: string, n: number) => `Practise ${hz} (${n} sentences)`,
    noChoice: "No options",
    newWith: (hz: string) => `New sentences with ${hz}`,
  },
  fr: {
    kinds: { nominal: "nominal", verbal: "verbal", both: "nominal et verbal" },
    noQuestions: "Pas encore de questions pour ce choix.",
    generated: (n: number, left: number) => `${n} nouvelles phrases (encore ${left} générations aujourd'hui).`,
    loadQuestionsFailed: "Impossible de charger les questions.",
    write: "Écrire le classificateur",
    fill: "Phrases à compléter",
    usage: "Quiz des usages",
    newSentences: " · nouvelles phrases",
    title: "Classificateurs",
    intro:
      "Les classificateurs (量词) du niveau choisi et des niveaux précédents : à quoi sert chacun, avec quels mots, et des exercices pour ne plus les confondre.",
    section: "Section",
    tabs: {
      fiches: { label: "Fiches", short: "Fiches" },
      fill: { label: "Phrases à compléter", short: "Phrases" },
      write: { label: "Écrire le classificateur", short: "Écrire" },
      usage: { label: "Quiz des usages", short: "Usages" },
    },
    loadFailed: "Impossible de charger les classificateurs.",
    fillHow: (label: string, level: number) =>
      `Une phrase, un trou : choisis le classificateur qui convient parmi quatre. Les phrases restent dans le vocabulaire du niveau (${label}), la moitié porte sur les classificateurs nouveaux au HSK ${level}.`,
    available: (n: number, c: number) => `${n} phrases disponibles · ${c} classificateurs`,
    start10: "Commencer (10 phrases)",
    more: "Plus de phrases (Claude)",
    moreNote: "« Plus de phrases » demande 10 nouvelles phrases à Claude ; elles s'ajoutent à ta banque.",
    writeHow:
      "Les mêmes phrases, mais sans propositions : écris toi-même le classificateur manquant en caractère chinois (clavier chinois de ton appareil), puis découvre si c'est juste. Un indice donne l'usage en français si tu bloques.",
    writeAvailable: (n: number) => `${n} phrases disponibles · seule la réponse attendue est comptée juste`,
    usageHow: "Trois sortes de questions, mélangées :",
    usage1: "un usage (« les véhicules à roues ») → quel classificateur ?",
    usage2a: "un nom (",
    usage2b: ") → quel classificateur ?",
    usage3a: "un classificateur (",
    usage3b: ") → à quoi sert-il ?",
    start10q: "Commencer (10 questions)",
    filters: { all: "Tous", nominal: "Nominaux", verbal: "Verbaux" },
    search: "Chercher (车, livre, zhāng…)",
    kindsNote: "Nominal : compte des choses (一本书). Verbal : compte des actions (去过两次).",
    noMatch: "Aucun classificateur ne correspond.",
    newAt: (lv: number) => `Nouveaux au HSK ${lv}`,
    seenAt: (lv: number) => `Vus au HSK ${lv}`,
    usedWith: "S'emploie avec",
    higher: "Mot d'un niveau supérieur",
    examples: "Exemples",
    traps: "Pièges",
    practise: (hz: string, n: number) => `S'entraîner sur ${hz} (${n} phrases)`,
    noChoice: "Sans choix",
    newWith: (hz: string) => `Nouvelles phrases avec ${hz}`,
  },
});

const errorText = (error: unknown, fallback: string) =>
  error instanceof ApiError && error.detail ? error.detail : fallback;

export function ClassifiersPage() {
  const { version } = useHskVersion();
  const [level, setLevel] = useExerciseLevel("classifiers");
  const [tab, setTab] = useState<Tab>("fiches");
  const t = useT(M);
  const [running, setRunning] = useState<Running | null>(null);

  const list = useQuery({
    queryKey: ["classifiers", level, version],
    queryFn: () => getClassifiers(level, version),
  });

  const start = useMutation({
    mutationFn: async (run: Omit<Running, "quiz">) => ({ ...run, quiz: await run.request() }),
    retry: 0,
    onSuccess: (run) => {
      if (run.quiz.questions.length === 0) {
        toast.error(t.noQuestions);
        return;
      }
      setRunning(run);
      if (run.quiz.quota_remaining !== undefined) {
        toast.success(t.generated(run.quiz.questions.length, run.quiz.quota_remaining));
      }
    },
    onError: (error) => toast.error(errorText(error, t.loadQuestionsFailed)),
  });

  const fillTitle = (typed: boolean, hanzi?: string) =>
    `${typed ? t.write : t.fill}${hanzi ? ` · ${hanzi}` : ""}`;
  const startQuiz = (mode: QuizMode, hanzi?: string, typed = false) =>
    start.mutate({
      title: mode === "fill" ? fillTitle(typed, hanzi) : t.usage,
      typed: mode === "fill" && typed,
      request: () => getClassifierQuiz(mode, level, version, hanzi),
    });
  const generate = (hanzi?: string, typed = false) =>
    start.mutate({
      title: `${fillTitle(typed, hanzi)}${t.newSentences}`,
      typed,
      request: () => generateClassifierSentences(level, version, hanzi),
    });

  if (running) {
    return (
      <ClassifierQuiz
        key={running.quiz.questions.map((q) => q.id).join()}
        title={`${running.title} · HSK ${level}`}
        questions={running.quiz.questions}
        typed={running.typed}
        defaultPinyin={level < 3}
        onExit={() => {
          setRunning(null);
          list.refetch();
        }}
        // A generated series is replayed from the pool (no new Claude call on "Nouvelle série").
        onRestart={() =>
          start.mutate({
            title: running.title.replace(t.newSentences, ""),
            typed: running.typed,
            request: () => getClassifierQuiz(running.quiz.mode, level, version, running.quiz.hanzi ?? undefined),
          })
        }
        restarting={start.isPending}
        onFinish={(answers) => {
          const { mode, hanzi } = running.quiz;
          const base = mode === "fill" && running.typed ? "write" : mode;
          const part = mode === "fill" && hanzi ? `${base}-${hanzi}` : base;
          // Saved for the Account statistics; a failure only loses that data point.
          postExerciseResult({ section: "classifiers", version, level, part, answers }).catch(() => undefined);
        }}
      />
    );
  }

  const classifiers = list.data?.classifiers ?? [];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t.title}</h1>
          <p className="mt-1 text-muted-foreground">{t.intro}</p>
        </div>
        <HskVersionToggle />
      </div>
      <LevelPicker level={level} topic="classifiers" onChange={setLevel} />

      <div role="tablist" aria-label={t.section} className="flex gap-1 rounded-lg bg-muted p-1">
        {(
          [
            ["fiches", BookOpen],
            ["fill", PenLine],
            ["write", Keyboard],
            ["usage", ListChecks],
          ] as const
        ).map(([value, Icon]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-label={t.tabs[value].label}
            aria-selected={tab === value}
            onClick={() => setTab(value)}
            className={cn(
              "flex min-w-0 flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-md px-1 py-2 text-sm font-medium transition-colors sm:gap-2 sm:px-3",
              tab === value ? "bg-background text-foreground shadow" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {/* Icons return from sm up: on a phone they pushed "Usages" off the tab. */}
            <Icon className="hidden h-4 w-4 shrink-0 sm:block" />
            <span className="sm:hidden">{t.tabs[value].short}</span>
            <span className="hidden sm:inline">{t.tabs[value].label}</span>
          </button>
        ))}
      </div>

      {list.isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : list.isError ? (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">{t.loadFailed}</CardContent>
        </Card>
      ) : tab === "fiches" ? (
        <Fiches
          classifiers={classifiers}
          level={level}
          busy={start.isPending}
          onPractice={(hz) => startQuiz("fill", hz)}
          onWrite={(hz) => startQuiz("fill", hz, true)}
          onGenerate={(hz) => generate(hz)}
        />
      ) : tab === "fill" ? (
        <Card>
          <CardHeader>
            <CardTitle>{t.fill}</CardTitle>
            <CardDescription>
              {t.fillHow(VERSION_INFO[version].label, level)}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">
              {t.available(list.data?.sentences ?? 0, classifiers.length)}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button size="lg" onClick={() => startQuiz("fill")} disabled={start.isPending}>
                <PenLine className="h-4 w-4" />
                {t.start10}
              </Button>
              <Button size="lg" variant="outline" onClick={() => generate()} disabled={start.isPending}>
                <Sparkles className="h-4 w-4" />
                {t.more}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              {t.moreNote}
            </p>
          </CardContent>
        </Card>
      ) : tab === "write" ? (
        <Card>
          <CardHeader>
            <CardTitle>{t.write}</CardTitle>
            <CardDescription>
              {t.writeHow}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">
              {t.writeAvailable(list.data?.sentences ?? 0)}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button size="lg" onClick={() => startQuiz("fill", undefined, true)} disabled={start.isPending}>
                <Keyboard className="h-4 w-4" />
                {t.start10}
              </Button>
              <Button size="lg" variant="outline" onClick={() => generate(undefined, true)} disabled={start.isPending}>
                <Sparkles className="h-4 w-4" />
                {t.more}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>{t.usage}</CardTitle>
            <CardDescription>{t.usageHow}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <ul className="flex flex-col gap-2 text-sm">
              <li className="flex gap-2">
                <Target className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                {t.usage1}
              </li>
              <li className="flex gap-2">
                <Target className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                {t.usage2a}
                <span className="hanzi">一（ ）车</span>
                {t.usage2b}
              </li>
              <li className="flex gap-2">
                <Target className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                {t.usage3a}
                <span className="hanzi">辆</span>
                {t.usage3b}
              </li>
            </ul>
            <Button size="lg" className="self-start" onClick={() => startQuiz("usage")} disabled={start.isPending || classifiers.length < 4}>
              <ListChecks className="h-4 w-4" />
              {t.start10q}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function Fiches({
  classifiers,
  level,
  busy,
  onPractice,
  onWrite,
  onGenerate,
}: {
  classifiers: Classifier[];
  level: ExerciseLevel;
  busy: boolean;
  onPractice: (hanzi: string) => void;
  onWrite: (hanzi: string) => void;
  onGenerate: (hanzi: string) => void;
}) {
  const t = useT(M);
  const [kind, setKind] = useState<KindFilter>("all");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const groups = useMemo(() => {
    const term = search.trim().toLowerCase();
    const visible = classifiers.filter((c) => {
      if (kind === "nominal" && c.kind === "verbal") return false;
      if (kind === "verbal" && c.kind === "nominal") return false;
      if (!term) return true;
      return [c.hanzi, c.pinyin, c.usage, ...c.nouns.map((n) => `${n.zh} ${n.fr}`)].some((v) => v.toLowerCase().includes(term));
    });
    const byLevel = new Map<number, Classifier[]>();
    for (const c of visible) byLevel.set(c.level, [...(byLevel.get(c.level) ?? []), c]);
    return [...byLevel].sort(([a], [b]) => b - a);
  }, [classifiers, kind, search]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {(["all", "nominal", "verbal"] as KindFilter[]).map((value) => (
          <Button key={value} size="sm" variant={kind === value ? "default" : "outline"} onClick={() => setKind(value)}>
            {t.filters[value]}
          </Button>
        ))}
        <div className="relative ml-auto w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.search} className="pl-9" />
        </div>
      </div>
      <p className="-mt-1 text-xs text-muted-foreground">
        {t.kindsNote}
      </p>

      {groups.length === 0 && <p className="text-center text-sm text-muted-foreground">{t.noMatch}</p>}
      {groups.map(([lv, items]) => (
        <section key={lv} className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold">
            {lv === level ? t.newAt(lv) : t.seenAt(lv)}
            <span className="ml-2 text-sm font-normal text-muted-foreground">{items.length}</span>
          </h2>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((c) => (
              <FicheCard
                key={c.hanzi}
                c={c}
                level={level}
                open={open === c.hanzi}
                onToggle={() => setOpen(open === c.hanzi ? null : c.hanzi)}
                busy={busy}
                onPractice={() => onPractice(c.hanzi)}
                onWrite={() => onWrite(c.hanzi)}
                onGenerate={() => onGenerate(c.hanzi)}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function FicheCard({
  c,
  level,
  open,
  onToggle,
  busy,
  onPractice,
  onWrite,
  onGenerate,
}: {
  c: Classifier;
  level: ExerciseLevel;
  open: boolean;
  onToggle: () => void;
  busy: boolean;
  onPractice: () => void;
  onWrite: () => void;
  onGenerate: () => void;
}) {
  const t = useT(M);
  const [showPinyin, setShowPinyin] = useState(level < 3);
  return (
    <Card className={cn(open && "border-primary/40 sm:col-span-2 lg:col-span-3")}>
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-start gap-4 p-4 text-left">
        <span className="flex w-14 shrink-0 flex-col items-center">
          <span className="hanzi text-4xl leading-none">{c.hanzi}</span>
          <span className="mt-1 text-sm text-muted-foreground">{c.pinyin}</span>
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="text-sm">{c.usage}</span>
          <span className="flex flex-wrap gap-1 text-xs text-muted-foreground">
            <span className="rounded bg-muted px-1.5 py-0.5">HSK {c.level}</span>
            <span className="rounded bg-muted px-1.5 py-0.5">{t.kinds[c.kind]}</span>
          </span>
        </span>
        <ChevronDown className={cn("mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <CardContent className="flex flex-col gap-4 border-t border-border pt-4">
          <p className="leading-relaxed">{c.explanation}</p>

          {c.nouns.length > 0 && (
            <div className="flex flex-col gap-2">
              <p className="text-sm font-medium">{t.usedWith}</p>
              <ul className="flex flex-wrap gap-2">
                {c.nouns.map((n) => (
                  <li
                    key={n.zh}
                    className={cn("rounded-lg border border-border px-3 py-1.5", !n.in_level && "opacity-60")}
                    title={n.in_level ? undefined : t.higher}
                  >
                    <span className="hanzi text-lg">
                      一{c.hanzi}
                      {n.zh}
                    </span>
                    <span className="ml-2 text-xs text-muted-foreground">
                      {toPinyin(`一${c.hanzi}${n.zh}`)} · {n.fr}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">{t.examples}</p>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
              <input type="checkbox" className="h-4 w-4" checked={showPinyin} onChange={(e) => setShowPinyin(e.target.checked)} />
              Pinyin
            </label>
          </div>
          <ul className="flex flex-col gap-2">
            {c.examples.map((ex) => (
              <li key={ex.zh} className="flex items-start justify-between gap-2 rounded-lg border border-border p-3">
                <div>
                  <ZhText text={ex.zh} showPinyin={showPinyin} className="text-lg" />
                  <p className="text-sm italic text-muted-foreground">{ex.fr}</p>
                </div>
                <ListenButton text={ex.zh} />
              </li>
            ))}
          </ul>

          {c.traps && (
            <div className="rounded-lg bg-amber-500/10 p-3 text-sm">
              <p className="mb-1 font-medium text-amber-800 dark:text-amber-200">{t.traps}</p>
              <p className="leading-relaxed">{c.traps}</p>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <Button onClick={onPractice} disabled={busy || c.sentence_count === 0}>
              <PenLine className="h-4 w-4" />
              {t.practise(c.hanzi, c.sentence_count)}
            </Button>
            <Button variant="outline" onClick={onWrite} disabled={busy || c.sentence_count === 0}>
              <Keyboard className="h-4 w-4" />
              {t.noChoice}
            </Button>
            <Button variant="outline" onClick={onGenerate} disabled={busy}>
              <Sparkles className="h-4 w-4" />
              {t.newWith(c.hanzi)}
            </Button>
          </div>
        </CardContent>
      )}
    </Card>
  );
}

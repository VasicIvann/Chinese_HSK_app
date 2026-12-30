"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { Ban, BookOpen, Clock, History, Loader2, PenLine, Play, Sparkles, TriangleAlert, Trophy } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { LevelPicker, useExerciseLevel } from "@/components/exercises/level-picker";
import { ExerciseRunner } from "@/components/exercises/runner";
import { HskVersionToggle } from "@/components/hsk-version-toggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api/client";
import {
  generateExerciseSet,
  getCatalog,
  getDictationSet,
  type DictationSummary,
  getExerciseSet,
  type CatalogPart,
  type ExerciseSet,
  type Section,
  type SentenceWords,
} from "@/lib/api/exercises";
import { useHskVersion, VERSION_INFO } from "@/lib/hsk-version";
import { messages, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const WORDS_KEY = "hsk.sentence-words";

/** Source of the imposed words (remembered on this device). */
function useSentenceWords(): [SentenceWords, (w: SentenceWords) => void] {
  const [words, setWordsState] = useState<SentenceWords>(() => {
    try {
      const saved = typeof window !== "undefined" ? window.localStorage.getItem(WORDS_KEY) : null;
      return saved === "weak" || saved === "structures" ? saved : "seen";
    } catch {
      return "seen";
    }
  });
  const setWords = (next: SentenceWords) => {
    setWordsState(next);
    try {
      window.localStorage.setItem(WORDS_KEY, next);
    } catch {
      // private mode: the choice just isn't remembered
    }
  };
  return [words, setWords];
}

const M = messages({
  en: {
    sources: {
      seen: { label: "Words already seen", description: "A random word among those you have already seen (up to the chosen level).", short: "words already seen" },
      weak: { label: "Words to review", description: "A random word among your 50 lowest-scoring “To review” words.", short: "words to review" },
      structures: {
        label: "Grammar structures",
        description: "A grammar structure of the syllabus (e.g. 虽然……，但是……): write a sentence that uses it.",
        short: "grammar structures",
      },
    },
    sections: {
      listening: {
        title: "Listening",
        intro: "The parts of the real HSK listening test, in the same order and format. Each recording is played twice up to HSK 3 and once from HSK 4, as in the exam.",
        noun: "listening test",
      },
      reading: {
        title: "Reading",
        intro: "The parts of the HSK reading test (阅读): match sentences, fill in the right word, put sentences in order, read texts and answer the questions ★.",
        noun: "reading test",
      },
      writing: {
        title: "HSK Writing",
        intro: "The parts of the real HSK writing test (书写): characters from pinyin and sentences up to HSK 3, then sentences to build, pictures to describe and texts to write, corrected by Claude.",
        noun: "writing test",
      },
    },
    noQuestions: "No questions available for this choice.",
    newSet: (n: number) => `New set ready (${n} left today).`,
    onlyFew: (n: number, weak: boolean, part: string) =>
      `Only ${n} ${weak ? "word" : "seen word"}${n === 1 ? "" : "s"}${weak ? " to review" : ""}: part ${part} will have ${n} question${n === 1 ? "" : "s"}.`,
    loadSetFailed: "Could not load the set.",
    format: (label: string, hint: string) => `${label} format — ${hint}`,
    loadFailed: "Could not load the exercises.",
    readingOnly: (label: string) => `Up to HSK 3, reading is only offered in the ${label} format. Switch format at the top right to practise.`,
    noWriting: (level: number, label: string) =>
      `HSK ${level} (${label}) has no writing test: it starts at HSK 2 in the new format and at HSK 3 in the old one.`,
    doAll: (noun: string) => `Take the whole ${noun}`,
    allParts: (n: number) => `${n} questions, all parts in a row, as on exam day.`,
    part2: (n: string, source: string) => ` Part ${n}: ${source}.`,
    start: "Start",
    part: (n: string) => `Part ${n}`,
    questionsRange: (r: string) => (/[-–]/.test(r) ? `Questions ${r}` : `Question ${r}`),
    nQuestions: (n: number) => (n === 1 ? "1 question" : `${n} questions`),
    best: "Best:",
    last: "Last:",
    notReproduced: "Not reproduced",
    extraPart: "Off-exam practice",
    imposedWords: "Given words",
    structuresCount: (n: number, fresh: number) => `${n} structures · ${fresh} never practised`,
    wordsCount: (n: number, setOf: boolean) => `${n} word${n === 1 ? "" : "s"}${setOf ? ` · set of ${n}` : ""}`,
    noWeak: "No “To review” words (score under 0.5) among your words up to this level. Choose “Words already seen”.",
    noSeen: "You have not seen any word up to this level yet: do a few quizzes in Vocabulary first.",
    practise: "Practise",
    structuresNote: "Never-practised structures first, then those missed last time. Claude corrects each sentence.",
    claudeCorrects: "Claude corrects each sentence.",
    claudeWriting: "Claude is writing the set…",
    newClaudeSet: "New set (Claude)",
    inBank: (n: number) => (n === 1 ? "1 question in the bank" : `${n} questions in the bank`),
    extra: "Beyond the exam",
    setsOf10: "Sets of 10 sentences",
    dictation: "Sentence dictation",
    dictationHow:
      "A whole sentence played twice: write it in characters, then see each character corrected, with the pinyin and the translation. Sentences never done come first, then the missed ones.",
    startDictation: "Start a dictation",
    dictationCounts: (n: number, fresh: number) => `${n} sentences at this level · ${fresh} never done`,
  },
  fr: {
    sources: {
      seen: { label: "Mots déjà vus", description: "Un mot au hasard parmi ceux que tu as déjà vus (jusqu'au niveau choisi).", short: "mots déjà vus" },
      weak: { label: "Mots à revoir", description: "Un mot au hasard parmi tes 50 mots « À revoir » au score le plus bas.", short: "mots à revoir" },
      structures: {
        label: "Structures de grammaire",
        description: "Une structure de grammaire du programme (ex. 虽然……，但是……) : écris une phrase qui l'emploie.",
        short: "structures de grammaire",
      },
    },
    sections: {
      listening: {
        title: "Écoute",
        intro: "Les parties de l'épreuve d'écoute du vrai HSK, dans le même ordre et le même format. Chaque enregistrement est lu deux fois jusqu'au HSK 3 et une fois à partir du HSK 4, comme à l'examen.",
        noun: "l'épreuve d'écoute",
      },
      reading: {
        title: "Lecture",
        intro: "Les parties de l'épreuve de compréhension écrite (阅读) du HSK : associer des phrases, compléter avec le bon mot, remettre des phrases dans l'ordre, lire des textes et répondre aux questions ★.",
        noun: "l'épreuve de lecture",
      },
      writing: {
        title: "Écriture HSK",
        intro: "Les parties de l'épreuve d'écriture (书写) du vrai HSK : caractères d'après le pinyin et phrases jusqu'au HSK 3, puis phrases à construire, images à décrire et textes à rédiger, corrigés par Claude.",
        noun: "l'épreuve d'écriture",
      },
    },
    noQuestions: "Aucune question disponible pour ce choix.",
    newSet: (n: number) => `Nouvelle série prête (encore ${n} aujourd'hui).`,
    onlyFew: (n: number, weak: boolean, part: string) =>
      `Seulement ${n} mot${n > 1 ? "s" : ""} ${weak ? "à revoir" : "déjà vu" + (n > 1 ? "s" : "")} : la partie ${part} aura ${n} question${n > 1 ? "s" : ""}.`,
    loadSetFailed: "Impossible de charger la série.",
    format: (label: string, hint: string) => `Format ${label} — ${hint}`,
    loadFailed: "Impossible de charger les exercices.",
    readingOnly: (label: string) => `Jusqu'au HSK 3, la lecture n'est proposée qu'au format ${label}. Change de format en haut à droite pour t'entraîner.`,
    noWriting: (level: number, label: string) =>
      `Le HSK ${level} (${label}) n'a pas d'épreuve d'écriture : elle commence au HSK 2 dans le nouveau format et au HSK 3 dans l'ancien.`,
    doAll: (noun: string) => `Faire toute ${noun}`,
    allParts: (n: number) => `${n} questions, toutes les parties à la suite, comme le jour de l'examen.`,
    part2: (n: string, source: string) => ` Partie ${n} : ${source}.`,
    start: "Commencer",
    part: (n: string) => `Partie ${n}`,
    questionsRange: (r: string) => (/[-–]/.test(r) ? `Questions ${r}` : `Question ${r}`),
    nQuestions: (n: number) => (n === 1 ? "1 question" : `${n} questions`),
    best: "Meilleur :",
    last: "Dernier :",
    notReproduced: "Non reproduite",
    extraPart: "Entraînement hors examen",
    imposedWords: "Mots imposés",
    structuresCount: (n: number, fresh: number) => `${n} structures · ${fresh} jamais travaillée${fresh > 1 ? "s" : ""}`,
    wordsCount: (n: number, setOf: boolean) => `${n} mot${n > 1 ? "s" : ""}${setOf ? ` · série de ${n}` : ""}`,
    noWeak: "Aucun mot « À revoir » (score sous 0,5) dans tes mots jusqu'à ce niveau. Choisis « Mots déjà vus ».",
    noSeen: "Tu n'as encore vu aucun mot jusqu'à ce niveau : fais d'abord quelques quiz dans Compréhension.",
    practise: "S'entraîner",
    structuresNote: "D'abord les structures jamais travaillées, puis celles ratées la dernière fois. Claude corrige chaque phrase.",
    claudeCorrects: "Claude corrige chaque phrase.",
    claudeWriting: "Claude écrit la série…",
    newClaudeSet: "Nouvelle série (Claude)",
    inBank: (n: number) => (n === 1 ? "1 question dans la banque" : `${n} questions dans la banque`),
    extra: "En plus de l'examen",
    setsOf10: "Séries de 10 phrases",
    dictation: "Dictée de phrases",
    dictationHow:
      "Une phrase entière lue deux fois : écris-la en caractères, puis vois chaque caractère corrigé, avec le pinyin et la traduction. Les phrases jamais faites passent d'abord, puis celles ratées.",
    startDictation: "Commencer une dictée",
    dictationCounts: (n: number, fresh: number) => `${n} phrases à ce niveau · ${fresh} jamais faite${fresh > 1 ? "s" : ""}`,
  },
});

const WORD_SOURCES: { value: SentenceWords; icon: typeof History }[] = [
  { value: "seen", icon: History },
  { value: "weak", icon: TriangleAlert },
  { value: "structures", icon: BookOpen },
];

export function PracticePage({ section }: { section: Section }) {
  const { version } = useHskVersion();
  const [level, setLevel] = useExerciseLevel("papers");
  const [active, setActive] = useState<{ set: ExerciseSet; part: string } | null>(null);
  const [words, setWords] = useSentenceWords();
  const t = useT(M);
  const copy = t.sections[section];

  const catalog = useQuery({
    queryKey: ["exercise-catalog", section, level, version],
    queryFn: () => getCatalog(section, level, version),
  });

  const start = useMutation({
    mutationFn: ({ part, fresh }: { part: string; fresh: boolean }) =>
      part === "D"
        ? getDictationSet(level, version)
        : fresh
          ? generateExerciseSet(section, level, part, version)
          : getExerciseSet(section, level, part, version, words),
    retry: 0,
    onSuccess: (set, { part }) => {
      if (set.parts.length === 0) {
        toast.error(t.noQuestions);
        return;
      }
      setActive({ set, part });
      if (set.quota_remaining !== undefined) toast.success(t.newSet(set.quota_remaining));
      const short = set.parts.find((p) => p.word_source && p.word_source !== "structures" && p.items.length < p.count);
      if (short) {
        toast.info(t.onlyFew(short.items.length, short.word_source === "weak", short.part.slice(1)));
      }
    },
    onError: (error) =>
      toast.error(error instanceof ApiError && error.detail ? error.detail : t.loadSetFailed),
  });

  if (active) {
    return (
      <ExerciseRunner
        key={active.set.parts.map((p) => p.items.map((i) => i.id).join()).join("|")}
        set={active.set}
        onExit={() => setActive(null)}
        onRestart={() => start.mutate({ part: active.part, fresh: false })}
      />
    );
  }

  const parts = catalog.data?.parts ?? [];
  // Practice parts that are not in the exam (`extra`) stay out of the full paper.
  const playable = parts.filter(
    (p) => !p.extra && p.type !== "unavailable" && (p.word_counts ? p.word_counts[words] > 0 : p.available > 0)
  );
  const wordsPart = playable.find((p) => p.word_counts);
  const totalQuestions = playable.reduce((n, p) => n + p.count, 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{copy.title}</h1>
          <p className="mt-1 text-muted-foreground">{copy.intro}</p>
        </div>
        <HskVersionToggle />
      </div>

      <LevelPicker level={level} topic="papers" onChange={setLevel} />
      <p className="-mt-3 text-sm text-muted-foreground">
        {t.format(VERSION_INFO[version].label, VERSION_INFO[version].hint)}
      </p>

      {catalog.isLoading ? (
        <div className="grid gap-4">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-28 w-full" />
        </div>
      ) : catalog.isError ? (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">{t.loadFailed}</CardContent>
        </Card>
      ) : parts.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">
            {section === "reading" ? (
              t.readingOnly(VERSION_INFO["3.0"].label)
            ) : (
              t.noWriting(level, VERSION_INFO[version].label)
            )}
          </CardContent>
        </Card>
      ) : (
        <>
          {playable.length > 1 && (
            <Card className="border-primary/40">
              <CardHeader className="flex-row flex-wrap items-center justify-between gap-4">
                <div className="flex flex-col gap-1.5">
                  <CardTitle>{t.doAll(copy.noun)}</CardTitle>
                  <CardDescription>
                    {t.allParts(totalQuestions)}
                    {wordsPart && t.part2(wordsPart.part.replace(/\D/g, ""), t.sources[words].short)}
                  </CardDescription>
                </div>
                <Button onClick={() => start.mutate({ part: "all", fresh: false })} disabled={start.isPending}>
                  {start.isPending && start.variables?.part === "all" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                  {t.start}
                </Button>
              </CardHeader>
            </Card>
          )}
          <div className="grid gap-4">
            {parts.map((part) => (
              <PartCard
                key={part.part}
                part={part}
                busy={start.isPending ? start.variables : undefined}
                onStart={(fresh) => start.mutate({ part: part.part, fresh })}
                words={words}
                onWords={setWords}
              />
            ))}
          </div>
          {catalog.data?.dictation && (
            <DictationCard
              info={catalog.data.dictation}
              busy={start.isPending}
              loading={start.isPending && start.variables?.part === "D"}
              onStart={() => start.mutate({ part: "D", fresh: false })}
            />
          )}
        </>
      )}
    </div>
  );
}

function PartCard({
  part,
  busy,
  onStart,
  words,
  onWords,
}: {
  part: CatalogPart;
  busy?: { part: string; fresh: boolean };
  onStart: (fresh: boolean) => void;
  words: SentenceWords;
  onWords: (w: SentenceWords) => void;
}) {
  const t = useT(M);
  const unavailable = part.type === "unavailable";
  const counts = part.word_counts;
  const loading = (fresh: boolean) => busy?.part === part.part && busy.fresh === fresh;
  return (
    <Card>
      <CardHeader className="gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{t.part(part.part.slice(1))}</span>
          {part.extra ? (
            <span className="rounded bg-muted px-1.5 py-0.5 text-xs">{t.extraPart}</span>
          ) : (
            <span>{t.questionsRange(part.numbers.replace("-", "–"))}</span>
          )}
          <span>{t.nQuestions(part.count)}</span>
          {part.best && (
            <span className="inline-flex items-center gap-1">
              <Trophy className="h-3.5 w-3.5" />
              {t.best} {part.best.score}/{part.best.total}
            </span>
          )}
          {part.last && (
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {t.last} {part.last.score}/{part.last.total}
            </span>
          )}
        </div>
        <CardTitle className="text-lg">{part.title}</CardTitle>
        <CardDescription>{part.how}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center gap-2">
        {unavailable ? (
          <p className="inline-flex items-center gap-2 text-sm text-muted-foreground">
            <Ban className="h-4 w-4" /> {t.notReproduced}
          </p>
        ) : counts ? (
          <div className="flex w-full flex-col gap-3">
            <div role="radiogroup" aria-label={t.imposedWords} className="grid gap-2 sm:grid-cols-3">
              {WORD_SOURCES.map((s) => {
                const Icon = s.icon;
                const n = counts[s.value];
                return (
                  <button
                    key={s.value}
                    type="button"
                    role="radio"
                    aria-checked={words === s.value}
                    onClick={() => onWords(s.value)}
                    className={cn(
                      "rounded-lg border-2 p-3 text-left transition-colors",
                      words === s.value ? "border-primary bg-accent/50" : "border-border hover:border-primary/50"
                    )}
                  >
                    <span className="flex items-center gap-2 font-semibold">
                      <Icon className="h-4 w-4 text-primary" />
                      {t.sources[s.value].label}
                    </span>
                    <span className="mt-1 block text-sm text-muted-foreground">{t.sources[s.value].description}</span>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {s.value === "structures"
                        ? t.structuresCount(n, counts.structures_new ?? n)
                        : t.wordsCount(n, s.value === "weak" && n > 0 && n < part.count)}
                    </span>
                  </button>
                );
              })}
            </div>
            {counts[words] === 0 && (
              <p className="text-sm text-destructive">
                {words === "weak"
                  ? t.noWeak
                  : t.noSeen}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <Button onClick={() => onStart(false)} disabled={!!busy || counts[words] === 0}>
                {loading(false) ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                {t.practise}
              </Button>
              <span className="text-xs text-muted-foreground">
                {words === "structures"
                  ? t.structuresNote
                  : t.claudeCorrects}
              </span>
            </div>
          </div>
        ) : (
          <>
            <Button onClick={() => onStart(false)} disabled={!!busy || part.available === 0}>
              {loading(false) ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
              {t.practise}
            </Button>
            <Button variant="outline" onClick={() => onStart(true)} disabled={!!busy}>
              {loading(true) ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {loading(true) ? t.claudeWriting : t.newClaudeSet}
            </Button>
            <span className="text-xs text-muted-foreground">{t.inBank(part.available)}</span>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function DictationCard({
  info,
  busy,
  loading,
  onStart,
}: {
  info: DictationSummary;
  busy: boolean;
  loading: boolean;
  onStart: () => void;
}) {
  const t = useT(M);
  return (
    <Card className="border-dashed">
      <CardHeader className="gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{t.extra}</span>
          <span>{t.setsOf10}</span>
          {info.best && (
            <span className="inline-flex items-center gap-1">
              <Trophy className="h-3.5 w-3.5" />
              {t.best} {info.best.score}/{info.best.total}
            </span>
          )}
          {info.last && (
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {t.last} {info.last.score}/{info.last.total}
            </span>
          )}
        </div>
        <CardTitle className="flex items-center gap-2 text-lg">
          <PenLine className="h-5 w-5 text-primary" />
          {t.dictation}
        </CardTitle>
        <CardDescription>
          {t.dictationHow}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center gap-2">
        <Button onClick={onStart} disabled={busy || info.available === 0}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
          {t.startDictation}
        </Button>
        <span className="text-xs text-muted-foreground">
          {t.dictationCounts(info.available, info.new)}
        </span>
      </CardContent>
    </Card>
  );
}

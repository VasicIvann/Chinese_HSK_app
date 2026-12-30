"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpenCheck, Check, ChevronDown, Search, Shuffle, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { LevelPicker, useExerciseLevel } from "@/components/exercises/level-picker";
import { TextChoices } from "@/components/exercises/choices";
import { ZhText } from "@/components/exercises/zh-text";
import { HskVersionToggle } from "@/components/hsk-version-toggle";
import { ListenButton } from "@/components/listen-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { getGrammar, postExerciseResult, type ExerciseLevel, type GrammarPoint, type GrammarQuiz } from "@/lib/api/exercises";
import { useHskVersion } from "@/lib/hsk-version";
import { messages, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const M = messages({
  en: {
    /** Names of the official headings (语法项目). */
    items: {
      语素: "Prefixes and suffixes",
      词类: "Word classes",
      短语: "Phrases",
      固定格式: "Set patterns",
      句子成分: "Sentence elements",
      句子的类型: "Sentence types",
      动作的态: "Aspects of the action",
      特殊表达法: "Special expressions",
      强调的方法: "Emphasis",
      提问的方法: "Asking questions",
      口语格式: "Spoken patterns",
      句群: "Linking sentences",
    } as Record<string, string>,
    title: "Grammar",
    intro:
      "The official grammar points of the level (语法等级大纲 of the HSK syllabus), explained in English, with examples and a mini-quiz for each.",
    old: "The old HSK 2.0 has no official grammar list per level: here is the 3.0 syllabus list, which covers the same basic structures.",
    loadFailed: "Could not load the grammar.",
    passed: "Points passed (quiz without a mistake)",
    mixed: "Mixed quiz (10 questions)",
    filters: { all: "All", todo: "Not done yet", review: "To review" },
    search: "Search (把, comparison…)",
    noMatch: "No point matches.",
    ok: "Passed",
    review: "To review",
    syllabus: "Syllabus:",
    examples: "Examples",
    check: "Check you understood",
    mixedQuiz: "Mixed quiz",
    quit: "Quit",
    backToPoints: "Back to the points",
    seeScore: "See my score",
    next: "Next question",
  },
  fr: {
    items: {
      语素: "Préfixes et suffixes",
      词类: "Catégories de mots",
      短语: "Groupes de mots",
      固定格式: "Structures figées",
      句子成分: "Fonctions dans la phrase",
      句子的类型: "Types de phrases",
      动作的态: "Aspects de l'action",
      特殊表达法: "Expressions particulières",
      强调的方法: "Mettre en relief",
      提问的方法: "Poser des questions",
      口语格式: "Tournures de l'oral",
      句群: "Enchaîner les phrases",
    } as Record<string, string>,
    title: "Grammaire",
    intro:
      "Les points de grammaire officiels du niveau (语法等级大纲 du syllabus HSK), expliqués en français, avec des exemples et un mini-quiz pour chacun.",
    old: "L'ancien HSK 2.0 n'a pas de liste de grammaire officielle par niveau : voici celle du syllabus 3.0, qui couvre les mêmes structures de base.",
    loadFailed: "Impossible de charger la grammaire.",
    passed: "Points réussis (quiz sans faute)",
    mixed: "Quiz mélangé (10 questions)",
    filters: { all: "Tous", todo: "Pas encore faits", review: "À revoir" },
    search: "Chercher (把, comparaison…)",
    noMatch: "Aucun point ne correspond.",
    ok: "Réussi",
    review: "À revoir",
    syllabus: "Syllabus :",
    examples: "Exemples",
    check: "Vérifie que tu as compris",
    mixedQuiz: "Quiz mélangé",
    quit: "Quitter",
    backToPoints: "Retour aux points",
    seeScore: "Voir mon score",
    next: "Question suivante",
  },
});

type Filter = "all" | "todo" | "review";

const isDone = (p: GrammarPoint) => !!p.last && p.last.score === p.last.total;

export function GrammarPage() {
  const { version } = useHskVersion();
  const [level, setLevel] = useExerciseLevel("grammar");
  const t = useT(M);
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [mixed, setMixed] = useState<{ point: GrammarPoint; quiz: GrammarQuiz; index: number }[] | null>(null);

  const query = useQuery({ queryKey: ["grammar", level, version], queryFn: () => getGrammar(level, version) });
  const points = useMemo(() => query.data?.points ?? [], [query.data]);
  const done = points.filter(isDone).length;

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return points.filter((p) => {
      if (filter === "todo" && p.last) return false;
      if (filter === "review" && (!p.last || isDone(p))) return false;
      if (!term) return true;
      return [p.title, p.content, p.detail, p.category, p.code].some((v) => v.toLowerCase().includes(term));
    });
  }, [points, filter, search]);

  const groups = useMemo(() => {
    const out: { item: string; points: GrammarPoint[] }[] = [];
    for (const p of visible) {
      const last = out[out.length - 1];
      if (last && last.item === p.item) last.points.push(p);
      else out.push({ item: p.item, points: [p] });
    }
    return out;
  }, [visible]);

  const startMixed = () => {
    const pool = points.flatMap((point) => point.quiz.map((quiz, index) => ({ point, quiz, index })));
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    setMixed(pool.slice(0, 10));
  };

  if (mixed) return <MixedQuiz level={level} questions={mixed} onExit={() => setMixed(null)} />;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{t.title}</h1>
          <p className="mt-1 text-muted-foreground">{t.intro}</p>
        </div>
        <HskVersionToggle />
      </div>
      <LevelPicker level={level} topic="grammar" onChange={setLevel} />
      {version === "2.0" && (
        <p className="-mt-3 text-sm text-muted-foreground">
          {t.old}
        </p>
      )}

      {query.isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : query.isError ? (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">{t.loadFailed}</CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-6">
              <div>
                <p className="text-sm text-muted-foreground">{t.passed}</p>
                <p className="text-2xl font-semibold">
                  {done} <span className="text-base text-muted-foreground">/ {points.length}</span>
                </p>
              </div>
              <div className="h-2 min-w-40 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden>
                <div className="h-full bg-primary" style={{ width: `${points.length ? (done / points.length) * 100 : 0}%` }} />
              </div>
              <Button onClick={startMixed} disabled={points.length === 0}>
                <Shuffle className="h-4 w-4" />
                {t.mixed}
              </Button>
            </CardContent>
          </Card>

          <div className="flex flex-wrap items-center gap-2">
            {(["all", "todo", "review"] as Filter[]).map((value) => (
              <Button key={value} size="sm" variant={filter === value ? "default" : "outline"} onClick={() => setFilter(value)}>
                {t.filters[value]}
              </Button>
            ))}
            <div className="relative ml-auto w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t.search} className="pl-9" />
            </div>
          </div>

          {groups.length === 0 && <p className="text-center text-sm text-muted-foreground">{t.noMatch}</p>}
          {groups.map((group, gi) => (
            <section key={`${group.item}-${gi}`} className="flex flex-col gap-2">
              <h2 className="flex items-baseline gap-2 text-lg font-semibold">
                {t.items[group.item] ?? group.item}
                <span className="hanzi text-sm font-normal text-muted-foreground">{group.item}</span>
              </h2>
              {group.points.map((point) => (
                <PointCard key={point.id} point={point} level={level} />
              ))}
            </section>
          ))}
        </>
      )}
    </div>
  );
}

function PointCard({ point, level }: { point: GrammarPoint; level: ExerciseLevel }) {
  const t = useT(M);
  // Arriving from the weak points (?point=1-01): that one is open.
  const [asked] = useState(() => typeof window !== "undefined" && new URLSearchParams(window.location.search).get("point") === point.id);
  const [open, setOpen] = useState(asked);
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (asked) card.current?.scrollIntoView?.({ block: "start" });
  }, [asked]);
  const [showPinyin, setShowPinyin] = useState(level < 3);
  const status = !point.last ? null : isDone(point) ? "ok" : "ko";
  return (
    <Card ref={card} className={cn("scroll-mt-20", open && "border-primary/40")}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-start gap-3 p-4 text-left"
      >
        <span className="mt-0.5 shrink-0 rounded bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground">{point.code}</span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="font-medium">{point.title}</span>
          <span className="hanzi truncate text-sm text-muted-foreground">
            {[point.category, point.detail].filter(Boolean).join(" · ")}
            {point.content ? ` — ${point.content}` : ""}
          </span>
        </span>
        {status === "ok" && <Check className="mt-1 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-label={t.ok} />}
        {status === "ko" && <X className="mt-1 h-4 w-4 shrink-0 text-primary" aria-label={t.review} />}
        <ChevronDown className={cn("mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <CardContent className="flex flex-col gap-4 border-t border-border pt-4">
          <p className="hanzi text-sm text-muted-foreground">
            {t.syllabus} {point.content || point.detail}
          </p>
          <p className="whitespace-pre-line leading-relaxed">{point.explanation}</p>
          {point.pattern && (
            <pre className="hanzi whitespace-pre-wrap rounded-md bg-muted px-3 py-2 text-sm">{point.pattern}</pre>
          )}
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">{t.examples}</p>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
              <input type="checkbox" className="h-4 w-4" checked={showPinyin} onChange={(e) => setShowPinyin(e.target.checked)} />
              Pinyin
            </label>
          </div>
          <ul className="flex flex-col gap-2">
            {point.examples.map((ex, i) => (
              <li key={i} className="flex items-start justify-between gap-2 rounded-lg border border-border p-3">
                <div>
                  <ZhText text={ex.zh} showPinyin={showPinyin} className="text-lg" />
                  <p className="text-sm italic text-muted-foreground">{ex.fr}</p>
                </div>
                <ListenButton text={ex.zh} />
              </li>
            ))}
          </ul>
          <PointQuiz point={point} level={level} showPinyin={showPinyin} />
        </CardContent>
      )}
    </Card>
  );
}

function PointQuiz({ point, level, showPinyin }: { point: GrammarPoint; level: ExerciseLevel; showPinyin: boolean }) {
  const queryClient = useQueryClient();
  const t = useT(M);
  const [given, setGiven] = useState<Record<number, number>>({});
  const save = useMutation({
    mutationFn: (answers: { id: string; correct: boolean }[]) =>
      postExerciseResult({ section: "grammar", level, part: point.id, answers }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["grammar"] }),
  });

  const pick = (qi: number, i: number) => {
    const next = { ...given, [qi]: i };
    setGiven(next);
    if (Object.keys(next).length === point.quiz.length) {
      save.mutate(point.quiz.map((q, k) => ({ id: `${point.id}#${k}`, correct: next[k] === q.answer })));
    }
  };

  return (
    <div className="flex flex-col gap-3 rounded-lg bg-muted/40 p-4">
      <p className="flex items-center gap-2 text-sm font-medium">
        <BookOpenCheck className="h-4 w-4 text-primary" /> {t.check}
      </p>
      {point.quiz.map((q, qi) => (
        <QuizQuestion key={qi} quiz={q} given={given[qi] ?? null} onPick={(i) => pick(qi, i)} showPinyin={showPinyin} />
      ))}
    </div>
  );
}

function QuizQuestion({
  quiz,
  given,
  onPick,
  showPinyin,
}: {
  quiz: GrammarQuiz;
  given: number | null;
  onPick: (i: number) => void;
  showPinyin: boolean;
}) {
  return (
    <div className="flex flex-col gap-2">
      <ZhText text={quiz.q} showPinyin={showPinyin} className="text-lg" />
      <TextChoices options={quiz.options} state={{ given, answer: quiz.answer }} onPick={onPick} showPinyin={showPinyin} />
      {given !== null && (
        <p className={cn("text-sm", given === quiz.answer ? "text-emerald-700 dark:text-emerald-300" : "text-destructive")}>
          {given === quiz.answer ? "✓ " : "✗ "}
          <span className="text-foreground">{quiz.why}</span>
        </p>
      )}
    </div>
  );
}

function MixedQuiz({
  level,
  questions,
  onExit,
}: {
  level: ExerciseLevel;
  questions: { point: GrammarPoint; quiz: GrammarQuiz; index: number }[];
  onExit: () => void;
}) {
  const queryClient = useQueryClient();
  const t = useT(M);
  const [index, setIndex] = useState(0);
  const [given, setGiven] = useState<Record<number, number>>({});
  const [showPinyin, setShowPinyin] = useState(level < 3);
  const save = useMutation({
    mutationFn: async () => {
      // Results per point, so the list shows which points to review.
      const byPoint = new Map<string, { id: string; correct: boolean }[]>();
      questions.forEach((q, i) => {
        const list = byPoint.get(q.point.id) ?? [];
        list.push({ id: `${q.point.id}#${q.index}`, correct: given[i] === q.quiz.answer });
        byPoint.set(q.point.id, list);
      });
      await Promise.all(
        [...byPoint].map(([part, answers]) => postExerciseResult({ section: "grammar", level, part, answers }))
      );
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["grammar"] }),
  });
  const done = index >= questions.length;
  const score = questions.filter((q, i) => given[i] === q.quiz.answer).length;
  const current = questions[index];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium">
          {t.mixedQuiz} · HSK {level} {done ? "" : `· ${index + 1} / ${questions.length}`}
        </p>
        <div className="flex items-center gap-2">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
            <input type="checkbox" className="h-4 w-4" checked={showPinyin} onChange={(e) => setShowPinyin(e.target.checked)} />
            Pinyin
          </label>
          <Button variant="ghost" size="sm" onClick={onExit}>
            {t.quit}
          </Button>
        </div>
      </div>
      {done ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-8 text-center">
            <p className="text-5xl font-semibold">
              {score}
              <span className="text-2xl text-muted-foreground"> / {questions.length}</span>
            </p>
            <ul className="flex flex-col gap-1 text-sm">
              {questions.map((q, i) => (
                <li key={i} className={given[i] === q.quiz.answer ? "text-muted-foreground" : "text-destructive"}>
                  {given[i] === q.quiz.answer ? "✓" : "✗"} {q.point.code} · {q.point.title}
                </li>
              ))}
            </ul>
            <Button variant="outline" onClick={onExit}>
              {t.backToPoints}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="flex flex-col gap-4 pt-6">
            <p className="text-xs text-muted-foreground">
              {current.point.code} · {current.point.title}
            </p>
            <QuizQuestion
              key={index}
              quiz={current.quiz}
              given={given[index] ?? null}
              onPick={(i) => setGiven((g) => ({ ...g, [index]: i }))}
              showPinyin={showPinyin}
            />
            {given[index] !== undefined && (
              <Button
                onClick={() => {
                  if (index + 1 === questions.length) save.mutate();
                  setIndex(index + 1);
                }}
              >
                {index + 1 === questions.length ? t.seeScore : t.next}
              </Button>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

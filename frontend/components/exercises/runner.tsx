"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Check, Loader2, RotateCcw, SkipForward, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { isEditableTarget } from "@/components/exercises/choices";
import { QuestionView, type QuestionResult } from "@/components/exercises/questions";
import { MissedQuestions } from "@/components/exercises/missed";
import { ReportButton } from "@/components/exercises/report-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SessionStamp, ShareSession } from "@/components/progress/session-end";
import { SessionXp, useXpBaseline } from "@/components/progress/session-xp";
import { ApiError } from "@/lib/api/client";
import {
  orderQuestions,
  postExerciseResult,
  skipSentenceItem,
  type ExerciseItem,
  type ExerciseLevel,
  type ExerciseSet,
  type PartInfo,
} from "@/lib/api/exercises";
import { messages, useT } from "@/lib/i18n";
import { useQuietNotices } from "@/lib/quiet";
import { cn } from "@/lib/utils";

const M = messages({
  en: {
    /** Name of the paper section a part belongs to, from its key (L1, R2, W1, D). */
    sections: { L: "Listening", R: "Reading", W: "Writing", D: "Dictation" },
    part: (n: string) => `part ${n}`,
    question: "question",
    cantChange: "Could not change.",
    noQuestions: "No questions for this part yet. Try “New set”.",
    back: "Back",
    quit: "Quit",
    skipStructureTitle: "You already know how to use it: it moves to last priority, without counting in the score.",
    skipWordTitle: "Another word instead, without counting in the score.",
    skipStructure: "Skip: I know it, another structure",
    skipWord: "Skip: another word",
    next: "Next question",
    seeScore: "See my score",
    generated: " · question written by Claude",
    yourScore: "Your score",
    above: "· above the 60 % to aim for in the exam",
    aim: "· aim for at least 60 %",
    saving: "Saving…",
    saved: "Score saved.",
    details: "Answer details",
    questionN: (n: number) => `Question ${n}`,
    newSet: "New set",
    backToParts: "Back to the parts",
  },
  fr: {
    sections: { L: "Écoute", R: "Lecture", W: "Écriture", D: "Dictée" },
    part: (n: string) => `partie ${n}`,
    question: "question",
    cantChange: "Impossible de changer.",
    noQuestions: "Pas encore de questions pour cette partie. Essaie « Nouvelle série ».",
    back: "Retour",
    quit: "Quitter",
    skipStructureTitle: "Tu sais déjà l'utiliser : elle passe en dernière priorité, sans compter dans le score.",
    skipWordTitle: "Un autre mot à la place, sans compter dans le score.",
    skipStructure: "Passer : je connais, autre structure",
    skipWord: "Passer : autre mot",
    next: "Question suivante",
    seeScore: "Voir mon score",
    generated: " · question générée par Claude",
    yourScore: "Ton score",
    above: "· au-dessus des 60 % qu'il faut viser à l'examen",
    aim: "· vise au moins 60 %",
    saving: "Enregistrement…",
    saved: "Score enregistré.",
    details: "Détail des réponses",
    questionN: (n: number) => `Question ${n}`,
    newSet: "Nouvelle série",
    backToParts: "Retour aux parties",
  },
});

function partLabel(part: PartInfo, t: typeof M.en): string {
  if (part.part === "D") return t.sections.D;
  const section = t.sections[part.part[0] as keyof typeof t.sections] ?? "";
  return `${section} · ${t.part(part.part.slice(1))}`;
}

type Question = {
  key: string; // answer id sent to the API (group questions: "<group id>#<n>")
  partIndex: number;
  number: number; // question number on the paper
  item: ExerciseItem;
  sub?: number;
};

export function flattenSet(set: ExerciseSet): Question[] {
  const questions: Question[] = [];
  set.parts.forEach((part, partIndex) => {
    let number = Number(part.numbers.split("-")[0]) || 1;
    for (const item of part.items) {
      if (item.type === "order" && orderQuestions(item) > 1) {
        // Five paragraphs: answered at once, scored one question per position.
        item.segments.forEach((_, sub) => questions.push({ key: `${item.id}#${sub}`, partIndex, number: number++, item, sub }));
      } else if ("items" in item && Array.isArray(item.items)) {
        // Several questions sharing one set of options (or one text): one key each.
        item.items.forEach((_, sub) => questions.push({ key: `${item.id}#${sub}`, partIndex, number: number++, item, sub }));
      } else {
        questions.push({ key: item.id, partIndex, number: number++, item });
      }
    }
  });
  return questions;
}

/** Runs a practice set question by question, then shows and saves the score. */
export function ExerciseRunner({
  set: initialSet,
  onExit,
  onRestart,
}: {
  set: ExerciseSet;
  onExit: () => void;
  onRestart?: () => void;
}) {
  const queryClient = useQueryClient();
  const t = useT(M);
  // Local copy: a skipped word / structure is replaced in place.
  const [set, setSet] = useState(initialSet);
  const [skipped, setSkipped] = useState<string[]>([]);
  const questions = useMemo(() => flattenSet(set), [set]);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<Record<string, QuestionResult>>({});
  const [pinyinOverride, setPinyinOverride] = useState<boolean | null>(null);
  const [finished, setFinished] = useState(false);
  const xpBaseline = useXpBaseline(true);
  useQuietNotices(!finished);

  const save = useMutation({
    mutationFn: async () => {
      // One result per part, so each part of the catalog shows its own score.
      await Promise.all(
        set.parts.map((part, partIndex) => {
          const answers = questions
            .filter((q) => q.partIndex === partIndex && results[q.key])
            .map((q) => ({ id: q.key, correct: results[q.key].correct }));
          return answers.length
            ? postExerciseResult({
                section: set.section,
                version: set.version,
                level: set.level as ExerciseLevel,
                part: part.part,
                answers,
              })
            : Promise.resolve(null);
        })
      );
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["exercise-catalog"] }),
  });

  const skip = useMutation({
    mutationFn: (item: ExerciseItem & { type: "make_sentence" }) =>
      skipSentenceItem({
        version: set.version,
        level: set.level as ExerciseLevel,
        words: item.source!,
        skipped: item.id,
        exclude: [...skipped, ...set.parts.flatMap((p) => p.items.map((i) => i.id))],
      }),
    retry: 0,
    onSuccess: ({ item: next }, old) => {
      setSkipped((s) => [...s, old.id]);
      setSet((s) => ({
        ...s,
        parts: s.parts.map((p) => ({ ...p, items: p.items.map((i) => (i.id === old.id ? next : i)) })),
      }));
    },
    onError: (error) => toast.error(error instanceof ApiError && error.detail ? error.detail : t.cantChange),
  });
  const current = questions[index] as Question | undefined;
  const currentResult = current ? results[current.key] : undefined;
  let upcoming = index + 1;
  while (upcoming < questions.length && results[questions[upcoming].key]) upcoming++;

  // Enter validates the step: once a question is answered it moves to the next
  // one (or to the score). Not while typing, and not when a button/link has
  // focus (Enter already activates it natively, which would advance twice).
  useEffect(() => {
    if (!currentResult || finished) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key !== "Enter" || event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
      if (isEditableTarget(event.target)) return;
      if (event.target instanceof HTMLElement && event.target.closest("button, a")) return;
      event.preventDefault();
      if (upcoming < questions.length) setIndex(upcoming);
      else {
        setFinished(true);
        save.mutate();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
    // save.mutate is stable; upcoming/questions.length capture the next step.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentResult, finished, upcoming, questions.length]);

  if (questions.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-10 text-center">
          <p className="text-muted-foreground">{t.noQuestions}</p>
          <Button variant="outline" onClick={onExit}>
            {t.back}
          </Button>
        </CardContent>
      </Card>
    );
  }

  const question = questions[index];
  const part: PartInfo = set.parts[question.partIndex];
  const showPinyin = pinyinOverride ?? part.pinyin;
  const result = results[question.key];
  const answeredCount = Object.keys(results).length;
  // Questions answered together (an order of paragraphs) are skipped over.
  let nextIndex = index + 1;
  while (nextIndex < questions.length && results[questions[nextIndex].key]) nextIndex++;

  const finish = () => {
    setFinished(true);
    save.mutate();
  };

  const skippable =
    question.item.type === "make_sentence" && !!question.item.source && !result ? question.item : null;

  if (finished) {
    return <Summary
        set={set}
        questions={questions}
        results={results}
        onExit={onExit}
        onRestart={onRestart}
        saving={save.isPending}
        xpBaseline={xpBaseline}
      />;
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium">
            {partLabel(part, t)} · {t.question} {question.number}
          </p>
          <p className="text-sm text-muted-foreground">{part.title}</p>
        </div>
        <div className="flex items-center gap-2">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[var(--primary)]"
              checked={showPinyin}
              onChange={(e) => setPinyinOverride(e.target.checked)}
            />
            Pinyin
          </label>
          <Button variant="ghost" size="sm" onClick={onExit}>
            {t.quit}
          </Button>
        </div>
      </div>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
        <div className="h-full bg-primary transition-all" style={{ width: `${(answeredCount / questions.length) * 100}%` }} />
      </div>

      <QuestionView
        key={question.key}
        item={question.item}
        sub={question.sub}
        level={set.level as ExerciseLevel}
        showPinyin={showPinyin}
        result={result}
        onAnswer={(r) => setResults((all) => ({ ...all, [question.key]: r }))}
        onAnswerAll={(rs) =>
          setResults((all) => {
            const next = { ...all };
            rs.forEach((r, sub) => (next[`${question.item.id}#${sub}`] = r));
            return next;
          })
        }
      />

      <ReportButton key={`report-${question.key}`} itemId={question.key} section={set.section} />

      {skippable && (
        <Button
          variant="ghost"
          size="sm"
          className="self-center text-muted-foreground"
          onClick={() => skip.mutate(skippable)}
          disabled={skip.isPending}
          title={
            skippable.kind === "structure"
              ? t.skipStructureTitle
              : t.skipWordTitle
          }
        >
          {skip.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <SkipForward className="h-4 w-4" />}
          {skippable.kind === "structure" ? t.skipStructure : t.skipWord}
        </Button>
      )}

      {result && (
        <Button size="lg" onClick={() => (nextIndex < questions.length ? setIndex(nextIndex) : finish())} autoFocus>
          {nextIndex < questions.length ? t.next : t.seeScore}
          <ArrowRight className="h-4 w-4" />
        </Button>
      )}
      <p className="text-center text-xs text-muted-foreground">
        {index + 1} / {questions.length}
        {question.item.generated ? t.generated : ""}
      </p>
    </div>
  );
}

function Summary({
  set,
  questions,
  results,
  onExit,
  onRestart,
  saving,
  xpBaseline,
}: {
  set: ExerciseSet;
  questions: Question[];
  results: Record<string, QuestionResult>;
  onExit: () => void;
  onRestart?: () => void;
  saving: boolean;
  xpBaseline: number | null;
}) {
  const t = useT(M);
  const score = questions.filter((q) => results[q.key]?.correct).length;
  const pct = Math.round((score / questions.length) * 100);
  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardContent className="flex flex-col items-center gap-2 py-8 text-center">
          <SessionStamp right={score} total={questions.length} />
          <p className="text-sm text-muted-foreground">{t.yourScore}</p>
          <p className="text-5xl font-semibold">
            {score}
            <span className="text-2xl text-muted-foreground"> / {questions.length}</span>
          </p>
          <p className={cn("text-sm font-medium", pct >= 60 ? "text-emerald-600 dark:text-emerald-400" : "text-primary")}>
            {pct} % {pct >= 60 ? t.above : t.aim}
          </p>
          <p className="text-xs text-muted-foreground">{saving ? t.saving : t.saved}</p>
          <SessionXp baseline={xpBaseline} pending={saving} className="mt-2" />
        </CardContent>
      </Card>

      {set.parts.length > 1 && (
        <div className="grid gap-2 sm:grid-cols-2">
          {set.parts.map((part, partIndex) => {
            const qs = questions.filter((q) => q.partIndex === partIndex);
            const ok = qs.filter((q) => results[q.key]?.correct).length;
            return (
              <div key={part.part} className="flex items-center justify-between rounded-lg border border-border px-4 py-3 text-sm">
                <span>
                  {partLabel(part, t)} · {part.title}
                </span>
                <span className="font-medium">
                  {ok} / {qs.length}
                </span>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap gap-1.5" aria-label={t.details}>
        {questions.map((q) => (
          <span
            key={q.key}
            title={t.questionN(q.number)}
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-md text-xs font-medium",
              results[q.key]?.correct ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-destructive/15 text-destructive"
            )}
          >
            {results[q.key]?.correct ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
          </span>
        ))}
      </div>

      <MissedQuestions
        missed={questions
          .filter((q) => results[q.key] && !results[q.key].correct)
          .map((q) => ({ key: q.key, number: q.number, item: q.item, sub: q.sub, result: results[q.key] }))}
      />

      <div className="flex flex-wrap gap-2">
        {onRestart && (
          <Button onClick={onRestart}>
            <RotateCcw className="h-4 w-4" />
            {t.newSet}
          </Button>
        )}
        <Button variant="outline" onClick={onExit}>
          {t.backToParts}
        </Button>
        <ShareSession kind={set.section} right={score} total={questions.length} />
      </div>
    </div>
  );
}

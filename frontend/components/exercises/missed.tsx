"use client";

import { useMutation } from "@tanstack/react-query";
import { Check, Loader2, Plus, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/client";
import { postAddByHanzi } from "@/lib/api/endpoints";
import type { ExerciseItem } from "@/lib/api/exercises";
import { messages, useT } from "@/lib/i18n";
import type { QuestionResult } from "@/components/exercises/questions";

const M = messages({
  en: {
    title: "Questions to review",
    none: "No missed questions — well done!",
    questionN: (n: number) => `Question ${n}`,
    yourAnswer: "Your answer:",
    correctAnswer: "Correct answer:",
    true: "True",
    false: "False",
    addToSrs: (word: string) => `Add ${word} to spaced repetition`,
    added: "Added to spaced repetition",
    addFailed: "Could not add this word.",
  },
  fr: {
    title: "Questions à revoir",
    none: "Aucune question ratée — bravo !",
    questionN: (n: number) => `Question ${n}`,
    yourAnswer: "Ta réponse :",
    correctAnswer: "Bonne réponse :",
    true: "Vrai",
    false: "Faux",
    addToSrs: (word: string) => `Ajouter ${word} à la répétition espacée`,
    added: "Ajouté à la répétition espacée",
    addFailed: "Impossible d'ajouter ce mot.",
  },
});

export type AnswerInfo = {
  /** The correct answer as text (empty for true/false, see `judge`). */
  correct: string;
  /** True/false answer, translated by the component. */
  judge?: boolean;
  /** The word to add to spaced repetition, when the answer is a single word. */
  word?: string;
};

/** A short run of hanzi only: plausibly one vocabulary word. */
export function isWordLike(text: string): boolean {
  return /^[一-鿿]{1,4}$/.test(text.trim());
}

/** The correct answer of one (sub-)question, whatever its type. */
export function correctAnswer(item: ExerciseItem, sub = 0): AnswerInfo {
  switch (item.type) {
    case "pic_choice":
    case "pic_answer":
      return { correct: item.options[item.answer] };
    case "pic_judge":
    case "passage_judge":
      return { correct: "", judge: item.answer };
    case "pic_match":
      return { correct: item.options[item.items[sub].answer] };
    case "word_match": {
      const correct = item.options[item.items[sub].answer];
      return { correct, word: isWordLike(correct) ? correct : undefined };
    }
    case "short_mcq":
    case "long_mcq":
    case "passage_mcq":
    case "read_mcq":
      return { correct: item.options[item.answer] };
    case "passage_group": {
      const q = item.items[sub];
      return { correct: q.options[q.answer] };
    }
    case "char_pinyin":
      return { correct: `${item.before}${item.answer}${item.after}`, word: item.answer };
    case "reorder":
      return { correct: item.answers[0] };
    case "make_sentence":
      return {
        correct: item.reference ?? item.word,
        word: item.kind === "structure" ? undefined : item.word,
      };
    case "pic_sentence":
      return { correct: item.reference, word: item.word };
    case "essay":
      return { correct: item.prompt };
    case "dictation":
      return { correct: item.text };
    case "read_pic_match":
    case "read_match":
      return { correct: item.options[item.items[sub].answer] };
    case "word_fill": {
      const correct = item.options[item.items[sub].answer];
      return { correct, word: isWordLike(correct) ? correct : undefined };
    }
    case "read_passage": {
      const q = item.items[sub];
      return { correct: q.options[q.answer] };
    }
    case "cloze": {
      const q = item.items[sub];
      const correct = q.options[q.answer];
      return { correct, word: isWordLike(correct) ? correct : undefined };
    }
    case "order":
      return {
        correct:
          item.segments.length >= 5
            ? item.segments[item.answer[sub]]
            : item.answer.map((i) => item.segments[i]).join(""),
      };
  }
}

/** What the learner answered, as text (null when there is nothing readable). */
export function givenAnswer(item: ExerciseItem, sub: number, result: QuestionResult): string | boolean | null {
  const { given } = result;
  if (typeof given === "boolean" || typeof given === "string") return given === "" ? null : given;
  switch (item.type) {
    case "pic_choice":
    case "pic_answer":
    case "pic_match":
    case "word_match":
    case "short_mcq":
    case "long_mcq":
    case "passage_mcq":
    case "read_mcq":
    case "read_pic_match":
    case "read_match":
    case "word_fill":
      return item.options[given] ?? null;
    case "passage_group":
    case "read_passage":
      return item.items[sub]?.options[given] ?? null;
    case "cloze":
      return item.items[sub]?.options[given] ?? null;
    default:
      return null;
  }
}

function AddToSrsButton({ word }: { word: string }) {
  const t = useT(M);
  const [added, setAdded] = useState(false);
  const add = useMutation({
    mutationFn: () => postAddByHanzi(word),
    onSuccess: () => setAdded(true),
    onError: (error) => toast.error(error instanceof ApiError && error.detail ? error.detail : t.addFailed),
  });
  if (added) {
    return (
      <span className="flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400" role="status">
        <Check className="h-3.5 w-3.5" />
        {t.added}
      </span>
    );
  }
  return (
    <Button type="button" size="sm" variant="outline" disabled={add.isPending} onClick={() => add.mutate()}>
      {add.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
      {t.addToSrs(word)}
    </Button>
  );
}

export type MissedQuestion = {
  key: string;
  number: number;
  item: ExerciseItem;
  sub?: number;
  result: QuestionResult;
};

/** End of a series: every missed question with its correct answer. */
export function MissedQuestions({ missed }: { missed: MissedQuestion[] }) {
  const t = useT(M);
  if (missed.length === 0) {
    return <p className="text-sm text-muted-foreground">{t.none}</p>;
  }
  const judgeText = (v: boolean) => (v ? t.true : t.false);
  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-base font-semibold">{t.title}</h2>
      <ul className="flex flex-col gap-2">
        {missed.map(({ key, number, item, sub = 0, result }) => {
          const answer = correctAnswer(item, sub);
          const given = givenAnswer(item, sub, result);
          return (
            <li key={key} className="flex flex-col gap-1.5 rounded-lg border border-border bg-card px-4 py-3">
              <p className="flex items-center gap-2 text-sm font-medium">
                <X className="h-4 w-4 shrink-0 text-destructive" />
                {t.questionN(number)}
              </p>
              {given !== null && (
                <p className="text-sm text-muted-foreground">
                  {t.yourAnswer}{" "}
                  <span className="hanzi text-destructive">{typeof given === "boolean" ? judgeText(given) : given}</span>
                </p>
              )}
              <p className="text-sm">
                {t.correctAnswer}{" "}
                <span className="hanzi font-medium">
                  {answer.judge !== undefined ? judgeText(answer.judge) : answer.correct}
                </span>
              </p>
              {answer.word && (
                <div>
                  <AddToSrsButton word={answer.word} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

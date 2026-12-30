"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Check, Minus, X } from "lucide-react";
import { useState } from "react";

import { WriteCard, wellWritten } from "@/components/handwriting/handwriting-session";
import { SessionStamp, ShareSession } from "@/components/progress/session-end";
import { SessionXp, useXpBaseline } from "@/components/progress/session-xp";
import { QuizQuestion } from "@/components/quiz/quiz-question";
import { SpeakCard } from "@/components/speaking/speaking-session";
import { ReadQuestion } from "@/components/tones/tone-session";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SKILL_ICONS, WEAK_M } from "@/components/weak/skills";
import { postRate } from "@/lib/api/endpoints";
import { EXAM_KEY } from "@/lib/api/exam";
import { postWordPractice } from "@/lib/api/exercises";
import { WEAK_KEY } from "@/lib/api/weak";
import { messages, useT } from "@/lib/i18n";
import { recognitionWanted } from "@/lib/pronunciation/recognition";
import { useQuietNotices } from "@/lib/quiet";
import type { WeakTurn } from "@/lib/weak-session";

const M = messages({
  en: {
    count: (i: number, n: number) => `${i} of ${n}`,
    quit: "Quit",
    right: (n: number, of: number) => `${n} right out of ${of}`,
    skipped: "skipped",
    back: "Back to my weak points",
    how: "A word leaves the list after two right answers in a row.",
  },
  fr: {
    count: (i: number, n: number) => `${i} sur ${n}`,
    quit: "Quitter",
    right: (n: number, of: number) => `${n} ${n > 1 ? "justes" : "juste"} sur ${of}`,
    skipped: "passé",
    back: "Revenir à mes points faibles",
    how: "Un mot sort de la liste après deux bonnes réponses de suite.",
  },
});

/** Ten words often missed, each on the skill that goes wrong. Every answer is saved at once. */
export function WeakSession({ turns, onExit }: { turns: WeakTurn[]; onExit: () => void }) {
  const t = useT(M);
  const names = useT(WEAK_M);
  const queryClient = useQueryClient();
  const [recognise] = useState(recognitionWanted);
  const [index, setIndex] = useState(0);
  /** null: skipped. */
  const [results, setResults] = useState<(boolean | null)[]>([]);
  const [sending, setSending] = useState(0);
  const done = index >= turns.length;
  const xpBaseline = useXpBaseline(true);
  useQuietNotices(!done);

  const save = (work: Promise<unknown>) => {
    setSending((n) => n + 1);
    void work
      .catch(() => undefined)
      .finally(() => {
        setSending((n) => n - 1);
        void queryClient.invalidateQueries({ queryKey: WEAK_KEY });
        void queryClient.invalidateQueries({ queryKey: EXAM_KEY });
      });
  };
  const next = (result: boolean | null) => {
    setResults((r) => [...r.slice(0, index), result]);
    setIndex((i) => i + 1);
    window.scrollTo?.({ top: 0 });
  };

  if (done) {
    const answered = turns.map((turn, i) => ({ ...turn, result: results[i] ?? null }));
    const right = answered.filter((a) => a.result);
    const total = answered.filter((a) => a.result !== null).length;
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 py-8 text-center">
          <SessionStamp right={right.length} total={total} words={right.map((a) => a.word.hanzi)} />
          <p className="text-2xl font-semibold">{t.right(right.length, total)}</p>
          {total > 0 && <SessionXp baseline={xpBaseline} pending={sending > 0} />}
          <p className="text-sm text-muted-foreground">{t.how}</p>
          <ul className="flex w-full max-w-md flex-col gap-1.5 text-left text-sm">
            {answered.map((a, i) => {
              const Icon = SKILL_ICONS[a.skill];
              return (
                <li key={i} className="flex items-center gap-2">
                  {a.result === null ? (
                    <Minus className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                  ) : a.result ? (
                    <Check className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden />
                  ) : (
                    <X className="h-4 w-4 shrink-0 text-destructive" aria-hidden />
                  )}
                  <span className="min-w-0 flex-1 truncate">
                    <span className="hanzi font-medium">{a.word.hanzi}</span> {a.word.pinyin}
                    <span className="text-muted-foreground">, {a.word.translation}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5 text-muted-foreground">
                    <Icon className="h-3.5 w-3.5" aria-hidden />
                    {a.result === null ? t.skipped : names.skills[a.skill]}
                  </span>
                </li>
              );
            })}
          </ul>
          <div className="flex flex-wrap justify-center gap-2">
            <Button onClick={onExit}>{t.back}</Button>
            <ShareSession kind="weak" right={right.length} total={total} />
          </div>
        </CardContent>
      </Card>
    );
  }

  const turn = turns[index];
  const last = index + 1 === turns.length;
  const Icon = SKILL_ICONS[turn.skill];
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-medium">
          <Icon className="h-4 w-4 text-primary" aria-hidden />
          {names.skills[turn.skill]}
          <span className="font-normal text-muted-foreground">{t.count(index + 1, turns.length)}</span>
        </p>
        <Button variant="ghost" size="sm" onClick={onExit}>
          {t.quit}
        </Button>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
        <div className="h-full bg-primary transition-all" style={{ width: `${(index / turns.length) * 100}%` }} />
      </div>
      {turn.skill === "vocab" ? (
        <QuizQuestion
          key={index}
          entry={turn.word}
          mode="auto-assess"
          onRate={(rating) => {
            save(postRate({ entry_id: turn.word.id, rating, mode: "auto-assess" }));
            next(rating === "good" || rating === "easy");
          }}
        />
      ) : turn.skill === "handwriting" ? (
        <WriteCard
          key={index}
          mode="memory"
          word={turn.tones ?? { ...turn.word, syllables: [] }}
          last={last}
          onNext={(tally) => {
            const ok = tally && wellWritten(tally, "memory");
            if (ok !== null) save(postWordPractice({ entry_id: turn.word.id, mode: "memory", correct: ok }));
            next(ok);
          }}
        />
      ) : turn.skill === "speaking" ? (
        <SpeakCard
          key={index}
          mode="read"
          word={turn.tones!}
          recognise={recognise}
          last={last}
          onNext={(result) => {
            const ok = result.score === null ? null : result.ok;
            if (ok !== null) save(postWordPractice({ entry_id: turn.word.id, mode: "read", correct: ok }));
            next(ok);
          }}
        />
      ) : (
        <ToneTurn
          key={index}
          turn={turn}
          last={last}
          onAnswer={(correct) => save(postWordPractice({ entry_id: turn.word.id, mode: "tones", correct }))}
          onNext={next}
        />
      )}
    </div>
  );
}

function ToneTurn({ turn, last, onAnswer, onNext }: { turn: WeakTurn; last: boolean; onAnswer: (correct: boolean) => void; onNext: (correct: boolean) => void }) {
  const [correct, setCorrect] = useState(false);
  return (
    <ReadQuestion
      word={turn.tones!}
      last={last}
      onChecked={(ok) => {
        setCorrect(ok);
        onAnswer(ok);
      }}
      onNext={() => onNext(correct)}
    />
  );
}

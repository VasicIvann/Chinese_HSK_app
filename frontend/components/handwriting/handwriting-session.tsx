"use client";

import { Check, Eye, Lightbulb, RotateCcw, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { HanziBoard, type BoardHandle, type BoardMode, type BoardResult } from "@/components/handwriting/hanzi-board";
import { ListenButton } from "@/components/listen-button";
import { SessionStamp, ShareSession } from "@/components/progress/session-end";
import { SessionXp, useXpBaseline } from "@/components/progress/session-xp";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { messages, useT } from "@/lib/i18n";
import { useQuietNotices } from "@/lib/quiet";
import { useChineseSpeech } from "@/lib/speech";
import { hanCharacters } from "@/lib/strokes";
import type { ToneWord } from "@/lib/tones";
import { cn } from "@/lib/utils";

const M = messages({
  en: {
    quit: "Quit",
    guided: "Trace the character, stroke by stroke, in the right order.",
    memory: "Write the character from memory.",
    strokes: (done: number, total: number) => `Stroke ${Math.min(done + 1, total)} of ${total}`,
    demo: "Show me",
    hint: "Next stroke",
    flawless: "Not a single mistake!",
    good: "Well written!",
    practise: "Write it again to fix it in your memory.",
    detail: (m: number, h: number) =>
      [m > 0 && `${m} wrong stroke${m > 1 ? "s" : ""}`, h > 0 && `${h} hint${h > 1 ? "s" : ""}`].filter(Boolean).join(", "),
    again: "Write it again",
    next: "Next word",
    finish: "See my score",
    skip: "Skip this word",
    doneTitle: "Your score",
    right: (n: number, total: number) => `Words well written: ${n} of ${total}`,
    restart: "New set",
    back: "Back",
    skipped: "skipped",
    noMistake: "no mistake",
    close: "Close",
  },
  fr: {
    quit: "Quitter",
    guided: "Repasse le caractère, trait par trait, dans le bon ordre.",
    memory: "Écris le caractère de mémoire.",
    strokes: (done: number, total: number) => `Trait ${Math.min(done + 1, total)} sur ${total}`,
    demo: "Montre-moi",
    hint: "Trait suivant",
    flawless: "Aucune erreur !",
    good: "Bien écrit !",
    practise: "Réécris-le pour bien le retenir.",
    detail: (m: number, h: number) =>
      [m > 0 && `${m} trait${m > 1 ? "s" : ""} raté${m > 1 ? "s" : ""}`, h > 0 && `${h} aide${h > 1 ? "s" : ""}`].filter(Boolean).join(", "),
    again: "Le réécrire",
    next: "Mot suivant",
    finish: "Voir mon score",
    skip: "Passer ce mot",
    doneTitle: "Ton score",
    right: (n: number, total: number) => `Mots bien écrits : ${n} sur ${total}`,
    restart: "Nouvelle série",
    back: "Retour",
    skipped: "passé",
    noMistake: "sans erreur",
    close: "Fermer",
  },
});

/** Well written: at most one wrong stroke in four, and no help from memory. */
export function wellWritten(result: BoardResult, mode: BoardMode): boolean {
  return result.mistakes <= Math.max(1, Math.floor(result.strokes / 4)) && (mode === "guided" ? result.hints <= 1 : result.hints === 0);
}

type Result = { word: ToneWord; tally: BoardResult | null; ok: boolean };

type Props = {
  mode: BoardMode;
  words: ToneWord[];
  title: string;
  onExit: () => void;
  onRestart: () => void;
  onFinish: (answers: { id: string; correct: boolean }[]) => void;
};

export function HandwritingSession({ mode, words, title, onExit, onRestart, onFinish }: Props) {
  const t = useT(M);
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<Result[]>([]);
  const xpBaseline = useXpBaseline(true);
  const reported = useRef(false);
  const done = index >= words.length;
  useQuietNotices(!done);
  const written = results.filter((r) => r.tally !== null);

  useEffect(() => {
    const answers = results.filter((r) => r.tally !== null);
    if (!done || reported.current || answers.length === 0) return;
    reported.current = true;
    onFinish(answers.map((r) => ({ id: String(r.word.id), correct: r.ok })));
  }, [done, results, onFinish]);

  const next = (tally: BoardResult | null) => {
    setResults((r) => [...r, { word: words[index], tally, ok: tally !== null && wellWritten(tally, mode) }]);
    setIndex((i) => i + 1);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium">
          {title}
          {!done && (
            <span className="text-muted-foreground">
              {" "}
              · {index + 1} / {words.length}
            </span>
          )}
        </p>
        <Button variant="ghost" size="sm" onClick={onExit}>
          {t.quit}
        </Button>
      </div>
      {!done && (
        <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
          <div className="h-full bg-primary transition-all" style={{ width: `${(index / words.length) * 100}%` }} />
        </div>
      )}
      {done ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-8 text-center">
            <SessionStamp
              right={results.filter((r) => r.ok).length}
              total={results.some((r) => r.tally !== null) ? results.length : 0}
              words={results.filter((r) => r.ok).map((r) => r.word.hanzi)}
            />
            <h2 className="text-sm text-muted-foreground">{t.doneTitle}</h2>
            <p className="text-balance text-2xl font-semibold sm:text-3xl">{t.right(results.filter((r) => r.ok).length, results.length)}</p>
            {written.length > 0 && <SessionXp baseline={xpBaseline} />}
            <ul className="flex w-full max-w-md flex-col gap-1.5 text-left text-sm">
              {results.map((r) => (
                <li key={r.word.id} className="flex items-center gap-2">
                  {r.ok ? (
                    <Check className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden />
                  ) : (
                    <X className="h-4 w-4 shrink-0 text-destructive" aria-hidden />
                  )}
                  <span className="min-w-0 flex-1 truncate">
                    <span className="hanzi font-medium">{r.word.hanzi}</span> {r.word.pinyin}
                    <span className="text-muted-foreground"> · {r.word.translation}</span>
                  </span>
                  <span className="shrink-0 text-muted-foreground">
                    {r.tally ? t.detail(r.tally.mistakes, r.tally.hints) || t.noMistake : t.skipped}
                  </span>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={onRestart}>
                <RotateCcw className="h-4 w-4" />
                {t.restart}
              </Button>
              <Button variant="outline" onClick={onExit}>
                {t.back}
              </Button>
              <ShareSession kind="handwriting" right={results.filter((r) => r.ok).length} total={results.length} />
            </div>
          </CardContent>
        </Card>
      ) : (
        <WriteCard key={index} mode={mode} word={words[index]} last={index + 1 === words.length} onNext={next} />
      )}
    </div>
  );
}

const EMPTY: BoardResult = { strokes: 0, mistakes: 0, hints: 0 };

/** The card alone, for one word, inside another page (the vocabulary quiz). */
export type SoloWriting = {
  /** The quiz has not given the answer yet: left out. */
  hidePinyin: boolean;
  hideMeaning: boolean;
  /** The first time the word is written to the end. */
  onFirst: (wellWritten: boolean) => void;
  /** False once the word is written, true again when it is started over. */
  onWriting: (writing: boolean) => void;
};

export function WriteCard({
  mode,
  word,
  last,
  onNext,
  solo,
  footer,
}: {
  mode: BoardMode;
  word: Pick<ToneWord, "hanzi" | "pinyin" | "translation" | "syllables">;
  last: boolean;
  /** Next word; on its own, closes the card. */
  onNext: (tally: BoardResult | null) => void;
  solo?: SoloWriting;
  /** Foot of the card, under the exercise. */
  footer?: ReactNode;
}) {
  const t = useT(M);
  const chars = hanCharacters(word.hanzi);
  const [at, setAt] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [progress, setProgress] = useState<[number, number]>([0, 0]);
  const [tally, setTally] = useState<BoardResult>(EMPTY);
  // The first attempt is the one that counts; writing it again is only for practice.
  const [first, setFirst] = useState<BoardResult | null>(null);
  const [complete, setComplete] = useState(false);
  const board = useRef<BoardHandle>(null);
  const timer = useRef(0);
  const { speak } = useChineseSpeech();

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const onDone = useCallback(
    (result: BoardResult) => {
      const total = {
        strokes: tally.strokes + result.strokes,
        mistakes: tally.mistakes + result.mistakes,
        hints: tally.hints + result.hints,
      };
      setTally(total);
      // A moment to look at the finished character.
      timer.current = window.setTimeout(() => {
        if (at + 1 < chars.length) {
          setAt(at + 1);
          setProgress([0, 0]);
          return;
        }
        setComplete(true);
        if (first === null) {
          setFirst(total);
          solo?.onFirst(wellWritten(total, mode));
        }
        solo?.onWriting(false);
        speak(word.hanzi);
      }, 750);
    },
    [tally, at, chars.length, speak, word, first, solo, mode]
  );

  useEffect(() => {
    if (!complete || solo) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement)) onNext(first);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [complete, first, onNext, solo]);

  const again = () => {
    setComplete(false);
    solo?.onWriting(true);
    setAt(0);
    setTally(EMPTY);
    setProgress([0, 0]);
    setAttempt((n) => n + 1);
  };

  const ok = complete && wellWritten(tally, mode);
  const detail = t.detail(tally.mistakes, tally.hints);

  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-5 pt-6">
        {!(solo?.hidePinyin && solo.hideMeaning) && (
          <div className="text-center">
            {!solo?.hidePinyin && (
              <p className="text-2xl font-semibold">{word.syllables.map((s) => s.pinyin).join(" ") || word.pinyin}</p>
            )}
            {!solo?.hideMeaning && <p className="text-muted-foreground">{word.translation}</p>}
          </div>
        )}

        {/* The characters of the word: those already written, the one in progress, those to come. */}
        {complete ? (
          <p className="hanzi text-6xl leading-none">{word.hanzi}</p>
        ) : chars.length > 1 ? (
          <ol className="flex gap-2">
            {chars.map((c, i) => (
              <li
                key={i}
                aria-current={i === at}
                className={cn(
                  "hanzi flex h-12 w-12 items-center justify-center rounded-lg border-2 text-2xl",
                  i < at ? "border-emerald-500/60 bg-emerald-500/10" : i === at ? "border-primary" : "border-dashed border-border text-muted-foreground"
                )}
              >
                {i < at || mode === "guided" ? c : "?"}
              </li>
            ))}
          </ol>
        ) : null}

        {!complete ? (
          <>
            <HanziBoard
              key={`${attempt}-${at}`}
              ref={board}
              char={chars[at]}
              mode={mode}
              onProgress={(d, total) => setProgress((p) => [d, total || p[1]])}
              onDone={onDone}
            />
            <p className="text-sm text-muted-foreground">
              {progress[1] > 0 ? t.strokes(progress[0], progress[1]) : mode === "guided" ? t.guided : t.memory}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="outline" onClick={() => board.current?.hint()}>
                <Lightbulb className="h-4 w-4" />
                {t.hint}
              </Button>
              <Button variant="outline" onClick={() => board.current?.demonstrate()}>
                <Eye className="h-4 w-4" />
                {t.demo}
              </Button>
              <ListenButton text={word.hanzi} />
            </div>
            {first === null && !solo && (
              <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => onNext(null)}>
                {t.skip}
              </Button>
            )}
          </>
        ) : (
          <div role="status" className="flex w-full max-w-sm flex-col items-center gap-4 text-center">
            <div>
              <p className={cn("text-xl font-semibold", ok && "text-emerald-700 dark:text-emerald-300")}>
                {ok ? (tally.mistakes === 0 && tally.hints === 0 ? t.flawless : t.good) : t.practise}
              </p>
              {detail && <p className="text-sm text-muted-foreground">{detail}</p>}
            </div>
            <div className="flex w-full flex-col gap-2 sm:flex-row-reverse">
              <Button size="lg" className="sm:flex-1" onClick={() => onNext(first)}>
                {solo ? t.close : last ? t.finish : t.next}
              </Button>
              <Button size="lg" variant="outline" className="sm:flex-1" onClick={again}>
                <RotateCcw className="h-4 w-4" />
                {t.again}
              </Button>
            </div>
          </div>
        )}
        {footer}
      </CardContent>
    </Card>
  );
}

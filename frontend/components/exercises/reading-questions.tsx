"use client";

import { useEffect, useRef, useState } from "react";

import { LETTERS, PictureChoices, TextChoices } from "@/components/exercises/choices";
import { Verdict, type QuestionResult } from "@/components/exercises/questions";
import { ZhText } from "@/components/exercises/zh-text";
import { Button } from "@/components/ui/button";
import { orderQuestions, type ClozeItem, type OrderItem, type ReadingItem, type ReadQuestion } from "@/lib/api/exercises";
import { useTr } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type Props = {
  item: ReadingItem;
  sub: number;
  showPinyin: boolean;
  result?: QuestionResult;
  onAnswer: (result: QuestionResult) => void;
  onAnswerAll?: (results: QuestionResult[]) => void;
};

/** Chinese text kept line by line (dialogues are written "A：…" one turn per line). */
function ZhLines({ text, showPinyin, className }: { text: string; showPinyin: boolean; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      {text.split("\n").map((line, i) => (
        <p key={i}>
          <ZhText text={line} showPinyin={showPinyin} />
        </p>
      ))}
    </div>
  );
}

/** Translation shown once the question is answered. */
function Translation({ lines }: { lines: (string | undefined)[] }) {
  const shown = lines.filter(Boolean);
  if (!shown.length) return null;
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-border bg-muted/40 p-4 text-sm italic">
      {shown.map((line, i) => (
        <p key={i}>{line}</p>
      ))}
    </div>
  );
}

/** The sentence with its blank: empty while answering, the chosen word (colored) after. */
function BlankSentence({
  text,
  word,
  correct,
  showPinyin,
}: {
  text: string;
  word?: string;
  correct?: boolean;
  showPinyin: boolean;
}) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-border bg-card px-4 py-6 text-xl sm:text-2xl">
      {text.split("\n").map((line, i) => {
        const [before, after] = line.split("（ ）");
        return (
          <p key={i} className="flex flex-wrap items-end gap-x-1">
            <ZhText text={before} showPinyin={showPinyin} />
            {after !== undefined && (
              <span
                data-testid="blank"
                className={cn(
                  "hanzi inline-block min-w-14 border-b-2 px-2 text-center",
                  word === undefined
                    ? "border-primary"
                    : correct
                      ? "border-emerald-500 text-emerald-600 dark:text-emerald-400"
                      : "border-destructive text-destructive"
                )}
              >
                {word ?? " "}
              </span>
            )}
            {after !== undefined && <ZhText text={after} showPinyin={showPinyin} />}
          </p>
        );
      })}
    </div>
  );
}

function StarQuestion({
  question,
  showPinyin,
  result,
  onAnswer,
}: {
  question: ReadQuestion;
  showPinyin: boolean;
  result?: QuestionResult;
  onAnswer: (result: QuestionResult) => void;
}) {
  return (
    <>
      <p className="text-lg">
        <span className="mr-1 text-primary">★</span>
        <ZhText text={question.question} showPinyin={showPinyin} />
      </p>
      <TextChoices
        options={question.options}
        translations={question.options_fr}
        state={{ given: (result?.given as number) ?? null, answer: question.answer }}
        onPick={(i) => onAnswer({ correct: i === question.answer, given: i })}
        showPinyin={showPinyin}
      />
    </>
  );
}

/** The reading parts of the paper (阅读): read, then answer. */
export function ReadingQuestion({ item, sub, showPinyin, result, onAnswer, onAnswerAll }: Props) {
  const t = useTr();
  const choose = (given: number, answer: number) => onAnswer({ correct: given === answer, given });

  switch (item.type) {
    case "read_pic_match": {
      const q = item.items[sub];
      return (
        <div className="flex flex-col gap-4">
          <div className="rounded-xl border border-border bg-card px-4 py-6 text-center text-2xl">
            <ZhText text={q.text} showPinyin={showPinyin} />
          </div>
          <PictureChoices
            options={item.options}
            state={{ given: (result?.given as number) ?? null, answer: q.answer }}
            onPick={(i) => choose(i, q.answer)}
          />
          {result && <Verdict correct={result.correct} />}
          {result && <Translation lines={[q.fr]} />}
        </div>
      );
    }
    case "read_match": {
      const q = item.items[sub];
      return (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">{t("Which sentence goes with this one?", "Quelle phrase va avec celle-ci ?")}</p>
          <div className="rounded-xl border border-border bg-card px-4 py-6 text-center text-2xl">
            <ZhText text={q.text} showPinyin={showPinyin} />
          </div>
          <TextChoices
            list
            options={item.options}
            translations={item.options_fr}
            state={{ given: (result?.given as number) ?? null, answer: q.answer }}
            onPick={(i) => choose(i, q.answer)}
            showPinyin={showPinyin}
          />
          {result && <Verdict correct={result.correct} />}
          {result && <Translation lines={[q.fr, `→ ${item.options_fr[q.answer]}`]} />}
        </div>
      );
    }
    case "word_fill": {
      const q = item.items[sub];
      const given = result ? item.options[result.given as number] : undefined;
      return (
        <div className="flex flex-col gap-4">
          <BlankSentence text={q.text} word={given} correct={result?.correct} showPinyin={showPinyin} />
          <TextChoices
            options={item.options}
            state={{ given: (result?.given as number) ?? null, answer: q.answer }}
            onPick={(i) => choose(i, q.answer)}
            showPinyin={showPinyin}
          />
          {result && (
            <Verdict correct={result.correct}>
              {!result.correct && (
                <span className="ml-1">
                  — {t("the answer was", "il fallait")} <span className="hanzi text-lg">{item.options[q.answer]}</span>
                </span>
              )}
            </Verdict>
          )}
          {result && <Translation lines={[q.fr]} />}
        </div>
      );
    }
    case "read_mcq":
      return (
        <div className="flex flex-col gap-4">
          <div className="rounded-xl border border-border bg-card px-4 py-5 text-xl leading-relaxed">
            <ZhLines text={item.text} showPinyin={showPinyin} />
          </div>
          <StarQuestion question={item} showPinyin={showPinyin} result={result} onAnswer={onAnswer} />
          {result && <Verdict correct={result.correct} />}
          {result && <Translation lines={[item.fr, `★ ${item.question_fr}`]} />}
        </div>
      );
    case "read_passage": {
      const q = item.items[sub];
      return (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">
            {t(`Question ${sub + 1} / ${item.items.length} on this text`, `Question ${sub + 1} / ${item.items.length} sur ce texte`)}
          </p>
          <div
            tabIndex={item.text.length > LONG_TEXT ? 0 : undefined}
            className={cn("rounded-xl border border-border bg-card px-4 py-5 text-lg leading-relaxed", item.text.length > LONG_TEXT && LONG_TEXT_BOX)}
          >
            <ZhLines text={item.text} showPinyin={showPinyin} />
          </div>
          <StarQuestion key={sub} question={q} showPinyin={showPinyin} result={result} onAnswer={onAnswer} />
          {result && <Verdict correct={result.correct} />}
          {result && (
            <Translation
              lines={[
                // The text's translation would give away the next question: only after the last one.
                ...(sub === item.items.length - 1 ? [item.fr] : []),
                `★ ${q.question_fr}`,
              ]}
            />
          )}
        </div>
      );
    }
    case "cloze":
      return <ClozeQuestion item={item} sub={sub} showPinyin={showPinyin} result={result} onAnswer={onAnswer} />;
    case "order":
      return <OrderQuestion item={item} result={result} onAnswer={onAnswer} onAnswerAll={onAnswerAll} />;
  }
}

/** From this many characters (HSK 6), a text gets its own scroll on a phone. */
const LONG_TEXT = 260;
const LONG_TEXT_BOX = "max-h-[46dvh] overflow-y-auto sm:max-h-none";

/** HSK 4 to 6: a text with numbered blanks; one blank per question, the current one framed. */
function ClozeQuestion({
  item,
  sub,
  showPinyin,
  result,
  onAnswer,
}: {
  item: ClozeItem;
  sub: number;
  showPinyin: boolean;
  result?: QuestionResult;
  onAnswer: (result: QuestionResult) => void;
}) {
  const t = useTr();
  const q = item.items[sub];
  const pieces = item.text.split(/\{(\d+)\}/);
  const given = result ? q.options[result.given as number] : undefined;
  // A long text scrolls in its own box on a phone: the current blank and the answers stay in view together.
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const blank = box.current?.querySelector<HTMLElement>("[data-testid=blank]");
    if (box.current && blank) box.current.scrollTop = blank.offsetTop - box.current.clientHeight / 2;
  }, [sub]);
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        {t(`Blank ${sub + 1} / ${item.items.length} of this text`, `Trou ${sub + 1} / ${item.items.length} de ce texte`)}
      </p>
      <div
        ref={box}
        tabIndex={item.text.length > LONG_TEXT ? 0 : undefined}
        className={cn("relative whitespace-pre-line rounded-xl border border-border bg-card px-4 py-5 text-lg leading-loose", item.text.length > LONG_TEXT && LONG_TEXT_BOX)}
      >
        {pieces.map((piece, i) => {
          if (i % 2 === 0) return piece ? <ZhText key={i} text={piece} showPinyin={showPinyin} /> : null;
          const n = Number(piece);
          const current = n === sub + 1;
          return (
            <span
              key={i}
              data-testid={current ? "blank" : undefined}
              className={cn(
                "mx-1 inline-block min-w-10 rounded px-1.5 text-center text-base",
                !current && "bg-muted text-muted-foreground",
                current && given === undefined && "border-b-2 border-primary font-semibold text-primary",
                current && given !== undefined && (result?.correct ? "hanzi text-emerald-600 dark:text-emerald-400" : "hanzi text-destructive")
              )}
            >
              {current && given !== undefined ? given : `（${n}）`}
            </span>
          );
        })}
      </div>
      <TextChoices
        list
        options={q.options}
        translations={q.options_fr}
        state={{ given: (result?.given as number) ?? null, answer: q.answer }}
        onPick={(i) => onAnswer({ correct: i === q.answer, given: i })}
        showPinyin={showPinyin}
      />
      {result && (
        <Verdict correct={result.correct}>
          {!result.correct && (
            <span className="ml-1">
              — {t("the answer was", "il fallait")} <span className="hanzi">{q.options[q.answer]}</span>
            </span>
          )}
        </Verdict>
      )}
      {result && sub === item.items.length - 1 && <Translation lines={[item.fr]} />}
    </div>
  );
}

/** HSK 4-5: put sentences / paragraphs in order by tapping them one after another. */
function OrderQuestion({
  item,
  result,
  onAnswer,
  onAnswerAll,
}: {
  item: OrderItem;
  result?: QuestionResult;
  onAnswer: (result: QuestionResult) => void;
  onAnswerAll?: (results: QuestionResult[]) => void;
}) {
  const t = useTr();
  const [picked, setPicked] = useState<number[]>([]);
  const perPosition = orderQuestions(item) > 1;
  const letters = (order: number[]) => order.map((i) => LETTERS[i]).join(" ");
  const submit = () => {
    const given = letters(picked);
    if (perPosition && onAnswerAll) {
      onAnswerAll(item.answer.map((right, pos) => ({ correct: picked[pos] === right, given })));
    } else {
      onAnswer({ correct: picked.every((v, pos) => v === item.answer[pos]), given });
    }
  };
  const done = !!result;
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        {perPosition
          ? t("Tap the paragraphs in the order of the text (each position counts as one question).", "Touche les paragraphes dans l'ordre du texte (chaque place compte pour une question).")
          : t("Tap the sentences in the right order.", "Touche les phrases dans le bon ordre.")}
      </p>
      <ol className="flex flex-col gap-2">
        {item.segments.map((segment, i) => {
          const position = picked.indexOf(i);
          return (
            <li key={i}>
              <button
                type="button"
                disabled={done || position >= 0}
                onClick={() => setPicked((p) => [...p, i])}
                className={cn(
                  "flex w-full items-start gap-3 rounded-lg border px-3 py-3 text-left transition-colors",
                  position >= 0 ? "border-primary/50 bg-primary/5" : "border-input bg-card hover:border-primary",
                  "disabled:cursor-default"
                )}
              >
                <span className="mt-0.5 text-sm font-semibold text-primary">{LETTERS[i]}</span>
                <span className="hanzi flex-1 text-lg leading-relaxed">{segment}</span>
                {position >= 0 && (
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                    {position + 1}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ol>
      <div className="flex min-h-12 items-center gap-2 rounded-lg border-2 border-dashed border-primary/40 px-4 py-2">
        <span className="flex-1 font-mono text-lg tracking-widest">
          {picked.length ? letters(picked) : <span className="font-sans text-base tracking-normal text-muted-foreground">{t("Your order…", "Ton ordre…")}</span>}
        </span>
        {!done && picked.length > 0 && (
          <Button type="button" variant="ghost" size="sm" onClick={() => setPicked([])}>
            {t("Start again", "Recommencer")}
          </Button>
        )}
      </div>
      {!done ? (
        <Button type="button" onClick={submit} disabled={picked.length !== item.segments.length}>
          {t("Submit", "Valider")}
        </Button>
      ) : (
        <>
          <Verdict correct={perPosition ? result.given === letters(item.answer) : result.correct}>
            <span className="ml-1">
              — {t("right order:", "bon ordre :")} <span className="font-mono">{letters(item.answer)}</span>
            </span>
          </Verdict>
          <div className="flex flex-col gap-2 rounded-lg border border-border bg-muted/40 p-4">
            {item.answer.map((i) => (
              <ZhText key={i} text={item.segments[i]} showPinyin className="text-lg" />
            ))}
            <p className="text-sm italic">{item.fr}</p>
          </div>
        </>
      )}
    </div>
  );
}

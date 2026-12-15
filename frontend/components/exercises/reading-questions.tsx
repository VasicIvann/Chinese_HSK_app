"use client";

import { PictureChoices, TextChoices } from "@/components/exercises/choices";
import { Verdict, type QuestionResult } from "@/components/exercises/questions";
import { ZhText } from "@/components/exercises/zh-text";
import type { ReadingItem, ReadQuestion } from "@/lib/api/exercises";
import { useTr } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type Props = {
  item: ReadingItem;
  sub: number;
  showPinyin: boolean;
  result?: QuestionResult;
  onAnswer: (result: QuestionResult) => void;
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
export function ReadingQuestion({ item, sub, showPinyin, result, onAnswer }: Props) {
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
                  — il fallait <span className="hanzi text-lg">{item.options[q.answer]}</span>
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
          <div className="rounded-xl border border-border bg-card px-4 py-5 text-lg leading-relaxed">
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
  }
}

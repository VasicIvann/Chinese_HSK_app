"use client";

import { useMutation } from "@tanstack/react-query";
import { Check, Delete, Lightbulb, Loader2, Sparkles, X } from "lucide-react";
import { useMemo, useState } from "react";

import { AudioPanel } from "@/components/exercises/audio-panel";
import { DictationQuestion } from "@/components/exercises/dictation-question";
import { EssayQuestion } from "@/components/exercises/essay-question";
import { ReadingQuestion } from "@/components/exercises/reading-questions";
import { JudgeChoices, PictureChoices, TextChoices } from "@/components/exercises/choices";
import { toPinyin, ZhText } from "@/components/exercises/zh-text";
import { ListenButton } from "@/components/listen-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ApiError } from "@/lib/api/client";
import {
  checkSentence,
  checkStructure,
  type AudioLine,
  type CharPinyinItem,
  type ExerciseItem,
  type ExerciseLevel,
  type MakeSentenceItem,
  type PassageGroupItem,
  type ReorderItem,
  type SentenceCheck,
} from "@/lib/api/exercises";
import { useTr } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export type Given = number | boolean | string;
export type QuestionResult = { correct: boolean; given: Given };

type Props = {
  item: ExerciseItem;
  sub?: number;
  level: ExerciseLevel;
  showPinyin: boolean;
  result?: QuestionResult;
  onAnswer: (result: QuestionResult) => void;
  /** Items scored as several questions at once (an order of five paragraphs). */
  onAnswerAll?: (results: QuestionResult[]) => void;
};

const SPEAKER = { m: "男", f: "女", n: "" } as const;

/** What was said, shown after answering: speaker, characters + pinyin, translation. */
export function Transcript({ lines, fr, question, questionFr }: { lines: AudioLine[]; fr: string; question?: string; questionFr?: string }) {
  const t = useTr();
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border bg-muted/40 p-4 text-left">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{t("Recording", "Enregistrement")}</p>
      {lines.map((line, i) => (
        <p key={i} className="flex gap-2">
          {line.s !== "n" && <span className="hanzi shrink-0 text-muted-foreground">{SPEAKER[line.s]}：</span>}
          <ZhText text={line.t} showPinyin className="text-lg" />
        </p>
      ))}
      {question && (
        <p className="flex gap-2">
          <span className="hanzi shrink-0 text-muted-foreground">问：</span>
          <ZhText text={question} showPinyin className="text-lg" />
        </p>
      )}
      <p className="text-sm italic">{fr}</p>
      {questionFr && <p className="text-sm italic text-muted-foreground">{t("Question:", "Question :")} {questionFr}</p>}
    </div>
  );
}

export function Verdict({ correct, children }: { correct: boolean; children?: React.ReactNode }) {
  const t = useTr();
  return (
    <div
      role="status"
      className={cn(
        "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium",
        correct ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-destructive/10 text-destructive"
      )}
    >
      {correct ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
      {correct ? t("Correct", "Bonne réponse") : t("Wrong answer", "Mauvaise réponse")}
      {children}
    </div>
  );
}

export function QuestionView({ item, sub = 0, level, showPinyin, result, onAnswer, onAnswerAll }: Props) {
  // The real paper plays each recording twice up to HSK 3, once from HSK 4.
  const plays = level >= 4 ? 1 : 2;
  const choose = (given: number, answer: number) => onAnswer({ correct: given === answer, given });
  const judge = (given: boolean, answer: boolean) => onAnswer({ correct: given === answer, given });

  switch (item.type) {
    case "pic_choice":
    case "pic_answer":
      return (
        <div className="flex flex-col gap-4">
          <AudioPanel script={item.audio} times={plays} />
          <PictureChoices
            options={item.options}
            state={{ given: (result?.given as number) ?? null, answer: item.answer }}
            onPick={(i) => choose(i, item.answer)}
          />
          {result && <Verdict correct={result.correct} />}
          {result && <Transcript lines={item.audio} fr={item.fr} />}
        </div>
      );
    case "pic_judge":
      return (
        <div className="flex flex-col gap-4">
          <AudioPanel script={item.audio} times={plays} />
          <div className="rounded-lg border-2 border-dashed border-border p-4 text-center italic">🖼 {item.picture}</div>
          <JudgeChoices state={{ given: (result?.given as boolean) ?? null, answer: item.answer }} onPick={(v) => judge(v, item.answer)} />
          {result && <Verdict correct={result.correct} />}
          {result && <Transcript lines={item.audio} fr={item.fr} />}
        </div>
      );
    case "pic_match":
    case "word_match": {
      const q = item.items[sub];
      const state = { given: (result?.given as number) ?? null, answer: q.answer };
      return (
        <div className="flex flex-col gap-4">
          <AudioPanel key={sub} script={q.audio} times={plays} />
          {item.type === "pic_match" ? (
            <PictureChoices options={item.options} state={state} onPick={(i) => choose(i, q.answer)} />
          ) : (
            <TextChoices options={item.options} state={state} onPick={(i) => choose(i, q.answer)} showPinyin={showPinyin} />
          )}
          {result && <Verdict correct={result.correct} />}
          {result && <Transcript lines={q.audio} fr={q.fr} />}
        </div>
      );
    }
    case "short_mcq":
    case "long_mcq":
    case "passage_mcq":
      return (
        <div className="flex flex-col gap-4">
          <AudioPanel script={[...item.audio, { s: "n", t: item.question }]} times={plays} />
          <TextChoices
            options={item.options}
            translations={item.options_fr}
            state={{ given: (result?.given as number) ?? null, answer: item.answer }}
            onPick={(i) => choose(i, item.answer)}
            showPinyin={showPinyin}
          />
          {result && <Verdict correct={result.correct} />}
          {result && <Transcript lines={item.audio} fr={item.fr} question={item.question} questionFr={item.question_fr} />}
        </div>
      );
    case "passage_judge":
      return (
        <div className="flex flex-col gap-4">
          <AudioPanel script={item.audio} times={plays} />
          <p className="rounded-lg border border-border bg-card p-4 text-center">
            <span className="mr-1 text-primary">★</span>
            <ZhText text={item.statement} showPinyin={showPinyin} className="text-xl" />
            {result && <span className="mt-1 block text-sm italic text-muted-foreground">{item.statement_fr}</span>}
          </p>
          <JudgeChoices state={{ given: (result?.given as boolean) ?? null, answer: item.answer }} onPick={(v) => judge(v, item.answer)} />
          {result && <Verdict correct={result.correct} />}
          {result && <Transcript lines={item.audio} fr={item.fr} />}
        </div>
      );
    case "char_pinyin":
      return <CharPinyinQuestion item={item} showPinyin={showPinyin} result={result} onAnswer={onAnswer} />;
    case "reorder":
      return <ReorderQuestion item={item} result={result} onAnswer={onAnswer} />;
    case "make_sentence":
      return <MakeSentenceQuestion item={item} level={level} showPinyin={showPinyin} result={result} onAnswer={onAnswer} />;
    case "pic_sentence":
      return (
        <MakeSentenceQuestion
          item={{ id: item.id, level: item.level, type: "make_sentence", word: item.word, reference: item.reference, fr: item.fr }}
          picture={item.picture}
          level={level}
          showPinyin={showPinyin}
          result={result}
          onAnswer={onAnswer}
        />
      );
    case "essay":
      return <EssayQuestion item={item} level={level} result={result} onAnswer={onAnswer} />;
    case "passage_group":
      return <PassageGroupQuestion item={item} sub={sub} plays={plays} showPinyin={showPinyin} result={result} onAnswer={onAnswer} />;
    case "read_pic_match":
    case "read_match":
    case "word_fill":
    case "read_mcq":
    case "read_passage":
    case "cloze":
    case "order":
      return (
        <ReadingQuestion item={item} sub={sub} showPinyin={showPinyin} result={result} onAnswer={onAnswer} onAnswerAll={onAnswerAll} />
      );
    case "dictation":
      return (
        <DictationQuestion
          item={item}
          showPinyin={showPinyin}
          result={result as { correct: boolean; given: string } | undefined}
          onAnswer={onAnswer}
        />
      );
  }
}

/** HSK 4-5: one recording, several questions. The recording plays with the first question only
 * (as in the exam); the next questions are read on their own, "Réécouter" replays them. */
function PassageGroupQuestion({
  item,
  sub,
  plays,
  showPinyin,
  result,
  onAnswer,
}: {
  item: PassageGroupItem;
  sub: number;
  plays: number;
  showPinyin: boolean;
  result?: QuestionResult;
  onAnswer: (r: QuestionResult) => void;
}) {
  const t = useTr();
  const q = item.items[sub];
  const last = sub === item.items.length - 1;
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        {t(`Question ${sub + 1} / ${item.items.length} on this recording`, `Question ${sub + 1} / ${item.items.length} sur cet enregistrement`)}
      </p>
      <AudioPanel
        key={sub}
        script={sub === 0 ? [...item.audio, { s: "n", t: q.question }] : [{ s: "n", t: q.question }]}
        times={plays}
      />
      <TextChoices
        options={q.options}
        translations={q.options_fr}
        state={{ given: (result?.given as number) ?? null, answer: q.answer }}
        onPick={(i) => onAnswer({ correct: i === q.answer, given: i })}
        showPinyin={showPinyin}
      />
      {result && <Verdict correct={result.correct} />}
      {result && (
        // The full transcript would give away the next questions: only after the last one.
        <Transcript lines={last ? item.audio : []} fr={last ? item.fr : ""} question={q.question} questionFr={q.question_fr} />
      )}
    </div>
  );
}

// --------------------------------------------------------------------------- writing

const normalize = (s: string) => s.replace(/[\s。？！，、.?!,]/g, "");

function CharPinyinQuestion({
  item,
  showPinyin,
  result,
  onAnswer,
}: {
  item: CharPinyinItem;
  showPinyin: boolean;
  result?: QuestionResult;
  onAnswer: (r: QuestionResult) => void;
}) {
  const t = useTr();
  const [value, setValue] = useState("");
  const submit = () => {
    const given = value.trim();
    if (!given) return;
    onAnswer({ correct: normalize(given) === normalize(item.answer), given });
  };
  const full = `${item.before}${item.answer}${item.after}`;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-center gap-x-1 gap-y-3 rounded-xl border border-border bg-card px-4 py-8 text-2xl">
        <ZhText text={item.before} showPinyin={showPinyin} />
        <span className="inline-flex flex-col items-center">
          <span className="font-sans text-base font-medium text-primary">{item.pinyin}</span>
          <span
            className={cn(
              "hanzi min-w-12 border-b-2 px-2 text-center",
              result ? (result.correct ? "border-emerald-500 text-emerald-600 dark:text-emerald-400" : "border-destructive text-destructive") : "border-primary"
            )}
          >
            {result ? String(result.given) : " "}
          </span>
        </span>
        <ZhText text={item.after} showPinyin={showPinyin} />
      </div>
      {!result ? (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <Input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={t(`Write the character (${item.pinyin})`, `Écris le caractère (${item.pinyin})`)}
            className="hanzi text-lg"
            autoComplete="off"
            lang="zh-CN"
            aria-label={t("Missing character", "Caractère manquant")}
          />
          <Button type="submit" disabled={!value.trim()}>
            {t("Submit", "Valider")}
          </Button>
        </form>
      ) : (
        <>
          <Verdict correct={result.correct}>
            {!result.correct && (
              <span className="ml-1">
                — {t("the answer was", "il fallait")} <span className="hanzi text-lg">{item.answer}</span>
              </span>
            )}
          </Verdict>
          <div className="flex items-start justify-between gap-2 rounded-lg border border-border bg-muted/40 p-4">
            <div>
              <ZhText text={full} showPinyin className="text-lg" />
              <p className="text-sm italic">{item.fr}</p>
            </div>
            <ListenButton text={full} />
          </div>
        </>
      )}
    </div>
  );
}

function ReorderQuestion({
  item,
  result,
  onAnswer,
}: {
  item: ReorderItem;
  result?: QuestionResult;
  onAnswer: (r: QuestionResult) => void;
}) {
  const t = useTr();
  const [picked, setPicked] = useState<number[]>([]);
  const sentence = picked.map((i) => item.words[i]).join("");
  const submit = () => {
    const correct = item.answers.some((a) => normalize(a) === normalize(sentence));
    onAnswer({ correct, given: sentence });
  };
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">{t("Tap the words in order to write the sentence.", "Touche les mots dans l'ordre pour écrire la phrase.")}</p>
      <div className="flex flex-wrap justify-center gap-2 rounded-xl border border-border bg-card p-4">
        {item.words.map((w, i) => (
          <button
            key={i}
            type="button"
            disabled={picked.includes(i) || !!result}
            onClick={() => setPicked((p) => [...p, i])}
            className="hanzi rounded-md border border-input bg-background px-3 py-2 text-xl transition-colors hover:border-primary disabled:opacity-30"
          >
            {w}
          </button>
        ))}
      </div>
      <div className="flex min-h-14 items-center gap-2 rounded-lg border-2 border-dashed border-primary/40 px-4 py-2">
        <span className="hanzi flex-1 text-2xl">{sentence || <span className="text-base text-muted-foreground">{t("Your sentence…", "Ta phrase…")}</span>}</span>
        {!result && picked.length > 0 && (
          <Button type="button" variant="ghost" size="icon" onClick={() => setPicked((p) => p.slice(0, -1))} aria-label={t("Remove the last word", "Retirer le dernier mot")}>
            <Delete className="h-4 w-4" />
          </Button>
        )}
      </div>
      {!result ? (
        <Button type="button" onClick={submit} disabled={picked.length !== item.words.length}>
          {t("Submit", "Valider")}
        </Button>
      ) : (
        <>
          <Verdict correct={result.correct} />
          <div className="flex items-start justify-between gap-2 rounded-lg border border-border bg-muted/40 p-4">
            <div>
              <ZhText text={item.answers[0]} showPinyin className="text-lg" />
              {item.answers.length > 1 && (
                <p className="hanzi text-sm text-muted-foreground">{t("Also correct:", "Aussi correct :")} {item.answers.slice(1).join(" / ")}</p>
              )}
              <p className="text-sm italic">{item.fr}</p>
            </div>
            <ListenButton text={item.answers[0]} />
          </div>
        </>
      )}
    </div>
  );
}

function MakeSentenceQuestion({
  item,
  picture,
  level,
  showPinyin,
  result,
  onAnswer,
}: {
  item: MakeSentenceItem;
  /** HSK 4-5 "look at the picture": what the picture shows. */
  picture?: string;
  level: ExerciseLevel;
  showPinyin: boolean;
  result?: QuestionResult;
  onAnswer: (r: QuestionResult) => void;
}) {
  const t = useTr();
  const [value, setValue] = useState("");
  const [check, setCheck] = useState<SentenceCheck | null>(null);
  const [selfCheck, setSelfCheck] = useState(false);
  const [hint, setHint] = useState(false);
  const structure = item.kind === "structure";
  const wordPinyin = useMemo(() => item.pinyin || toPinyin(item.word), [item.pinyin, item.word]);
  const grade = useMutation({
    mutationFn: () =>
      structure
        ? checkStructure(level, item.word, value.trim(), item.meaning)
        : checkSentence(level, item.word, value.trim(), item.translation),
    retry: 0,
    onSuccess: (res) => {
      setCheck(res);
      onAnswer({ correct: res.correct, given: value.trim() });
    },
    onError: () => setSelfCheck(true),
  });
  const error =
    grade.error instanceof ApiError ? grade.error.detail : grade.error ? t("The correction failed.", "La correction a échoué.") : null;
  const meaning = structure ? item.meaning : item.translation;

  return (
    <div className="flex flex-col gap-4">
      {picture && <div className="rounded-lg border-2 border-dashed border-border p-4 text-center italic">🖼 {picture}</div>}
      <div className="flex flex-col items-center gap-1 rounded-xl border border-border bg-card px-4 py-6 text-center">
        <p className="text-sm text-muted-foreground">
          {structure
            ? t("Write a sentence with the structure:", "Écris une phrase avec la structure :")
            : t("Write a sentence with:", "Écris une phrase avec :")}
        </p>
        <p className={cn("hanzi", structure ? "text-3xl sm:text-4xl" : "text-4xl")}>{item.word}</p>
        {structure && item.history && item.history !== "passed" && (
          <span className="rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground">
            {item.history === "new" ? t("Never practised", "Jamais travaillée") : t("Missed last time", "Ratée la dernière fois")}
          </span>
        )}
        {!structure && (showPinyin || hint || result) && <p className="text-sm text-muted-foreground">{wordPinyin}</p>}
        {(hint || result) && meaning && <p className="text-sm italic text-muted-foreground">{meaning}</p>}
        {!hint && !result && (
          <Button variant="ghost" size="sm" onClick={() => setHint(true)} className="mt-1 text-muted-foreground">
            <Lightbulb className="h-4 w-4" />
            {structure ? t("Hint: the meaning", "Indice : le sens") : t("Hint: pinyin and meaning", "Indice : pinyin et sens")}
          </Button>
        )}
      </div>
      <textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        disabled={!!result}
        rows={2}
        lang="zh-CN"
        maxLength={120}
        placeholder={t("Your sentence in Chinese…", "Ta phrase en chinois…")}
        className="hanzi w-full rounded-md border border-input bg-background px-3 py-2 text-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-80"
        aria-label={t("Your sentence", "Ta phrase")}
      />
      {!result && !selfCheck && (
        <Button type="button" onClick={() => grade.mutate()} disabled={!value.trim() || grade.isPending}>
          {grade.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {grade.isPending ? t("Correcting…", "Correction…") : t("Have Claude correct it", "Faire corriger par Claude")}
        </Button>
      )}
      {!result && selfCheck && (
        <div className="flex flex-col gap-3 rounded-lg border border-border bg-muted/40 p-4">
          {error && (
            <p className="text-sm text-destructive">
              {error} {item.reference
                ? t("Compare it yourself with the model sentence:", "Compare toi-même avec la phrase modèle :")
                : t("Judge your sentence yourself:", "Juge toi-même ta phrase :")}
            </p>
          )}
          {item.reference && (
            <>
              <ZhText text={item.reference} showPinyin className="text-lg" />
              <p className="text-sm italic">{item.fr}</p>
            </>
          )}
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant="outline" onClick={() => onAnswer({ correct: true, given: value.trim() })}>
              {t("My sentence is right", "Ma phrase est juste")}
            </Button>
            <Button type="button" variant="outline" onClick={() => onAnswer({ correct: false, given: value.trim() })}>
              {t("It is wrong", "Elle est fausse")}
            </Button>
          </div>
        </div>
      )}
      {result && (
        <>
          <Verdict correct={result.correct} />
          {check && (
            <div className="flex flex-col gap-1 rounded-lg border border-border bg-muted/40 p-4">
              {!check.correct && (
                <>
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{t("Correction", "Correction")}</p>
                  <p className="hanzi text-lg">{check.corrected}</p>
                  {check.pinyin && <p className="text-sm text-muted-foreground">{check.pinyin}</p>}
                </>
              )}
              {check.translation && <p className="text-sm italic">{check.translation}</p>}
              {check.explanation && <p className="text-sm">{check.explanation}</p>}
            </div>
          )}
          {structure && !result.correct && item.pattern && (
            <div className="flex flex-col gap-1 rounded-lg border border-primary/30 bg-primary/5 p-4">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{t("The structure", "La structure")}</p>
              <p className="hanzi text-base">{item.pattern}</p>
              {item.example && (
                <div className="mt-1 flex items-start justify-between gap-2">
                  <div>
                    <ZhText text={item.example.zh} showPinyin className="text-lg" />
                    <p className="text-sm italic">{item.example.fr}</p>
                  </div>
                  <ListenButton text={item.example.zh} />
                </div>
              )}
            </div>
          )}
          {check && !check.correct && check.model && (
            <div className="flex items-start justify-between gap-2 rounded-lg border border-border bg-card p-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{t("Model sentence (Claude)", "Phrase modèle (Claude)")}</p>
                <p className="hanzi text-lg">{check.model}</p>
                {check.model_pinyin && <p className="text-sm text-muted-foreground">{check.model_pinyin}</p>}
                {check.model_translation && <p className="text-sm italic">{check.model_translation}</p>}
              </div>
              <ListenButton text={check.model} />
            </div>
          )}
          {item.reference && (
            <div className="flex items-start justify-between gap-2 rounded-lg border border-border bg-card p-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{t("Model sentence", "Phrase modèle")}</p>
                <ZhText text={item.reference} showPinyin className="text-lg" />
                <p className="text-sm italic">{item.fr}</p>
              </div>
              <ListenButton text={item.reference} />
            </div>
          )}
        </>
      )}
    </div>
  );
}

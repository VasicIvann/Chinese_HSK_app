"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Eye, EyeOff, Lightbulb, Lock, LockOpen } from "lucide-react";
import { useState } from "react";

import { ListenButton } from "@/components/listen-button";
import { RatingButtons } from "@/components/quiz/rating-buttons";
import { WordStudyTools } from "@/components/quiz/word-study-tools";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { DueEntry, RatingEnum } from "@/lib/api/types";
import { usePinyinLock } from "@/lib/hsk-version";
import type { QuizMode } from "@/lib/hooks/use-quiz-session";
import { messages, useT } from "@/lib/i18n";
import { COMMON } from "@/lib/i18n/common";
import { hanziMatches, pinyinMatches } from "@/lib/pinyin";
import { cn } from "@/lib/utils";

type Props = {
  entry: DueEntry;
  mode: QuizMode;
  onRate: (rating: RatingEnum, meta?: { userInput?: string; inputCorrect?: boolean }) => void;
};

const M = messages({
  en: {
    modes: { "auto-assess": "Self-assessment", "pinyin-input": "Type the pinyin", "hanzi-input": "Write the word in hanzi" },
    lockedTitle: "The pinyin stays visible on every card. Click to unlock it.",
    locked: "Pinyin locked",
    shown: "Pinyin shown",
    hint: "Pinyin hint",
    always: "Always show pinyin",
    exHanzi: "E.g. 你好",
    exPinyin: "E.g. ni hao",
    answerHanzi: "Your answer in hanzi",
    answerPinyin: "Your answer in pinyin",
    synonym: (syn: string, hanzi: string, pinyin: string) =>
      `Accepted: ${syn} has this meaning too. The word on the card was ${hanzi} (${pinyin}).`,
    correct: "Correct!",
    expectedWord: (w: string) => `Expected word: ${w}`,
    expectedPinyin: (p: string) => `Expected pinyin: ${p}`,
    hideSolution: "Hide the solution",
    showSolution: "Show the solution",
    howDidItGo: "How well did you know this word?",
  },
  fr: {
    modes: { "auto-assess": "Auto-évaluation", "pinyin-input": "Tape le pinyin", "hanzi-input": "Écris le mot en hanzi" },
    lockedTitle: "Le pinyin reste affiché sur toutes les cartes. Clique pour le déverrouiller.",
    locked: "Pinyin verrouillé",
    shown: "Pinyin affiché",
    hint: "Indice pinyin",
    always: "Toujours afficher le pinyin",
    exHanzi: "Ex. : 你好",
    exPinyin: "Ex. : ni hao",
    answerHanzi: "Ta réponse en hanzi",
    answerPinyin: "Ta réponse en pinyin",
    synonym: (syn: string, hanzi: string, pinyin: string) =>
      `Accepté : ${syn} a aussi ce sens. Le mot de la carte était ${hanzi} (${pinyin}).`,
    correct: "Bonne réponse !",
    expectedWord: (w: string) => `Mot attendu : ${w}`,
    expectedPinyin: (p: string) => `Pinyin attendu : ${p}`,
    hideSolution: "Masquer la solution",
    showSolution: "Afficher la solution",
    howDidItGo: "Connaissais-tu ce mot\u00a0?",
  },
});

export function QuizQuestion({ entry, mode, onRate }: Props) {
  const [pinyinHintVisible, setPinyinHintVisible] = useState(false);
  const [hintVisible, setHintVisible] = useState(false);
  const [input, setInput] = useState("");
  const [checked, setChecked] = useState<null | { correct: boolean; value: string; synonym?: string }>(null);
  // The word is being written from memory, under the card: it must not be readable above.
  const [wordHidden, setWordHidden] = useState(false);
  const pinyinLock = usePinyinLock();
  const t = useT(M);
  const c = useT(COMMON);
  const typing = mode !== "auto-assess";
  const hanziMode = mode === "hanzi-input";
  // The lock would give the answer away when the pinyin itself has to be typed.
  const pinyinLocked = mode !== "pinyin-input" && pinyinLock.locked;
  // Hanzi mode: the characters (and everything that shows them: audio, examples,
  // drawings) stay hidden until the answer is checked or the solution is shown.
  const hanziRevealed = !hanziMode || !!checked || hintVisible;

  // Reset transient state when the question changes (adjusting state during
  // render, as React recommends instead of an effect for derived resets).
  const [prevEntryId, setPrevEntryId] = useState(entry.id);
  if (entry.id !== prevEntryId) {
    setPrevEntryId(entry.id);
    setPinyinHintVisible(false);
    setHintVisible(false);
    setInput("");
    setChecked(null);
    setWordHidden(false);
  }

  const handleCheck = () => {
    if (hanziMode) {
      // Another HSK word with the same meaning answers the prompt too.
      const exact = hanziMatches(input, entry.hanzi);
      const synonym = exact ? undefined : entry.synonyms?.find((word) => hanziMatches(input, word));
      setChecked({ correct: exact || !!synonym, value: input, synonym });
    } else {
      setChecked({ correct: pinyinMatches(input, entry.pinyin), value: input });
    }
    setHintVisible(true);
  };

  const handleAutoRate = (rating: RatingEnum) => {
    if (typing && checked) {
      onRate(rating, { userInput: checked.value, inputCorrect: checked.correct });
    } else {
      onRate(rating);
    }
  };

  // "Show the solution" implies the pinyin is also revealed.
  const showPinyin = !pinyinLocked && (pinyinHintVisible || hintVisible);
  const pinyinHintButtons = pinyinLocked ? (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={() => pinyinLock.setLocked(false)}
      aria-pressed
      title={t.lockedTitle}
      className="text-primary"
    >
      <Lock className="mr-1 h-4 w-4" />
      {t.locked}
    </Button>
  ) : (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setPinyinHintVisible((v) => !v)}
        disabled={hintVisible}
        className="text-muted-foreground"
      >
        <Lightbulb className="mr-1 h-4 w-4" />
        {pinyinHintVisible || hintVisible ? t.shown : t.hint}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => pinyinLock.setLocked(true)}
        aria-pressed={false}
        aria-label={t.always}
        title={t.always}
        className="h-8 w-8 text-muted-foreground"
      >
        <LockOpen className="h-4 w-4" />
      </Button>
    </>
  );

  const shownWord = wordHidden ? "？".repeat([...entry.hanzi].length) : entry.hanzi;

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={entry.id}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -12 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
        className="flex flex-col items-center gap-6"
      >
        <div className="flex flex-col items-center gap-2 text-center">
          {hanziMode ? (
            <>
              <p className="text-3xl font-semibold sm:text-4xl" data-testid="prompt-translation">
                {entry.translation}
              </p>
              {entry.alt_translations && entry.alt_translations !== entry.translation && (
                <p className="max-w-md text-sm text-muted-foreground">{entry.alt_translations}</p>
              )}
            </>
          ) : (
            <p className={cn("hanzi text-6xl font-normal tracking-wide sm:text-7xl", wordHidden && "text-muted-foreground/40")}>
              {shownWord}
            </p>
          )}
          {pinyinLocked && (
            <p className="text-xl font-medium" data-testid="locked-pinyin">
              {entry.pinyin}
            </p>
          )}
          <p className="text-sm text-muted-foreground">{t.modes[mode]}</p>
        </div>

        {typing && (
          <div className="w-full max-w-md">
            <div className="flex items-center gap-2">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={hanziMode ? t.exHanzi : t.exPinyin}
                aria-label={hanziMode ? t.answerHanzi : t.answerPinyin}
                lang={hanziMode ? "zh-CN" : undefined}
                className={hanziMode ? "hanzi text-lg" : undefined}
                onKeyDown={(e) => {
                  // Enter also validates the IME candidate: only check once composition is over.
                  if (e.key === "Enter" && !e.nativeEvent.isComposing && !checked) {
                    e.preventDefault();
                    if (input.trim()) handleCheck();
                  }
                }}
                autoFocus
                disabled={!!checked}
                inputMode="text"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
              />
              <Button type="button" onClick={handleCheck} disabled={!input.trim() || !!checked}>
                {c.check}
              </Button>
            </div>
            {checked && (
              <p
                className={`mt-2 text-sm font-medium ${
                  checked.correct ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"
                }`}
              >
                {checked.synonym
                  ? t.synonym(checked.synonym, entry.hanzi, entry.pinyin)
                  : checked.correct
                    ? t.correct
                    : hanziMode
                      ? t.expectedWord(entry.hanzi)
                      : t.expectedPinyin(entry.pinyin)}
              </p>
            )}
          </div>
        )}

        <div className="flex flex-col items-center gap-3">
          <div className="flex flex-wrap items-center justify-center gap-2">
            {hanziRevealed && <ListenButton text={entry.hanzi} label={c.listen} rate={0.8} />}
            {mode !== "pinyin-input" && pinyinHintButtons}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setHintVisible((v) => !v)}
              className="text-muted-foreground"
            >
              {hintVisible ? <EyeOff className="mr-1 h-4 w-4" /> : <Eye className="mr-1 h-4 w-4" />}
              {hintVisible ? t.hideSolution : t.showSolution}
            </Button>
          </div>

          {(showPinyin || hintVisible) && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.15 }}
              className="text-center"
            >
              {hanziMode && hintVisible && (
                <p className="hanzi text-5xl font-normal tracking-wide" data-testid="solution-hanzi">
                  {shownWord}
                </p>
              )}
              {showPinyin && <p className="text-lg font-medium">{entry.pinyin}</p>}
              {hintVisible && !hanziMode && (
                <>
                  <p className="text-base text-muted-foreground">{entry.translation}</p>
                  {entry.alt_translations && entry.alt_translations !== entry.translation && (
                    <p className="mt-1 text-xs text-muted-foreground">{entry.alt_translations}</p>
                  )}
                </>
              )}
            </motion.div>
          )}
        </div>

        <div className="w-full pt-2">
          <p className="mb-2 text-center text-sm text-muted-foreground">
            {t.howDidItGo}
          </p>
          <RatingButtons onRate={handleAutoRate} />
        </div>

        {hanziRevealed && (
          <WordStudyTools
            key={entry.id}
            entry={entry}
            pinyinShown={showPinyin || pinyinLocked}
            meaningShown={hintVisible || hanziMode}
            wordHidden={wordHidden}
            onHideWord={setWordHidden}
            onRate={(rating) => {
              // The next card starts at its top.
              window.scrollTo({ top: 0 });
              handleAutoRate(rating);
            }}
          />
        )}
      </motion.div>
    </AnimatePresence>
  );
}

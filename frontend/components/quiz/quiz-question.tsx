"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Eye, EyeOff, Lightbulb, Lock, LockOpen } from "lucide-react";
import { useEffect, useState } from "react";

import { ListenButton } from "@/components/listen-button";
import { RatingButtons } from "@/components/quiz/rating-buttons";
import { WordStudyTools } from "@/components/quiz/word-study-tools";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { DueEntry, RatingEnum } from "@/lib/api/types";
import { usePinyinLock } from "@/lib/hsk-version";
import type { QuizMode } from "@/lib/hooks/use-quiz-session";
import { hanziMatches, pinyinMatches } from "@/lib/pinyin";

type Props = {
  entry: DueEntry;
  mode: QuizMode;
  onRate: (rating: RatingEnum, meta?: { userInput?: string; inputCorrect?: boolean }) => void;
};

const MODE_LABEL: Record<QuizMode, string> = {
  "auto-assess": "Auto-évaluation",
  "pinyin-input": "Tape le pinyin",
  "hanzi-input": "Écris le mot en hanzi",
};

export function QuizQuestion({ entry, mode, onRate }: Props) {
  const [pinyinHintVisible, setPinyinHintVisible] = useState(false);
  const [hintVisible, setHintVisible] = useState(false);
  const [input, setInput] = useState("");
  const [checked, setChecked] = useState<null | { correct: boolean; value: string; synonym?: string }>(null);
  const pinyinLock = usePinyinLock();
  const typing = mode !== "auto-assess";
  const hanziMode = mode === "hanzi-input";
  // The lock would give the answer away when the pinyin itself has to be typed.
  const pinyinLocked = mode !== "pinyin-input" && pinyinLock.locked;
  // Hanzi mode: the characters (and everything that shows them: audio, examples,
  // drawings) stay hidden until the answer is checked or the solution is shown.
  const hanziRevealed = !hanziMode || !!checked || hintVisible;

  // Reset transient state when the question changes.
  useEffect(() => {
    setPinyinHintVisible(false);
    setHintVisible(false);
    setInput("");
    setChecked(null);
  }, [entry.id]);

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
      title="Le pinyin reste affiché sur toutes les cartes. Clique pour le déverrouiller."
      className="text-primary"
    >
      <Lock className="mr-1 h-4 w-4" />
      Pinyin verrouillé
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
        {pinyinHintVisible || hintVisible ? "Pinyin affiché" : "Indice pinyin"}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => pinyinLock.setLocked(true)}
        aria-pressed={false}
        aria-label="Toujours afficher le pinyin"
        title="Toujours afficher le pinyin"
        className="h-8 w-8 text-muted-foreground"
      >
        <LockOpen className="h-4 w-4" />
      </Button>
    </>
  );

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
            <p className="hanzi text-6xl font-normal tracking-wide sm:text-7xl">{entry.hanzi}</p>
          )}
          {pinyinLocked && (
            <p className="text-xl font-medium" data-testid="locked-pinyin">
              {entry.pinyin}
            </p>
          )}
          <p className="text-sm text-muted-foreground">{MODE_LABEL[mode]}</p>
        </div>

        {typing && (
          <div className="w-full max-w-md">
            <div className="flex items-center gap-2">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={hanziMode ? "Ex. : 你好" : "Ex. : ni hao"}
                aria-label={hanziMode ? "Ta réponse en hanzi" : "Ta réponse en pinyin"}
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
                Vérifier
              </Button>
            </div>
            {checked && (
              <p
                className={`mt-2 text-sm font-medium ${
                  checked.correct ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"
                }`}
              >
                {checked.synonym
                  ? `Accepté : ${checked.synonym} a aussi ce sens. Le mot de la carte était ${entry.hanzi} (${entry.pinyin}).`
                  : checked.correct
                  ? "Bonne réponse !"
                  : hanziMode
                    ? `Mot attendu : ${entry.hanzi}`
                    : `Pinyin attendu : ${entry.pinyin}`}
              </p>
            )}
          </div>
        )}

        <div className="flex flex-col items-center gap-3">
          <div className="flex flex-wrap items-center justify-center gap-2">
            {hanziRevealed && <ListenButton text={entry.hanzi} label="Écouter" rate={0.8} />}
            {mode !== "pinyin-input" && pinyinHintButtons}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setHintVisible((v) => !v)}
              className="text-muted-foreground"
            >
              {hintVisible ? <EyeOff className="mr-1 h-4 w-4" /> : <Eye className="mr-1 h-4 w-4" />}
              {hintVisible ? "Masquer la solution" : "Afficher la solution"}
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
                  {entry.hanzi}
                </p>
              )}
              {showPinyin && <p className="text-lg font-medium">{entry.pinyin}</p>}
              {hintVisible && !hanziMode && (
                <>
                  <p className="text-base text-muted-foreground">{entry.translation}</p>
                  {entry.alt_translations && (
                    <p className="mt-1 text-xs text-muted-foreground">{entry.alt_translations}</p>
                  )}
                </>
              )}
            </motion.div>
          )}
        </div>

        <div className="w-full pt-2">
          <p className="mb-2 text-center text-sm text-muted-foreground">
            Comment t&apos;as senti sur ce mot ?
          </p>
          <RatingButtons onRate={handleAutoRate} />
        </div>

        {hanziRevealed && <WordStudyTools key={entry.id} entry={entry} />}
      </motion.div>
    </AnimatePresence>
  );
}

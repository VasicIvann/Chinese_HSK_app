"use client";

import { BookOpen, Brain, Repeat2, Route, type LucideIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import type { BoardMode } from "@/components/handwriting/hanzi-board";
import { WriteCard } from "@/components/handwriting/handwriting-session";
import { RatingButtons } from "@/components/quiz/rating-buttons";
import { SpeakCard, type SpeakingMode } from "@/components/speaking/speaking-session";
import { postWordPractice } from "@/lib/api/exercises";
import type { DueEntry, RatingEnum } from "@/lib/api/types";
import { messages, useT } from "@/lib/i18n";
import { recognitionWanted } from "@/lib/pronunciation/recognition";
import { micSupported } from "@/lib/pronunciation/recorder";
import { toToneWord, type ToneWord } from "@/lib/tones";
import { cn } from "@/lib/utils";

export type PracticeKind = "write" | "speak";
type Mode = BoardMode | SpeakingMode;

const M = messages({
  en: {
    choose: { write: "How do you want to write it?", speak: "How do you want to say it?" },
    modes: {
      guided: { title: "With the model", text: "The character shows through: you trace it." },
      memory: { title: "From memory", text: "The word is hidden: you write it alone." },
      repeat: { title: "Listen and repeat", text: "You hear the word, then you say it." },
      read: { title: "Read aloud", text: "You say the word without help." },
    },
    noMic: "This browser cannot use the microphone. Try a recent Chrome, Safari, Edge or Firefox.",
    known: "Did you know this word?",
    notGraded: "The tones of this word cannot be checked.",
  },
  fr: {
    choose: { write: "Comment veux-tu l'écrire ?", speak: "Comment veux-tu le dire ?" },
    modes: {
      guided: { title: "Avec le modèle", text: "Le caractère apparaît en transparence : tu le repasses." },
      memory: { title: "De tête", text: "Le mot est caché : tu l'écris tout seul." },
      repeat: { title: "Écoute et répète", text: "Tu entends le mot, puis tu le dis." },
      read: { title: "Lis à voix haute", text: "Tu dis le mot sans aide." },
    },
    noMic: "Ce navigateur ne peut pas utiliser le micro. Essaie un Chrome, Safari, Edge ou Firefox récent.",
    known: "Connaissais-tu ce mot\u00a0?",
    notGraded: "Les tons de ce mot ne peuvent pas être vérifiés.",
  },
});

const ICONS: Record<Mode, LucideIcon> = { guided: Route, memory: Brain, repeat: Repeat2, read: BookOpen };

type Props = {
  kind: PracticeKind;
  entry: DueEntry;
  pinyinShown: boolean;
  meaningShown: boolean;
  /** Writing from memory: the card above must not show the word meanwhile. */
  onHideWord: (hidden: boolean) => void;
  onClose: () => void;
  /** Rates the word of the card, from the foot of the exercise. */
  onRate: (rating: RatingEnum) => void;
};

/** The exercises of Handwriting and Speaking, for the word of the quiz card only. */
export function WordPractice({ kind, entry, pinyinShown, meaningShown, onHideWord, onClose, onRate }: Props) {
  const t = useT(M);
  const word = useMemo(() => toToneWord(entry), [entry]);
  const [mode, setMode] = useState<Mode | null>(null);
  const panel = useRef<HTMLElement>(null);
  const exercise = useRef<HTMLDivElement>(null);

  // Closed or passed on to the next word while writing from memory.
  useEffect(() => () => onHideWord(false), [onHideWord]);

  // It opens at the bottom of the card, often below the edge of a phone.
  useEffect(() => {
    panel.current?.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
  }, []);

  // The keyboard then goes to the exercise, no longer to the button just used.
  useEffect(() => {
    if (!mode) return;
    exercise.current?.focus({ preventScroll: true });
    exercise.current?.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
  }, [mode]);

  if (kind === "speak" && (!word || !micSupported())) {
    return (
      <p role="status" className="rounded-xl bg-muted/60 px-4 py-3 text-center text-sm">
        {word ? t.noMic : t.notGraded}
      </p>
    );
  }

  // Nothing to listen to when a voice would read the word in another way (see SpeakCard).
  const modes: Mode[] = kind === "write" ? ["guided", "memory"] : word?.audioSafe ? ["repeat", "read"] : ["read"];
  const footer = (
    <div className="flex w-full max-w-md flex-col gap-1.5 pt-1">
      <p className="text-center text-xs text-muted-foreground">{t.known}</p>
      <RatingButtons compact onRate={onRate} />
    </div>
  );
  const choose = (next: Mode) => {
    if (next === mode) return;
    onHideWord(next === "memory");
    setMode(next);
  };

  return (
    <section ref={panel} className="flex scroll-my-4 flex-col gap-4" aria-label={t.choose[kind]}>
      {!mode && <p className="text-center text-sm text-muted-foreground">{t.choose[kind]}</p>}
      <div className={cn("mx-auto grid w-full gap-2 sm:gap-3", modes.length > 1 ? "grid-cols-2" : "max-w-sm")}>
        {modes.map((m) => {
          const Icon = ICONS[m];
          return (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => choose(m)}
              className={cn(
                "flex flex-col gap-1 rounded-2xl border-2 bg-card p-4 text-left text-card-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                mode === m ? "border-primary" : "border-border hover:border-primary/50",
                mode && "items-center justify-center px-2 py-2.5 text-sm"
              )}
            >
              <span className="flex items-center gap-2 font-semibold">
                <Icon className={cn("shrink-0 text-primary", mode ? "h-4 w-4" : "h-5 w-5")} aria-hidden />
                {t.modes[m].title}
              </span>
              {!mode && <span className="text-sm text-muted-foreground">{t.modes[m].text}</span>}
            </button>
          );
        })}
      </div>
      {mode && (
        <div ref={exercise} tabIndex={-1} className="scroll-my-4 outline-none">
          {mode === "guided" || mode === "memory" ? (
            <Writing key={mode} mode={mode} entry={entry} word={word} {...{ pinyinShown, meaningShown, onHideWord, onClose, footer }} />
          ) : (
            word && <Speaking key={mode} mode={mode} word={word} {...{ pinyinShown, meaningShown, onClose, footer }} />
          )}
        </div>
      )}
    </section>
  );
}

type Shown = { pinyinShown: boolean; meaningShown: boolean; onClose: () => void; footer: ReactNode };

function Writing({
  mode,
  entry,
  word,
  pinyinShown,
  meaningShown,
  onHideWord,
  onClose,
  footer,
}: Shown & { mode: BoardMode; entry: DueEntry; word: ToneWord | null; onHideWord: (hidden: boolean) => void }) {
  const memory = mode === "memory";
  const { id } = entry;
  const solo = useMemo(
    () => ({
      // From memory, they say which word to write.
      hidePinyin: !memory && !pinyinShown,
      hideMeaning: !memory && !meaningShown,
      onFirst: (correct: boolean) => {
        postWordPractice({ entry_id: id, mode, correct }).catch(() => undefined);
      },
      onWriting: (writing: boolean) => onHideWord(memory && writing),
    }),
    [memory, pinyinShown, meaningShown, id, mode, onHideWord]
  );
  return <WriteCard mode={mode} word={word ?? { ...entry, syllables: [] }} last onNext={onClose} solo={solo} footer={footer} />;
}

function Speaking({ mode, word, pinyinShown, meaningShown, onClose, footer }: Shown & { mode: SpeakingMode; word: ToneWord }) {
  const [recognise] = useState(recognitionWanted);
  // Saved at the first good try, or when the exercise is closed: a try that failed can still be made better.
  const tries = useRef<"none" | "missed" | "saved">("none");
  const { id } = word;
  const save = useCallback(
    (correct: boolean) => {
      tries.current = "saved";
      postWordPractice({ entry_id: id, mode, correct }).catch(() => undefined);
    },
    [id, mode]
  );
  useEffect(
    () => () => {
      if (tries.current === "missed") save(false);
    },
    [save]
  );
  const solo = useMemo(
    () => ({
      hidePinyin: !pinyinShown,
      hideMeaning: !meaningShown,
      onTry: (good: boolean) => {
        if (tries.current === "saved") return;
        if (good) save(true);
        else tries.current = "missed";
      },
    }),
    [pinyinShown, meaningShown, save]
  );
  return <SpeakCard mode={mode} word={word} recognise={recognise} last onNext={onClose} solo={solo} footer={footer} />;
}

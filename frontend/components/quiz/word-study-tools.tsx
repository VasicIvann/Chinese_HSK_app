"use client";

import { useQuery } from "@tanstack/react-query";
import { Images, Mic, PenLine } from "lucide-react";
import { useState } from "react";

import { WordExamples } from "@/components/quiz/word-examples";
import { WordPractice, type PracticeKind } from "@/components/quiz/word-practice";
import { Button } from "@/components/ui/button";
import { DrawingThumbs, wordDrawingsKey } from "@/components/writing/drawing-thumbs";
import { getWordDrawings } from "@/lib/api/endpoints";
import type { DueEntry, RatingEnum } from "@/lib/api/types";
import { messages, useT } from "@/lib/i18n";

const M = messages({
  en: {
    write: "Practise writing",
    speak: "Practise speaking",
    hide: "Hide my drawings",
    show: (n: number) => `See my drawings (${n})`,
  },
  fr: {
    write: "S'entraîner à écrire",
    speak: "S'entraîner à parler",
    hide: "Masquer mes dessins",
    show: (n: number) => `Voir mes dessins (${n})`,
  },
});

type Props = {
  entry: DueEntry;
  /** What the card has already shown: the exercises give away nothing more. */
  pinyinShown: boolean;
  meaningShown: boolean;
  wordHidden: boolean;
  onHideWord: (hidden: boolean) => void;
  onRate: (rating: RatingEnum) => void;
};

/**
 * Everything under a quiz card: example sentences, and the word to write by hand or to say, right
 * there. Mount with `key={entry.id}`: rating the word closes it all.
 */
export function WordStudyTools({ entry, pinyinShown, meaningShown, wordHidden, onHideWord, onRate }: Props) {
  const t = useT(M);
  const [open, setOpen] = useState<PracticeKind | null>(null);
  const [showDrawings, setShowDrawings] = useState(false);

  // Drawings saved with the former drawing pad.
  const drawingsQuery = useQuery({
    queryKey: wordDrawingsKey(entry.id),
    queryFn: () => getWordDrawings(entry.id),
  });
  const drawings = drawingsQuery.data ?? [];

  return (
    <WordExamples
      entry={entry}
      hideWord={wordHidden}
      actions={
        // Side by side, even on a small phone.
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
          {(["write", "speak"] as const).map((kind) => {
            const Icon = kind === "write" ? PenLine : Mic;
            return (
              <Button
                key={kind}
                type="button"
                variant={open === kind ? "secondary" : "outline"}
                className="gap-1.5 px-1 text-[13px] sm:gap-2 sm:px-4 sm:text-sm"
                onClick={() => setOpen((o) => (o === kind ? null : kind))}
                aria-expanded={open === kind}
              >
                <Icon className="h-4 w-4" />
                {t[kind]}
              </Button>
            );
          })}
        </div>
      }
      secondaryActions={
        drawings.length > 0 && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => setShowDrawings((v) => !v)}
            aria-expanded={showDrawings}
            className="text-muted-foreground"
          >
            <Images className="h-4 w-4" />
            {showDrawings ? t.hide : t.show(drawings.length)}
          </Button>
        )
      }
    >
      {open && (
        <WordPractice
          key={open}
          kind={open}
          entry={entry}
          pinyinShown={pinyinShown}
          meaningShown={meaningShown}
          onHideWord={onHideWord}
          onClose={() => setOpen(null)}
          onRate={onRate}
        />
      )}
      {showDrawings && !wordHidden && drawings.length > 0 && <DrawingThumbs drawings={drawings} hanzi={entry.hanzi} />}
    </WordExamples>
  );
}

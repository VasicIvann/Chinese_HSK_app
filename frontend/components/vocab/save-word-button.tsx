"use client";

import { Star } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { type SavedWord, useSavedWords, useToggleSavedWord } from "@/lib/api/saved-words";
import { messages, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const M = messages({
  en: {
    save: "Save this word",
    unsave: "Remove from saved words",
    // No hanzi here: in hanzi-input mode it would give the answer away.
    saved: "Word saved. Find it under Account.",
    removed: "Word removed from your saved words.",
    failed: "Could not update your saved words. Try again.",
  },
  fr: {
    save: "Sauvegarder ce mot",
    unsave: "Retirer des mots sauvegardés",
    saved: "Mot sauvegardé. Retrouve-le dans Compte.",
    removed: "Mot retiré de tes mots sauvegardés.",
    failed: "Impossible de mettre à jour tes mots sauvegardés. Réessaie.",
  },
});

type Props = {
  entry: { id: number; hanzi: string; pinyin: string; translation: string };
  /** Show a short confirmation toast (off in lists, where the change is visible in place). */
  announce?: boolean;
  className?: string;
};

/** Star toggle that saves a word to the user's list. */
export function SaveWordButton({ entry, announce = true, className }: Props) {
  const t = useT(M);
  const { data } = useSavedWords();
  const toggle = useToggleSavedWord();
  const saved = data?.some((w) => w.entry_id === entry.id) ?? false;

  function onClick() {
    const word: SavedWord = {
      entry_id: entry.id,
      hanzi: entry.hanzi,
      pinyin: entry.pinyin,
      translation: entry.translation,
      level: data?.find((w) => w.entry_id === entry.id)?.level ?? null,
      saved_at: new Date().toISOString(),
    };
    const save = !saved;
    toggle.mutate(
      { word, save },
      {
        onSuccess: () => {
          if (announce) toast.success(save ? t.saved : t.removed, { duration: 2500 });
        },
        onError: () => toast.error(t.failed),
      }
    );
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={onClick}
      aria-pressed={saved}
      aria-label={saved ? t.unsave : t.save}
      title={saved ? t.unsave : t.save}
      className={cn("h-8 w-8 shrink-0", className)}
      data-testid="save-word"
    >
      <Star
        className={cn("h-5 w-5 transition-colors", saved ? "fill-amber-400 text-amber-500" : "text-muted-foreground")}
      />
    </Button>
  );
}

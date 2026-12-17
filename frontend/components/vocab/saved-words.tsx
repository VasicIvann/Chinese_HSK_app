"use client";

import { Download, Play, Star } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { ListenButton } from "@/components/listen-button";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { savedWordsCsv, type SavedWord, useSavedWords, useToggleSavedWord } from "@/lib/api/saved-words";
import { messages, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const M = messages({
  en: {
    title: "Saved words",
    count: (n: number) => (n === 1 ? "1 word saved." : n === 0 ? "No word saved." : `${n} words saved.`),
    how: "Words you starred during vocabulary sessions. Click a star to remove a word; it stays here, faded, until you leave the page, so you can put it back.",
    empty: "No saved words yet. During a vocabulary session, click the star at the top right to keep a word here.",
    unsave: "Remove from saved words",
    restore: "Save this word again",
    removedNote: "Removed",
    failed: "Could not load your saved words.",
    review: "Review these words",
    exportCsv: "Export as CSV (Anki)",
  },
  fr: {
    title: "Mots sauvegardés",
    count: (n: number) => (n === 0 ? "Aucun mot sauvegardé." : n === 1 ? "1 mot sauvegardé." : `${n} mots sauvegardés.`),
    how: "Les mots que tu as marqués d’une étoile pendant le vocabulaire. Clique sur une étoile pour retirer un mot : il reste affiché en grisé jusqu’à ce que tu quittes la page, pour pouvoir le remettre.",
    empty: "Aucun mot sauvegardé pour l’instant. Pendant une session de vocabulaire, clique sur l’étoile en haut à droite pour garder un mot ici.",
    unsave: "Retirer des mots sauvegardés",
    restore: "Sauvegarder à nouveau",
    removedNote: "Retiré",
    failed: "Impossible de charger tes mots sauvegardés.",
    review: "Réviser ces mots",
    exportCsv: "Exporter en CSV (Anki)",
  },
});

/** Account section: the saved words, with unsave / save-again in place. */
export function SavedWordsSection() {
  const t = useT(M);
  const query = useSavedWords();
  const toggle = useToggleSavedWord();
  // Words removed on this visit: kept on screen (faded) so they can be put back.
  const [removed, setRemoved] = useState<Record<number, SavedWord>>({});

  const rows = useMemo(() => {
    const current = query.data ?? [];
    const ids = new Set(current.map((w) => w.entry_id));
    const gone = Object.values(removed).filter((w) => !ids.has(w.entry_id));
    return [...current, ...gone].sort((a, b) => b.saved_at.localeCompare(a.saved_at));
  }, [query.data, removed]);
  const savedCount = query.data?.length ?? 0;

  function unsave(word: SavedWord) {
    setRemoved((r) => ({ ...r, [word.entry_id]: word }));
    toggle.mutate({ word, save: false });
  }

  function restore(word: SavedWord) {
    setRemoved((r) => {
      const next = { ...r };
      delete next[word.entry_id];
      return next;
    });
    toggle.mutate({ word, save: true });
  }

  function exportCsv() {
    const blob = new Blob([savedWordsCsv(query.data ?? [])], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "saved-words.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Star className="h-5 w-5 fill-amber-400 text-amber-500" />
          {t.title}
        </CardTitle>
        <CardDescription>
          {rows.length > 0 ? `${t.count(savedCount)} ${t.how}` : null}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {savedCount > 0 && (
          <div className="flex flex-wrap gap-2">
            <Button asChild>
              <Link href="/comprehension?saved=1">
                <Play className="h-4 w-4" />
                {t.review}
              </Link>
            </Button>
            <Button type="button" variant="outline" onClick={exportCsv}>
              <Download className="h-4 w-4" />
              {t.exportCsv}
            </Button>
          </div>
        )}
        {query.isLoading ? (
          <div className="grid gap-2">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : query.isError ? (
          <p className="text-sm text-muted-foreground">{t.failed}</p>
        ) : rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t.empty}</p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2" data-testid="saved-words">
            {rows.map((word) => {
              const isRemoved = word.entry_id in removed;
              return (
                <li
                  key={word.entry_id}
                  className={cn(
                    "flex items-center gap-3 rounded-lg border border-border px-3 py-2 transition-opacity",
                    isRemoved && "border-dashed opacity-55"
                  )}
                >
                  <span className="hanzi min-w-[3.5rem] text-2xl" lang="zh-CN">
                    {word.hanzi}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">
                      {word.pinyin}
                      {word.level ? <span className="ml-2 text-xs font-normal text-muted-foreground">HSK {word.level}</span> : null}
                      {isRemoved ? <span className="ml-2 text-xs font-normal text-muted-foreground">{t.removedNote}</span> : null}
                    </p>
                    <p className="truncate text-sm text-muted-foreground" title={word.translation}>
                      {word.translation}
                    </p>
                  </div>
                  <ListenButton text={word.hanzi} rate={0.8} />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 shrink-0"
                    aria-pressed={!isRemoved}
                    aria-label={isRemoved ? t.restore : t.unsave}
                    title={isRemoved ? t.restore : t.unsave}
                    onClick={() => (isRemoved ? restore(word) : unsave(word))}
                  >
                    <Star
                      className={cn("h-5 w-5", isRemoved ? "text-muted-foreground" : "fill-amber-400 text-amber-500")}
                    />
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

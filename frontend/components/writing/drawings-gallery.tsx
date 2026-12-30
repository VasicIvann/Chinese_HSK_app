"use client";

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { ChevronDown, ChevronUp, Loader2, PenLine } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DrawingThumbs, drawingGalleryKey, wordDrawingsKey } from "@/components/writing/drawing-thumbs";
import { getDrawingGallery, getWordDrawings } from "@/lib/api/endpoints";
import type { DrawingWordGroup } from "@/lib/api/types";
import { useTr } from "@/lib/i18n";

const PAGE_SIZE = 12;

function WordRow({ word }: { word: DrawingWordGroup }) {
  const [expanded, setExpanded] = useState(false);
  const t = useTr();
  const hasMore = word.count > word.drawings.length;
  const allQuery = useQuery({
    queryKey: wordDrawingsKey(word.entry_id),
    queryFn: () => getWordDrawings(word.entry_id),
    enabled: expanded,
  });
  const drawings = expanded && allQuery.data ? allQuery.data : word.drawings;

  return (
    <li className="flex flex-col gap-3 border-t border-border pt-4 first:border-t-0 first:pt-0 sm:flex-row sm:items-start">
      <div className="flex shrink-0 items-baseline gap-2 sm:w-40 sm:flex-col sm:gap-0.5">
        <span className="hanzi text-3xl font-normal">{word.hanzi}</span>
        <span className="text-sm">{word.pinyin}</span>
        <span className="truncate text-xs text-muted-foreground">
          {word.translation}
          {word.hsk_level ? ` · HSK ${word.hsk_level}` : ""}
        </span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
        <DrawingThumbs drawings={drawings} hanzi={word.hanzi} className="justify-start" />
        {hasMore && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
          >
            {expanded && allQuery.isFetching ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : expanded ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
            {expanded ? t("Show less", "Afficher moins") : t(`See all ${word.count} drawings`, `Voir les ${word.count} dessins`)}
          </Button>
        )}
      </div>
    </li>
  );
}

/** "My drawings" on the account page: handwriting practice grouped by word. */
export function DrawingsGallery() {
  const t = useTr();
  const query = useInfiniteQuery({
    queryKey: drawingGalleryKey,
    queryFn: ({ pageParam }) => getDrawingGallery(pageParam, PAGE_SIZE),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => (last.has_more ? pages.length * PAGE_SIZE : undefined),
  });

  const first = query.data?.pages[0];
  const words = query.data?.pages.flatMap((p) => p.words) ?? [];

  // Drawings come from the former drawing pad of the quiz: nothing to show to who never used it.
  if (!query.isError && words.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <PenLine className="h-5 w-5 text-primary" />
          {t("My drawings", "Mes dessins")}
        </CardTitle>
        <CardDescription>
          {first && first.total_drawings > 0
            ? t(
                `${first.total_drawings} drawing${first.total_drawings === 1 ? "" : "s"} of ${first.total_words} word${first.total_words === 1 ? "" : "s"}, newest first.`,
                `${first.total_drawings} dessin${first.total_drawings > 1 ? "s" : ""} sur ${first.total_words} mot${first.total_words > 1 ? "s" : ""}, du plus récent au plus ancien.`
              )
            : t("Your handwriting practice, grouped by word.", "Tes entraînements d'écriture, regroupés par mot.")}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {query.isError ? (
          <p className="text-sm text-muted-foreground">{t("Could not load your drawings.", "Impossible de charger tes dessins.")}</p>
        ) : (
          <div className="flex flex-col gap-4">
            <ul className="flex flex-col gap-4">
              {words.map((word) => (
                <WordRow key={word.entry_id} word={word} />
              ))}
            </ul>
            {query.hasNextPage && (
              <Button
                type="button"
                variant="outline"
                className="self-center"
                onClick={() => query.fetchNextPage()}
                disabled={query.isFetchingNextPage}
              >
                {query.isFetchingNextPage && <Loader2 className="h-4 w-4 animate-spin" />}
                {t("Load more words", "Charger plus de mots")}
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

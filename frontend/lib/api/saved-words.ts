"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiRequest } from "@/lib/api/client";
import { useLanguage } from "@/lib/i18n";

/** A word the user starred during a vocabulary session. */
export type SavedWord = {
  entry_id: number;
  hanzi: string;
  pinyin: string;
  translation: string;
  level: number | null;
  saved_at: string;
};

export function getSavedWords() {
  return apiRequest<SavedWord[]>("/v1/saved-words");
}

export function putSavedWord(entryId: number) {
  return apiRequest<SavedWord>(`/v1/saved-words/${entryId}`, { method: "PUT" });
}

export function deleteSavedWord(entryId: number) {
  return apiRequest<void>(`/v1/saved-words/${entryId}`, { method: "DELETE" });
}

const ROOT = ["saved-words"] as const;

/** The saved words; meanings come in the interface language. */
export function useSavedWords() {
  const { language } = useLanguage();
  return useQuery({ queryKey: [...ROOT, language], queryFn: getSavedWords, staleTime: 60_000 });
}

/** Save or unsave a word, updating every cached list right away. */
export function useToggleSavedWord() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ word, save }: { word: SavedWord; save: boolean }): Promise<void> => {
      if (save) await putSavedWord(word.entry_id);
      else await deleteSavedWord(word.entry_id);
    },
    onMutate: async ({ word, save }) => {
      await queryClient.cancelQueries({ queryKey: ROOT });
      const previous = queryClient.getQueriesData<SavedWord[]>({ queryKey: ROOT });
      queryClient.setQueriesData<SavedWord[]>({ queryKey: ROOT }, (old) => {
        if (!old) return old;
        const without = old.filter((w) => w.entry_id !== word.entry_id);
        return save ? [word, ...without] : without;
      });
      return { previous };
    },
    onError: (_error, _vars, context) => {
      context?.previous.forEach(([key, data]) => queryClient.setQueryData(key, data));
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ROOT }),
  });
}

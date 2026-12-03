"use client";

import { useCallback, useMemo, useState } from "react";

import type { DueEntry, RatingEnum } from "@/lib/api/types";

export type QuizMode = "auto-assess" | "pinyin-input" | "hanzi-input";

export type HistoryItem = {
  entry: DueEntry;
  rating: RatingEnum;
  userInput?: string;
  inputCorrect?: boolean;
  nextReviewAt?: string | null;
  stabilityDays?: number | null;
};

export type SessionState = {
  questions: DueEntry[];
  currentIndex: number;
  history: HistoryItem[];
  /** Entry being re-rated after going back one card (its first rating is to be replaced). */
  correcting: { entryId: number; previous: RatingEnum } | null;
};

/**
 * In-memory state machine for one quiz session. The optimistic UI logic lives
 * here: a `recordRating()` call advances the index immediately so the next
 * question renders before any network request resolves.
 */
export function useQuizSession(initialQuestions: DueEntry[]) {
  const [state, setState] = useState<SessionState>({
    questions: initialQuestions,
    currentIndex: 0,
    history: [],
    correcting: null,
  });

  const currentEntry = state.questions[state.currentIndex];
  const isFinished = state.currentIndex >= state.questions.length;
  const progress = state.questions.length
    ? Math.min((state.currentIndex + 1) / state.questions.length, 1)
    : 0;

  const recordRating = useCallback(
    (
      rating: RatingEnum,
      meta?: { userInput?: string; inputCorrect?: boolean }
    ) => {
      setState((prev) => {
        const entry = prev.questions[prev.currentIndex];
        if (!entry) return prev;
        const item: HistoryItem = {
          entry,
          rating,
          userInput: meta?.userInput,
          inputCorrect: meta?.inputCorrect,
        };
        return {
          ...prev,
          currentIndex: prev.currentIndex + 1,
          history: [...prev.history, item],
          correcting: null,
        };
      });
    },
    []
  );

  const attachSnapshot = useCallback(
    (entryId: number, snapshot: { nextReviewAt: string | null; stabilityDays: number | null }) => {
      setState((prev) => ({
        ...prev,
        history: prev.history.map((item) =>
          item.entry.id === entryId
            ? {
                ...item,
                nextReviewAt: snapshot.nextReviewAt,
                stabilityDays: snapshot.stabilityDays,
              }
            : item
        ),
      }));
    },
    []
  );

  /** Back to the previous card to change its rating. One card only, not while already correcting. */
  const canGoBack = state.history.length > 0 && state.currentIndex > 0 && state.correcting === null;
  const goBack = useCallback(() => {
    setState((prev) => {
      const last = prev.history[prev.history.length - 1];
      if (!last || prev.currentIndex === 0 || prev.correcting) return prev;
      return {
        ...prev,
        currentIndex: prev.currentIndex - 1,
        history: prev.history.slice(0, -1),
        correcting: { entryId: last.entry.id, previous: last.rating },
      };
    });
  }, []);

  const reset = useCallback((newQuestions: DueEntry[]) => {
    setState({ questions: newQuestions, currentIndex: 0, history: [], correcting: null });
  }, []);

  const score = useMemo(
    () => state.history.filter((h) => h.rating === "good" || h.rating === "easy").length,
    [state.history]
  );

  return {
    state,
    currentEntry,
    isFinished,
    progress,
    score,
    recordRating,
    canGoBack,
    goBack,
    attachSnapshot,
    reset,
  };
}

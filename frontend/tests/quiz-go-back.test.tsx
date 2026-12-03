import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { DueEntry } from "@/lib/api/types";
import { useQuizSession } from "@/lib/hooks/use-quiz-session";

const entry = (id: number): DueEntry => ({
  id,
  quiz_id: 1,
  hanzi: `字${id}`,
  pinyin: "zì",
  translation: `mot ${id}`,
  alt_translations: null,
  tags: null,
});

const QUESTIONS = [entry(1), entry(2), entry(3)];

describe("useQuizSession — back to the previous word", () => {
  it("cannot go back before the first rating", () => {
    const { result } = renderHook(() => useQuizSession(QUESTIONS));
    expect(result.current.canGoBack).toBe(false);
  });

  it("goes back one word, then replaces its rating", () => {
    const { result } = renderHook(() => useQuizSession(QUESTIONS));
    act(() => result.current.recordRating("good"));
    act(() => result.current.recordRating("hard"));
    expect(result.current.state.currentIndex).toBe(2);

    act(() => result.current.goBack());
    expect(result.current.currentEntry?.id).toBe(2);
    expect(result.current.state.correcting).toEqual({ entryId: 2, previous: "hard" });
    expect(result.current.state.history.map((h) => h.rating)).toEqual(["good"]);
    // One word only: no second step back while correcting.
    expect(result.current.canGoBack).toBe(false);
    act(() => result.current.goBack());
    expect(result.current.currentEntry?.id).toBe(2);

    act(() => result.current.recordRating("easy"));
    expect(result.current.state.correcting).toBeNull();
    expect(result.current.currentEntry?.id).toBe(3);
    expect(result.current.state.history.map((h) => [h.entry.id, h.rating])).toEqual([
      [1, "good"],
      [2, "easy"],
    ]);
    expect(result.current.canGoBack).toBe(true);
  });

  it("can go back from the end of the session", () => {
    const { result } = renderHook(() => useQuizSession(QUESTIONS));
    act(() => result.current.recordRating("good"));
    act(() => result.current.recordRating("good"));
    act(() => result.current.recordRating("again"));
    expect(result.current.isFinished).toBe(true);
    act(() => result.current.goBack());
    expect(result.current.isFinished).toBe(false);
    expect(result.current.currentEntry?.id).toBe(3);
    expect(result.current.score).toBe(2);
  });
});

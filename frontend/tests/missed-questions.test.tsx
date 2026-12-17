import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { correctAnswer, givenAnswer, isWordLike, MissedQuestions } from "@/components/exercises/missed";
import type { ExerciseItem } from "@/lib/api/exercises";

const postAddByHanzi = vi.fn();
vi.mock("@/lib/api/endpoints", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/endpoints")>()),
  postAddByHanzi: (hanzi: string) => postAddByHanzi(hanzi),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const wordFill: ExerciseItem = {
  id: "2-word_fill-001",
  type: "word_fill",
  level: 2,
  options: ["认真", "机会", "因为"],
  items: [{ text: "他很（ ）。", fr: "Il est sérieux.", answer: 0 }],
};
const mcq: ExerciseItem = {
  id: "2-short_mcq-001",
  type: "short_mcq",
  level: 2,
  audio: [{ s: "n", t: "你去哪儿？" }],
  question: "他去哪儿？",
  fr: "Où va-t-il ?",
  question_fr: "Où va-t-il ?",
  options: ["他去学校。", "他去医院。"],
  options_fr: ["À l'école.", "À l'hôpital."],
  answer: 1,
};
const judge: ExerciseItem = {
  id: "2-pic_judge-001",
  type: "pic_judge",
  level: 2,
  audio: [{ s: "n", t: "下雪了。" }],
  fr: "Il neige.",
  picture: "Une rue sous la neige",
  answer: true,
};

describe("correctAnswer", () => {
  it("finds the correct answer and the word to review, per type", () => {
    expect(correctAnswer(wordFill)).toEqual({ correct: "认真", word: "认真" });
    // A whole sentence is not a word to add to spaced repetition.
    expect(correctAnswer(mcq)).toEqual({ correct: "他去医院。" });
    expect(correctAnswer(judge)).toEqual({ correct: "", judge: true });
    expect(
      correctAnswer({ id: "x", type: "char_pinyin", level: 2, before: "我", pinyin: "ài", after: "你。", answer: "爱", fr: "" })
    ).toEqual({ correct: "我爱你。", word: "爱" });
    expect(
      correctAnswer({
        id: "y",
        type: "make_sentence",
        level: 3,
        word: "虽然……，但是……",
        kind: "structure",
        reference: "虽然难，但是有意思。",
      })
    ).toEqual({ correct: "虽然难，但是有意思。", word: undefined });
  });

  it("reads back what the learner answered", () => {
    expect(givenAnswer(wordFill, 0, { correct: false, given: 1 })).toBe("机会");
    expect(givenAnswer(judge, 0, { correct: false, given: false })).toBe(false);
    expect(isWordLike("认真")).toBe(true);
    expect(isWordLike("他去医院。")).toBe(false);
    expect(isWordLike("chat")).toBe(false);
  });
});

function wrap(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe("MissedQuestions", () => {
  it("lists missed questions with the correct answer and an add-to-SRS button for words", async () => {
    postAddByHanzi.mockReset().mockResolvedValue({ hanzi: "认真" });
    wrap(
      <MissedQuestions
        missed={[
          { key: "a", number: 3, item: wordFill, result: { correct: false, given: 1 } },
          { key: "b", number: 5, item: judge, result: { correct: false, given: false } },
        ]}
      />
    );
    expect(screen.getByText("Questions à revoir")).toBeInTheDocument();
    expect(screen.getByText("Question 3")).toBeInTheDocument();
    expect(screen.getByText("机会")).toBeInTheDocument(); // your answer
    expect(screen.getByText("认真")).toBeInTheDocument(); // correct answer
    expect(screen.getByText("Vrai")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /ajouter 认真 à la répétition espacée/i }));
    await waitFor(() => expect(postAddByHanzi).toHaveBeenCalledWith("认真"));
    expect(await screen.findByText(/ajouté à la répétition espacée/i)).toBeInTheDocument();
  });

  it("congratulates when nothing was missed", () => {
    wrap(<MissedQuestions missed={[]} />);
    expect(screen.getByText(/aucune question ratée/i)).toBeInTheDocument();
  });
});

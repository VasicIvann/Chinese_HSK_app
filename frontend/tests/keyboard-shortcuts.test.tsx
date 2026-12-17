import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { choiceIndexForKey, isEditableTarget, JudgeChoices, TextChoices } from "@/components/exercises/choices";
import { ExerciseRunner } from "@/components/exercises/runner";
import type { ExerciseSet } from "@/lib/api/exercises";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

describe("choiceIndexForKey", () => {
  it("maps 1-4 and A-D (either case) to option indices", () => {
    expect([1, 2, 3, 4].map((n) => choiceIndexForKey(String(n), 4))).toEqual([0, 1, 2, 3]);
    expect(["a", "B", "c", "D"].map((k) => choiceIndexForKey(k, 4))).toEqual([0, 1, 2, 3]);
  });

  it("ignores out-of-range and unrelated keys", () => {
    expect(choiceIndexForKey("5", 4)).toBeNull();
    expect(choiceIndexForKey("e", 4)).toBeNull();
    expect(choiceIndexForKey("Enter", 4)).toBeNull();
    expect(choiceIndexForKey("0", 4)).toBeNull();
  });
});

describe("keyboard shortcuts on choice questions", () => {
  it("chooses with a number or letter key, and shows the desktop hint", () => {
    const onPick = vi.fn();
    render(
      <TextChoices options={["猫", "狗", "鸟", "鱼"]} state={{ given: null, answer: 1 }} onPick={onPick} showPinyin={false} />
    );
    expect(screen.getByText(/Touches 1 à 4 ou A à D/)).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "b" });
    expect(onPick).toHaveBeenCalledWith(1);
    fireEvent.keyDown(window, { key: "3" });
    expect(onPick).toHaveBeenCalledWith(2);
    fireEvent.keyDown(window, { key: "9" });
    expect(onPick).toHaveBeenCalledTimes(2);
  });

  it("does nothing while typing in a text field, nor once answered", () => {
    const onPick = vi.fn();
    const { rerender } = render(
      <>
        <input aria-label="texte" />
        <TextChoices options={["猫", "狗"]} state={{ given: null, answer: 0 }} onPick={onPick} showPinyin={false} />
      </>
    );
    fireEvent.keyDown(screen.getByLabelText("texte"), { key: "1" });
    expect(onPick).not.toHaveBeenCalled();
    expect(isEditableTarget(screen.getByLabelText("texte"))).toBe(true);
    expect(isEditableTarget(document.body)).toBe(false);

    rerender(<TextChoices options={["猫", "狗"]} state={{ given: 0, answer: 0 }} onPick={onPick} showPinyin={false} />);
    fireEvent.keyDown(window, { key: "2" });
    expect(onPick).not.toHaveBeenCalled();
  });

  it("true/false questions answer with 1/A and 2/B", () => {
    const onPick = vi.fn();
    render(<JudgeChoices state={{ given: null, answer: true }} onPick={onPick} />);
    fireEvent.keyDown(window, { key: "2" });
    expect(onPick).toHaveBeenCalledWith(false);
    fireEvent.keyDown(window, { key: "a" });
    expect(onPick).toHaveBeenCalledWith(true);
  });
});

const set: ExerciseSet = {
  version: "3.0",
  level: 2,
  section: "reading",
  part: "all",
  parts: [
    {
      part: "R1",
      numbers: "1-2",
      type: "read_mcq",
      count: 2,
      pinyin: false,
      title: "Titre",
      how: "",
      items: [1, 2].map((n) => ({
        id: `2-read_mcq-00${n}`,
        type: "read_mcq" as const,
        level: 2,
        text: `Texte ${n}`,
        fr: `Texte ${n}`,
        question: "问题？",
        question_fr: "Question ?",
        options: ["猫", "狗", "鸟"],
        options_fr: ["chat", "chien", "oiseau"],
        answer: 0,
      })),
    },
  ],
};

describe("Enter in the exercise runner", () => {
  it("answers with a key, then Enter moves to the next question", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <ExerciseRunner set={set} onExit={() => undefined} />
      </QueryClientProvider>
    );
    expect(await screen.findByText(/Texte 1/)).toBeInTheDocument();
    // Enter before answering does nothing.
    fireEvent.keyDown(document.body, { key: "Enter" });
    expect(screen.getByText(/Texte 1/)).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "1" });
    expect(await screen.findByText("Bonne réponse")).toBeInTheDocument();

    fireEvent.keyDown(document.body, { key: "Enter" });
    expect(await screen.findByText(/Texte 2/)).toBeInTheDocument();
  });
});

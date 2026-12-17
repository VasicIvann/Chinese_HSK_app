import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { PracticePage } from "@/components/exercises/practice-page";
import { ExerciseRunner } from "@/components/exercises/runner";
import type { ExerciseSet } from "@/lib/api/exercises";

const postExerciseResult = vi.fn();
const getCatalog = vi.fn();
const getDictationSet = vi.fn();
const play = vi.fn(() => null);

vi.mock("@/lib/api/exercises", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/exercises")>()),
  postExerciseResult: (...a: unknown[]) => postExerciseResult(...a),
  getCatalog: (...a: unknown[]) => getCatalog(...a),
  getDictationSet: (...a: unknown[]) => getDictationSet(...a),
}));
vi.mock("@/lib/api/endpoints", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/endpoints")>()),
  getAccountSettings: async () => ({ hsk_version: "3.0", pinyin_locked: false }),
}));
vi.mock("@/lib/speech", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/speech")>()),
  useScriptPlayer: () => ({ play, stop: vi.fn(), playing: false, supported: true }),
}));
vi.mock("@/components/listen-button", () => ({ ListenButton: () => null }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));

const DICTATION: ExerciseSet = {
  version: "3.0",
  level: 1,
  section: "listening",
  part: "D",
  parts: [
    {
      part: "D",
      numbers: "1-2",
      type: "dictation",
      count: 2,
      pinyin: false,
      title: "Dictée : écris la phrase entendue",
      how: "…",
      items: [
        { id: "dict-a", type: "dictation", level: 1, text: "我喝茶。", fr: "Je bois du thé.", history: "new" },
        { id: "dict-b", type: "dictation", level: 1, text: "今天很冷。", fr: "Il fait froid aujourd'hui.", history: "failed" },
      ],
    },
  ],
};

function wrap(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

const box = () => screen.getByLabelText("La phrase entendue");

beforeEach(() => {
  postExerciseResult.mockReset().mockResolvedValue({});
  play.mockClear();
});

describe("sentence dictation", () => {
  it("plays the sentence twice, hides it, then corrects each character and saves the score", async () => {
    vi.useFakeTimers();
    wrap(<ExerciseRunner set={DICTATION} onExit={() => undefined} />);
    expect(screen.getByText(/Dictée · question 1/)).toBeInTheDocument();
    vi.advanceTimersByTime(400);
    vi.useRealTimers();
    expect(play).toHaveBeenCalledWith([{ s: "n", t: "我喝茶。" }], { times: 2, rate: 0.85 });
    expect(screen.queryByText("Je bois du thé.")).not.toBeInTheDocument();

    fireEvent.change(box(), { target: { value: "我喝茶" } });
    fireEvent.keyDown(box(), { key: "Enter" });
    expect(screen.getByText("Phrase parfaite")).toBeInTheDocument();
    expect(screen.getByText("Je bois du thé.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /question suivante/i }));

    expect(screen.getByText("Ratée la dernière fois")).toBeInTheDocument();
    fireEvent.change(box(), { target: { value: "今天天冷" } });
    fireEvent.click(screen.getByRole("button", { name: "Vérifier" }));
    expect(screen.getByText("3 caractères justes sur 4")).toBeInTheDocument();
    expect(screen.getByLabelText("Ce que tu as écrit")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /voir mon score/i }));

    await waitFor(() =>
      expect(postExerciseResult).toHaveBeenCalledWith({
        section: "listening",
        version: "3.0",
        level: 1,
        part: "D",
        answers: [
          { id: "dict-a", correct: true },
          { id: "dict-b", correct: false },
        ],
      })
    );
  });

  it("does not submit while the input method is composing", () => {
    wrap(<ExerciseRunner set={DICTATION} onExit={() => undefined} />);
    fireEvent.change(box(), { target: { value: "wo" } });
    fireEvent.keyDown(box(), { key: "Enter", isComposing: true });
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(box()).toBeInTheDocument();
  });

  it("the Pinyin box shows the sentence's pinyin as a hint", () => {
    wrap(<ExerciseRunner set={DICTATION} onExit={() => undefined} />);
    expect(screen.queryByTestId("dictation-pinyin")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: "Pinyin" }));
    expect(screen.getByTestId("dictation-pinyin")).toHaveTextContent("wǒ hē chá");
  });

  it("the Listening page offers a dictation series", async () => {
    getCatalog.mockResolvedValue({
      version: "3.0",
      level: 1,
      section: "listening",
      parts: [
        { part: "L1", numbers: "1-5", type: "pic_choice", count: 5, pinyin: false, title: "Écoute la phrase", how: "…", available: 15, attempts: 0, last: null, best: null },
      ],
      dictation: { available: 44, new: 40, attempts: 1, last: { score: 7, total: 10, at: "2026-12-01" }, best: { score: 7, total: 10 } },
    });
    getDictationSet.mockResolvedValue(DICTATION);
    wrap(<PracticePage section="listening" />);
    expect(await screen.findByText("Dictée de phrases")).toBeInTheDocument();
    expect(screen.getByText(/44 phrases à ce niveau · 40 jamais faites/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /commencer une dictée/i }));
    expect(await screen.findByLabelText("La phrase entendue")).toBeInTheDocument();
    expect(getDictationSet).toHaveBeenCalled();
  });
});

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { HandwritingSession, wellWritten } from "@/components/handwriting/handwriting-session";
import { toToneWord } from "@/lib/tones";

vi.mock("@/lib/api/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/client")>()),
  apiRequest: () => new Promise(() => undefined),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

type Quiz = { onMistake: () => void; onCorrectStroke: (s: { strokeNum: number }) => void; onComplete: () => void };
const boards: { char: string; showOutline: boolean; quiz: Quiz }[] = [];
vi.mock("hanzi-writer", () => ({
  default: {
    create: (_: HTMLElement, char: string, options: { showOutline: boolean }) => ({
      quiz: (quiz: Quiz) => boards.push({ char, showOutline: options.showOutline, quiz }),
      cancelQuiz: vi.fn(),
      animateCharacter: async () => undefined,
      highlightStroke: async () => undefined,
    }),
  },
}));

const words = [toToneWord({ id: 5, hanzi: "你好", pinyin: "nǐhǎo", translation: "bonjour" })!];
const last = () => boards[boards.length - 1];
/** Draws the current character with some wrong strokes. */
async function write(char: string, mistakes = 0) {
  await waitFor(() => expect(last()?.char).toBe(char));
  await act(async () => {
    for (let i = 0; i < mistakes; i++) last().quiz.onMistake();
    last().quiz.onCorrectStroke({ strokeNum: 0 });
    last().quiz.onComplete();
  });
}

beforeEach(() => {
  boards.length = 0;
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ strokes: Array(8).fill("M0 0"), medians: Array(8).fill([[0, 0]]) }))));
});

const session = (mode: "guided" | "memory", onFinish = vi.fn()) => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <HandwritingSession mode={mode} words={words} title="x" onExit={vi.fn()} onRestart={vi.fn()} onFinish={onFinish} />
    </QueryClientProvider>
  );
  return onFinish;
};

describe("handwriting session", () => {
  it("writes each character of the word and reports it", async () => {
    const onFinish = session("guided");
    await write("你", 1);
    expect(boards[0].showOutline).toBe(true);
    await write("好");
    expect(await screen.findByText("Bien écrit !")).toBeInTheDocument();
    expect(screen.getByText("1 trait raté")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Voir mon score" }));
    expect(await screen.findByText("Mots bien écrits : 1 sur 1")).toBeInTheDocument();
    expect(onFinish).toHaveBeenCalledExactlyOnceWith([{ id: "5", correct: true }]);
  });

  it("from memory: characters hidden, help costs the word, a second try does not change it", async () => {
    const onFinish = session("memory");
    await waitFor(() => expect(last()?.char).toBe("你"));
    expect(last().showOutline).toBe(false);
    expect(screen.queryByText("你")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Trait suivant" }));
    await write("你");
    await write("好");
    expect(await screen.findByText("Réécris-le pour bien le retenir.")).toBeInTheDocument();
    boards.length = 0;
    fireEvent.click(screen.getByRole("button", { name: "Le réécrire" }));
    await write("你");
    await write("好");
    expect(await screen.findByText("Aucune erreur !")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Voir mon score" }));
    await waitFor(() => expect(onFinish).toHaveBeenCalledWith([{ id: "5", correct: false }]));
  });

  it("accepts one wrong stroke in four", () => {
    expect(wellWritten({ strokes: 12, mistakes: 3, hints: 0 }, "guided")).toBe(true);
    expect(wellWritten({ strokes: 12, mistakes: 4, hints: 0 }, "guided")).toBe(false);
    expect(wellWritten({ strokes: 12, mistakes: 0, hints: 1 }, "memory")).toBe(false);
  });
});

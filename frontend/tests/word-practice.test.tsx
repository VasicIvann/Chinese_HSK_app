import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { QuizQuestion } from "@/components/quiz/quiz-question";
import type { DueEntry } from "@/lib/api/types";
import { startTake } from "@/lib/pronunciation/recorder";
import { scoreWord } from "@/lib/pronunciation/score";

const getWordDrawings = vi.fn();
vi.mock("@/lib/api/endpoints", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/endpoints")>()),
  getWordExamples: () => Promise.resolve([]),
  postGenerateExample: vi.fn(),
  getWordDrawings: (id: number) => getWordDrawings(id),
}));
const apiRequest = vi.fn();
vi.mock("@/lib/api/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/client")>()),
  apiRequest: (...args: unknown[]) => apiRequest(...args),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/lib/pronunciation/recorder", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/pronunciation/recorder")>()),
  micSupported: () => true,
  startTake: vi.fn(),
}));
vi.mock("@/lib/pronunciation/score", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/pronunciation/score")>()),
  scoreWord: vi.fn(),
}));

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

const base = { quiz_id: 1, alt_translations: null, tags: null };
const study: DueEntry = { ...base, id: 9, hanzi: "学习", pinyin: "xuéxí", translation: "étudier" };
const hello: DueEntry = { ...base, id: 10, hanzi: "你好", pinyin: "nǐhǎo", translation: "bonjour" };

const onRate = vi.fn();
function quiz(entry: DueEntry = study, mode: "auto-assess" | "pinyin-input" = "auto-assess") {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const ui = (e: DueEntry) => (
    <QueryClientProvider client={client}>
      <QuizQuestion entry={e} mode={mode} onRate={onRate} />
    </QueryClientProvider>
  );
  const { rerender } = render(ui(entry));
  return (next: DueEntry) => rerender(ui(next));
}

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const saved = () => apiRequest.mock.calls.filter(([url]) => url === "/v1/exercises/word").map(([, options]) => options.body);
const last = () => boards[boards.length - 1];
async function write(char: string, mistakes = 0) {
  await waitFor(() => expect(last()?.char).toBe(char));
  await act(async () => {
    for (let i = 0; i < mistakes; i++) last().quiz.onMistake();
    last().quiz.onCorrectStroke({ strokeNum: 0 });
    last().quiz.onComplete();
  });
}
const trace = { start: 0, end: 20, contour: [20, 20, 20, 20, 20, 20, 20, 20], voicedFrames: 20, db: -3 };
const heard = (score: number, verdict: "good" | "wrong") => ({
  score,
  median: 24,
  syllables: [
    { expected: 2 as const, heard: 2 as const, score: 90, verdict: "good" as const, trace },
    { expected: 2 as const, heard: verdict === "good" ? (2 as const) : (4 as const), score, verdict, trace },
  ],
});

beforeEach(() => {
  boards.length = 0;
  getWordDrawings.mockReset().mockResolvedValue([]);
  apiRequest.mockReset().mockImplementation((url: string) => (url === "/v1/exercises/word" ? Promise.resolve({}) : new Promise(() => undefined)));
  vi.mocked(startTake).mockImplementation(async () => ({ stop: vi.fn(), cancel: vi.fn(), done: Promise.resolve(new Float32Array(10)) }));
  vi.stubGlobal(
    "Audio",
    class {
      play = () => Promise.resolve();
      pause = () => undefined;
    }
  );
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) =>
      String(url).endsWith("words.txt")
        ? new Response("学习 你好")
        : new Response(JSON.stringify({ strokes: Array(8).fill("M0 0"), medians: Array(8).fill([[0, 0]]) }))
    )
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.removeItem("hsk.voice");
});

describe("writing the word of the quiz card", () => {
  it("offers the two ways to write; with the model, the answer stays hidden", async () => {
    quiz();
    click("S'entraîner à écrire");
    click(/Avec le modèle/);
    expect(screen.queryByText("étudier")).toBeNull();
    expect(screen.queryByText(/xué/)).toBeNull();
    await write("学");
    expect(last().showOutline).toBe(true);
    await write("习", 1);
    expect(await screen.findByText("Bien écrit !")).toBeInTheDocument();
    expect(saved()).toEqual([{ entry_id: 9, mode: "guided", correct: true }]);
    expect(screen.queryByText("étudier")).toBeNull();

    // Written again: the word is counted once.
    click("Le réécrire");
    await write("学");
    await write("习");
    fireEvent.click(await screen.findByRole("button", { name: "Fermer" }));
    expect(saved()).toHaveLength(1);
    expect(screen.queryByRole("button", { name: /Avec le modèle/ })).toBeNull();
  });

  it("from memory, hides the word on the card until it is written", async () => {
    quiz();
    expect(screen.getByText("学习")).toBeInTheDocument();
    click("S'entraîner à écrire");
    click(/De tête/);
    expect(screen.queryByText("学习")).toBeNull();
    expect(screen.getByText("？？")).toBeInTheDocument();
    expect(screen.getByText("étudier")).toBeInTheDocument(); // which word to write
    await write("学");
    expect(last().showOutline).toBe(false);
    await write("习");
    await waitFor(() => expect(screen.queryByText("？？")).toBeNull());
    click("Le réécrire");
    expect(screen.getByText("？？")).toBeInTheDocument();
    click("S'entraîner à écrire"); // closes it
    expect(screen.queryByText("？？")).toBeNull();
    expect(screen.getByText("学习")).toBeInTheDocument();
  });

  it("closes when the quiz goes on to the next word", async () => {
    const show = quiz();
    click("S'entraîner à écrire");
    click(/De tête/);
    show(hello);
    await waitFor(() => expect(screen.getByText("你好")).toBeInTheDocument());
    await waitFor(() => expect(screen.getAllByRole("button", { name: "S'entraîner à écrire" })).toHaveLength(1));
    expect(screen.queryByText("？？")).toBeNull();
    expect(screen.queryByRole("button", { name: /De tête/ })).toBeNull();
  });

  it("rates the word from the foot of the exercise", async () => {
    vi.stubGlobal("scrollTo", vi.fn());
    onRate.mockClear();
    quiz();
    expect(screen.getAllByRole("button", { name: /^Juste/ })).toHaveLength(1);
    click("S'entraîner à écrire");
    click(/Avec le modèle/);
    const ratings = screen.getAllByRole("button", { name: /^Juste/ });
    expect(ratings).toHaveLength(2);
    fireEvent.click(ratings[1]);
    expect(onRate).toHaveBeenCalledTimes(1);
    expect(onRate.mock.calls[0][0]).toBe("good");
    // The keyboard still rates once.
    fireEvent.keyDown(document.body, { key: "3" });
    expect(onRate).toHaveBeenCalledTimes(2);
  });

  it("keeps the drawings of the former pad", async () => {
    getWordDrawings.mockResolvedValue([
      { id: 1, entry_id: 9, image: "data:image/png;base64,AAAA", width: 512, height: 256, created_at: "2026-10-19T10:00:00" },
    ]);
    quiz();
    fireEvent.click(await screen.findByRole("button", { name: "Voir mes dessins (1)" }));
    expect(screen.getAllByAltText(/ton dessin de 学习/i)).toHaveLength(1);
  });
});

describe("saying the word of the quiz card", () => {
  it("replaces the writing, hides the answer, and saves the first good try", async () => {
    quiz();
    click("S'entraîner à écrire");
    click("S'entraîner à parler");
    expect(screen.queryByRole("button", { name: /De tête/ })).toBeNull();
    click(/Écoute et répète/);
    expect(screen.queryByText("xué")).toBeNull();
    expect(screen.queryByText("étudier")).toBeNull();
    expect(screen.queryByRole("button", { name: "Passer ce mot" })).toBeNull();

    vi.mocked(scoreWord).mockReturnValueOnce(heard(30, "wrong"));
    click("Parler");
    expect(await screen.findByText("Pas encore.")).toBeInTheDocument();
    expect(saved()).toEqual([]);
    vi.mocked(scoreWord).mockReturnValueOnce(heard(95, "good"));
    click("Le redire");
    expect(await screen.findByText("Tons parfaits !")).toBeInTheDocument();
    expect(saved()).toEqual([{ entry_id: 9, mode: "repeat", correct: true }]);
    click("Fermer");
    expect(saved()).toHaveLength(1);
  });

  it("saves a missed word when it is closed, and nothing when it was not said", async () => {
    const show = quiz();
    click("S'entraîner à parler");
    click(/Lis à voix haute/);
    click("S'entraîner à parler");
    expect(saved()).toEqual([]);

    click("S'entraîner à parler");
    click(/Lis à voix haute/);
    vi.mocked(scoreWord).mockReturnValueOnce(heard(30, "wrong"));
    click("Parler");
    expect(await screen.findByText("Pas encore.")).toBeInTheDocument();
    show(hello);
    await waitFor(() => expect(saved()).toEqual([{ entry_id: 9, mode: "read", correct: false }]));
  });

  it("leaves the space bar to the answer field of the quiz", async () => {
    quiz(study, "pinyin-input");
    click("S'entraîner à parler");
    click(/Lis à voix haute/);
    vi.mocked(startTake).mockClear();
    fireEvent.keyDown(screen.getAllByRole("textbox")[0], { key: " " });
    expect(startTake).not.toHaveBeenCalled();
    fireEvent.keyDown(document.body, { key: " " });
    await waitFor(() => expect(startTake).toHaveBeenCalledTimes(1));
  });

  it("offers no model for a character a voice reads in another way", () => {
    quiz({ ...study, id: 11, hanzi: "长", pinyin: "zhǎng", translation: "grandir" });
    click("S'entraîner à parler");
    expect(screen.queryByRole("button", { name: /Écoute et répète/ })).toBeNull();
    expect(screen.getByRole("button", { name: /Lis à voix haute/ })).toBeInTheDocument();
  });
});

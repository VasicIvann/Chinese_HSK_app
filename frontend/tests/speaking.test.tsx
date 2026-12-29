import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render as rtlRender, screen, waitFor } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ListenButton } from "@/components/listen-button";
import { SpeakingSession } from "@/components/speaking/speaking-session";
import { startTake } from "@/lib/pronunciation/recorder";
import { scoreWord } from "@/lib/pronunciation/score";
import { loadRecordedWords } from "@/lib/pronunciation/voices";
import { toToneWord, type ToneWord } from "@/lib/tones";

vi.mock("@/lib/api/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/client")>()),
  apiRequest: () => new Promise(() => undefined),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/lib/pronunciation/recorder", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/pronunciation/recorder")>()),
  startTake: vi.fn(),
}));
vi.mock("@/lib/pronunciation/score", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/pronunciation/score")>()),
  scoreWord: vi.fn(),
}));

const played: { src: string; rate: number }[] = [];
class FakeAudio {
  playbackRate = 1;
  onended: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(readonly src: string) {}
  play() {
    played.push({ src: this.src, rate: this.playbackRate });
    return Promise.resolve();
  }
  pause() {}
}

beforeEach(() => {
  played.length = 0;
  vi.stubGlobal("Audio", FakeAudio);
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) =>
      url.endsWith("words.txt")
        ? new Response("学习 你好")
        : new Response(JSON.stringify({ 学习: [[0, 20, -20, -30, -30, -20, 0, 20, 30, 40], [21, 40, -30, -30, -20, -10, 0, 0, 0, 0]] }))
    )
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.removeItem("hsk.voice");
});

const word = (id: number, hanzi: string, pinyin: string, translation: string) => toToneWord({ id, hanzi, pinyin, translation }) as ToneWord;
const render = (ui: ReactElement) => rtlRender(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);
const trace = { start: 0, end: 20, contour: [20, 20, 20, 20, 20, 20, 20, 20], voicedFrames: 20, db: -3 };
const heard = (score: number, verdict: "good" | "wrong") => ({
  score,
  median: 24,
  syllables: [
    { expected: 2 as const, heard: 2 as const, score: 90, verdict: "good" as const, trace },
    { expected: 2 as const, heard: verdict === "good" ? (2 as const) : (4 as const), score, verdict, trace },
  ],
});

describe("speaking session", () => {
  it("grades a take, keeps the best of several, and reports the words said", async () => {
    vi.mocked(startTake).mockImplementation(async () => ({ stop: vi.fn(), cancel: vi.fn(), done: Promise.resolve(new Float32Array(10)) }));
    const onFinish = vi.fn();
    render(
      <SpeakingSession mode="read" words={[word(7, "学习", "xuéxí", "étudier"), word(8, "你好", "nǐhǎo", "bonjour")]} title="Lis" recognise={false} onExit={vi.fn()} onRestart={vi.fn()} onFinish={onFinish} />
    );
    // Reading aloud: no pinyin before the word is said.
    expect(screen.queryByText("xué")).toBeNull();
    vi.mocked(scoreWord).mockReturnValueOnce(heard(30, "wrong"));
    fireEvent.click(screen.getByRole("button", { name: "Parler" }));
    expect(await screen.findByText("Pas encore.")).toBeInTheDocument();
    expect(screen.getAllByText("xué").length).toBeGreaterThan(0);
    expect(screen.getByText(/Pars du milieu/)).toBeInTheDocument();

    vi.mocked(scoreWord).mockReturnValueOnce(heard(95, "good"));
    fireEvent.click(screen.getByRole("button", { name: "Le redire" }));
    expect(await screen.findByText("Tons parfaits !")).toBeInTheDocument();
    vi.mocked(scoreWord).mockReturnValueOnce(heard(40, "wrong"));
    fireEvent.click(screen.getByRole("button", { name: "Le redire" }));
    expect(await screen.findByText("Meilleur essai : 95")).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("hsk.voice")!).count).toBe(2); // the last, wrong take taught nothing

    fireEvent.click(screen.getByRole("button", { name: "Mot suivant" }));
    fireEvent.click(await screen.findByRole("button", { name: "Passer ce mot" }));
    expect(await screen.findByText("Mots bien dits : 1 sur 2")).toBeInTheDocument();
    expect(onFinish).toHaveBeenCalledExactlyOnceWith([{ id: "7", correct: true }]);
  });

  it("explains a blocked microphone and an empty recording", async () => {
    render(<SpeakingSession mode="repeat" words={[word(7, "学习", "xuéxí", "étudier")]} title="x" recognise={false} onExit={vi.fn()} onRestart={vi.fn()} onFinish={vi.fn()} />);
    vi.mocked(startTake).mockRejectedValueOnce("denied");
    fireEvent.click(screen.getByRole("button", { name: "Parler" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Le micro est bloqué");
    vi.mocked(startTake).mockResolvedValueOnce({ stop: vi.fn(), cancel: vi.fn(), done: Promise.resolve(new Float32Array(10)) });
    vi.mocked(scoreWord).mockReturnValueOnce({ problem: "silent" });
    fireEvent.click(screen.getByRole("button", { name: "Parler" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Je n'ai rien entendu"));
    expect(screen.queryByRole("button", { name: "Voir mon score" })).toBeNull();
  });
});

describe("native recordings", () => {
  it("are played instead of the device's voice, slowed down when asked", async () => {
    await act(() => loadRecordedWords());
    render(
      <>
        <ListenButton text="学习" />
        <ListenButton text="你好" rate={0.5} />
      </>
    );
    fireEvent.click(screen.getByRole("button", { name: "Écouter 学习" }));
    fireEvent.click(screen.getByRole("button", { name: "Écouter 你好" }));
    expect(played.map((p) => p.src)).toEqual(["/voice/5b66-4e60.mp3", "/voice/4f60-597d.mp3"]);
    expect(played[0].rate).toBe(1);
    expect(played[1].rate).toBeCloseTo(0.588, 2);
  });
});

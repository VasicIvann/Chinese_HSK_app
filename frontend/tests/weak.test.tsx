import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { WeakCard } from "@/components/weak/weak-card";
import { WeakPage } from "@/components/weak/weak-page";
import type { WeakPoints, WeakWord } from "@/lib/api/weak";
import { weakTurns } from "@/lib/weak-session";

const calls: { path: string; body?: unknown }[] = [];
let data: WeakPoints;
vi.mock("@/lib/api/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/client")>()),
  apiRequest: async (path: string, options: { body?: unknown } = {}) => {
    calls.push({ path, body: options.body });
    if (path === "/v1/weak") return data;
    if (path === "/v1/exercises/word" || path === "/v1/srs/rate") return {};
    if (path.startsWith("/v1/examples") || path.startsWith("/v1/drawings")) return [];
    return new Promise(() => undefined);
  },
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const word = (id: number, hanzi: string, pinyin: string, translation: string, skills: WeakWord["skills"]): WeakWord => ({
  id, quiz_id: 1, hanzi, pinyin, translation, alt_translations: null, tags: null, skills,
});
const STUDY = word(9, "学习", "xuéxí", "étudier", { tones: 1 });
const HEALTH = word(10, "健康", "jiànkāng", "santé", { vocab: 0.8 });
const MILK = word(11, "牛奶", "niúnǎi", "lait", { vocab: 1, tones: 0.99, handwriting: 0.2 });

const wrap = (ui: React.ReactNode) => render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);

beforeEach(() => {
  calls.length = 0;
  data = {
    counts: { vocab: 1, tones: 1, speaking: 0, handwriting: 0 }, words: [STUDY, HEALTH],
    papers: [{ section: "listening", level: 3, rate: 0.52 }], grammar: [{ id: "2-10", title: "Le complément 得", level: 2, rate: 0.33 }],
  };
});

describe("the turns of a session", () => {
  it("takes each word once before its other weak skills, on what is asked for", () => {
    const pairs = (turns: ReturnType<typeof weakTurns>) => turns.map((t) => `${t.word.id}:${t.skill}`).sort();
    const all = ["vocab", "tones", "speaking", "handwriting"] as const;
    // Meaning was just worked on with 健康: 牛奶 leans towards its tones.
    expect(pairs(weakTurns([HEALTH, MILK], all, 2))).toEqual(["10:vocab", "11:tones"]);
    expect(pairs(weakTurns([HEALTH, MILK], all, 10))).toEqual(["10:vocab", "11:handwriting", "11:tones", "11:vocab"]);
    expect(pairs(weakTurns([HEALTH, MILK], ["handwriting"], 10))).toEqual(["11:handwriting"]);
    // Tones need syllables that can be told apart.
    expect(weakTurns([word(12, "嗯", "ǹg", "hum", { tones: 1 })], all, 10)).toEqual([]);
  });
});

describe("weak points", () => {
  it("shows the card of the quiz home only when there is enough", async () => {
    const { container, unmount } = wrap(<WeakCard />);
    await waitFor(() => expect(calls).toHaveLength(1));
    expect(container).toBeEmptyDOMElement();
    unmount();
    data = { ...data, words: [STUDY, HEALTH, MILK] };
    wrap(<WeakCard />);
    expect(await screen.findByRole("link", { name: /3 mots à renforcer/ })).toHaveAttribute("href", "/weak");
  });

  it("says so when there is nothing", async () => {
    data = { counts: { vocab: 0, tones: 0, speaking: 0, handwriting: 0 }, words: [], papers: [], grammar: [] };
    wrap(<WeakPage />);
    expect(await screen.findByText("Rien à renforcer pour l'instant")).toBeInTheDocument();
  });

  it("links to the papers and grammar points that go badly, on their level", async () => {
    wrap(<WeakPage />);
    const point = await screen.findByRole("link", { name: /Le complément 得/ });
    expect(point).toHaveAttribute("href", "/grammar?point=2-10");
    expect(point).toHaveTextContent("33 % de réussite");
    expect(screen.getByRole("link", { name: /Écoute/ })).toHaveAttribute("href", "/listening");
  });

  it("works on the skills left on, saves each answer and sums up", async () => {
    wrap(<WeakPage />);
    fireEvent.click(await screen.findByRole("button", { name: /Sens/ }));
    fireEvent.click(screen.getByRole("button", { name: "Commencer (1)" }));
    expect(screen.getByText("Donne le ton de chaque syllabe.")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "2" });
    fireEvent.keyDown(window, { key: "2" });
    expect(calls).toContainEqual({ path: "/v1/exercises/word", body: { entry_id: 9, mode: "tones", correct: true } });
    fireEvent.keyDown(window, { key: "Enter" });
    expect(await screen.findByText("1 juste sur 1")).toBeInTheDocument();
    expect(screen.getByText(/mǎnfēn/)).toBeInTheDocument();
    expect(calls.filter((c) => c.path === "/v1/exercises/word")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Revenir à mes points faibles" }));
    expect(await screen.findByText("Que veux-tu travailler ?")).toBeInTheDocument();
  });

  it("rates a meaning as in the quiz", async () => {
    data = { ...data, words: [HEALTH], counts: { vocab: 1, tones: 0, speaking: 0, handwriting: 0 } };
    wrap(<WeakPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Commencer (1)" }));
    fireEvent.click(await screen.findByRole("button", { name: /^Faux/ }));
    expect(calls).toContainEqual({ path: "/v1/srs/rate", body: { entry_id: 10, rating: "again", mode: "auto-assess" } });
    expect(await screen.findByText("0 juste sur 1")).toBeInTheDocument();
  });
});

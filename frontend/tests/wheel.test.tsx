import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { WheelCard } from "@/components/game/wheel-card";
import type { WheelPlace, WheelSpin, WheelState } from "@/lib/api/wheel";
import { doubledPlaces, luckOf, stepOf, stopAngle, toneOf } from "@/lib/game/wheel";

const coins = (n: number): WheelPlace => ({ coins: n, chest: null, odds: 10 });
const chest = (kind: NonNullable<WheelPlace["chest"]>): WheelPlace => ({ coins: 0, chest: kind, odds: 2 });
const PLACES = [coins(100), chest("bamboo"), coins(-100), coins(300), chest("lacquer"), coins(0), { ...coins(0), double: true }, coins(200), chest("jade"), coins(-500), coins(500), chest("dragon"), coins(1000)];
let state: WheelState;
let next: Partial<WheelSpin>;
const modes: string[] = [];
const onQuiz = vi.fn();
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/lib/api/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/client")>()),
  apiRequest: async (_path: string, options: { body?: { mode: string } } = {}) => {
    if (!options.body) return state;
    const { mode } = options.body;
    modes.push(mode);
    state = { ...state, free: false, paid_left: mode === "free" ? state.paid_left : state.paid_left - 1 };
    return { times: 1, change: 0, chest: null, ...next, state };
  },
}));

const wrap = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <WheelCard onQuiz={onQuiz} />
    </QueryClientProvider>
  );

beforeEach(() => {
  modes.length = 0;
  state = { free: true, paid_left: 5, prices: { again: 250 }, coins: 600, resets_at: "2026-12-31T00:00:00", places: PLACES };
  // Turns at once.
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("reduce"), addEventListener: vi.fn(), removeEventListener: vi.fn() }));
});
afterEach(() => void vi.unstubAllGlobals());

describe("where the wheel stops", () => {
  it("always goes forward, on the right place, never on an edge", () => {
    const STEP = stepOf(PLACES);
    for (let i = 0; i < 13; i++) {
      for (const [from, random] of [[0, 0], [1234.5, 0.999], [359.9, 0.5]] as const) {
        const to = stopAngle(from, i, STEP, () => random);
        expect(to - from).toBeGreaterThanOrEqual(6 * 360);
        const under = (((-to % 360) + 360) % 360) / STEP; // the place at the top
        const distance = Math.min(Math.abs(under - i), 13 - Math.abs(under - i));
        expect(distance).toBeLessThan(0.4);
      }
    }
  });

  it("has a colour and a luck for each prize", () => {
    expect(PLACES.map(toneOf)).toEqual(["coins", "chest", "loss", "coins", "chest", "empty", "double", "coins", "chest", "loss", "coins", "chest", "gold"]);
    const luck = (index: number) => luckOf({ index, chest: PLACES[index].chest, places: PLACES }).hanzi;
    expect([luck(12), luck(11), luck(0), luck(5), luck(9)]).toEqual(["大吉", "大吉", "吉", "平", "小凶"]);
    expect(doubledPlaces(PLACES)).toHaveLength(12); // Double does not come twice
  });
});

describe("the wheel of the day", () => {
  it("is closed until the quiz of the day is done", async () => {
    state = { ...state, quiz: { size: 20, done: 0, open: false } };
    const { unmount } = wrap();
    expect(await screen.findByText("Un quiz de 20 mots de révision, et tu peux la lancer.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Tourner" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Lancer le quiz" }));
    expect(onQuiz).toHaveBeenCalledTimes(1);
    unmount();
    state = { ...state, quiz: { size: 20, done: 8, open: false } };
    const half = wrap();
    expect(await screen.findByRole("button", { name: "Continuer" })).toBeInTheDocument();
    expect(screen.getByText("Encore 12 mots et tu peux la lancer.")).toBeInTheDocument();
    half.unmount();
    state = { ...state, quiz: { size: 20, done: 20, open: true } };
    wrap();
    expect(await screen.findByRole("button", { name: "Tourner" })).toBeInTheDocument();
  });

  it("gives a free spin, then sells others", async () => {
    next = { index: 3, change: 300 };
    wrap();
    fireEvent.click(await screen.findByRole("button", { name: "Tourner" }));
    fireEvent.click(await screen.findByRole("button", { name: "Lancer la roue" }));
    expect(await screen.findByText("+300 pièces")).toBeInTheDocument();
    expect(screen.getByText("Encore 5 relances aujourd'hui")).toBeInTheDocument();
    // It stops on Double, says so, then starts again with everything doubled.
    next = { index: 8, chest: "jade", times: 2 };
    fireEvent.click(screen.getByRole("button", { name: /Relancer/ }));
    expect(await screen.findByText("Double !")).toBeInTheDocument();
    expect(screen.queryByText(/Coffret de jade$/, { selector: "p" })).toBeNull();
    expect(await screen.findByText("2 × Coffret de jade", undefined, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Voir mes coffres" })).toHaveAttribute("href", "/cards");
    expect(modes).toEqual(["free", "again"]);
    fireEvent.click(screen.getByRole("button", { name: "Continuer" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(await screen.findByText("La roue revient demain")).toBeInTheDocument();
  });

  it("does not sell what one cannot pay, and shows the odds", async () => {
    state = { ...state, free: false, coins: 249 };
    wrap();
    fireEvent.click(await screen.findByRole("button", { name: /Rejouer/ }));
    expect(await screen.findByRole("button", { name: /Relancer/ })).toBeDisabled();
    expect(screen.getByText(/c'est pour s'amuser, pas pour s'enrichir/)).toBeInTheDocument();
  });

  it("stops after the last paid spin", async () => {
    state = { ...state, free: false, paid_left: 0 };
    wrap();
    expect(await screen.findByText("La roue revient demain")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("button")).toBeNull());
  });
});

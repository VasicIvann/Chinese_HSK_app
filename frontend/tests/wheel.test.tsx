import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { WheelCard } from "@/components/game/wheel-card";
import type { WheelPlace, WheelSpin, WheelState } from "@/lib/api/wheel";
import { luckOf, STEP, stopAngle, toneOf } from "@/lib/game/wheel";

const coins = (n: number): WheelPlace => ({ coins: n, chest: null, odds: 10 });
const chest = (kind: NonNullable<WheelPlace["chest"]>): WheelPlace => ({ coins: 0, chest: kind, odds: 2 });
const PLACES = [coins(100), chest("bamboo"), coins(-100), coins(300), chest("lacquer"), coins(0), coins(200), chest("jade"), coins(-500), coins(500), chest("dragon"), coins(1000)];
let state: WheelState;
let next: Partial<WheelSpin>;
const modes: string[] = [];
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/lib/api/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/client")>()),
  apiRequest: async (_path: string, options: { body?: { mode: string } } = {}) => {
    if (!options.body) return state;
    const { mode } = options.body;
    modes.push(mode);
    state = { ...state, free: false, paid_left: mode === "free" ? state.paid_left : state.paid_left - 1 };
    return { times: mode === "double" ? 2 : 1, change: 0, chest: null, ...next, state };
  },
}));

const wrap = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <WheelCard />
    </QueryClientProvider>
  );

beforeEach(() => {
  modes.length = 0;
  state = { free: true, paid_left: 5, prices: { again: 200, double: 400 }, coins: 450, resets_at: "2026-12-31T00:00:00", places: PLACES };
  // Turns at once.
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("reduce"), addEventListener: vi.fn(), removeEventListener: vi.fn() }));
});
afterEach(() => void vi.unstubAllGlobals());

describe("where the wheel stops", () => {
  it("always goes forward, on the right place, never on an edge", () => {
    for (let i = 0; i < 12; i++) {
      for (const [from, random] of [[0, 0], [1234.5, 0.999], [359.9, 0.5]] as const) {
        const to = stopAngle(from, i, () => random);
        expect(to - from).toBeGreaterThanOrEqual(6 * 360);
        const under = (((-to % 360) + 360) % 360) / STEP; // the place at the top
        const distance = Math.min(Math.abs(under - i), 12 - Math.abs(under - i));
        expect(distance).toBeLessThan(0.4);
      }
    }
  });

  it("has a colour and a luck for each prize", () => {
    expect(PLACES.map(toneOf)).toEqual(["coins", "chest", "loss", "coins", "chest", "empty", "coins", "chest", "loss", "coins", "chest", "gold"]);
    const luck = (index: number) => luckOf({ index, chest: PLACES[index].chest, places: PLACES }).hanzi;
    expect([luck(11), luck(10), luck(0), luck(5), luck(8)]).toEqual(["大吉", "大吉", "吉", "平", "小凶"]);
  });
});

describe("the wheel of the day", () => {
  it("gives a free spin, then sells others", async () => {
    next = { index: 3, change: 300 };
    wrap();
    fireEvent.click(await screen.findByRole("button", { name: "Tourner" }));
    fireEvent.click(await screen.findByRole("button", { name: "Lancer la roue" }));
    expect(await screen.findByText("+300 pièces")).toBeInTheDocument();
    expect(screen.getByText("Encore 5 relances aujourd'hui")).toBeInTheDocument();
    next = { index: 7, chest: "jade" };
    fireEvent.click(screen.getByRole("button", { name: /Tout ×2/ }));
    expect(await screen.findByText("2 × Coffret de jade", undefined, { timeout: 3000 })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Voir mes coffres" })).toHaveAttribute("href", "/cards");
    expect(modes).toEqual(["free", "double"]);
    fireEvent.click(screen.getByRole("button", { name: "Continuer" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(await screen.findByText("La roue revient demain")).toBeInTheDocument();
  });

  it("does not sell what one cannot pay, and shows the odds", async () => {
    state = { ...state, free: false, coins: 250 };
    wrap();
    fireEvent.click(await screen.findByRole("button", { name: /Rejouer/ }));
    expect(await screen.findByRole("button", { name: /Relancer/ })).toBeEnabled();
    expect(screen.getByRole("button", { name: /Tout ×2/ })).toBeDisabled();
    expect(screen.getByText(/c'est pour s'amuser, pas pour s'enrichir/)).toBeInTheDocument();
  });

  it("stops after the last paid spin", async () => {
    state = { ...state, free: false, paid_left: 0 };
    wrap();
    expect(await screen.findByText("La roue revient demain")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("button")).toBeNull());
  });
});

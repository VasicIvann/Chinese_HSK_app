import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render as rtlRender, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CardsPage } from "@/components/game/cards-page";
import { TopNav } from "@/components/top-nav";
import type { DrawnCard, GameCard, GameState } from "@/lib/api/game";

const api = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/client")>()),
  apiRequest: api,
}));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("sonner", () => ({ toast }));
vi.mock("next/navigation", () => ({ usePathname: () => "/cards", useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock("@/lib/auth/auth-context", () => ({ useAuth: () => ({ isAuthenticated: true, signOut: vi.fn() }) }));
vi.mock("@/lib/api/admin", () => ({ useIsAdmin: () => false }));
// Writing the character is checked in tests/handwriting-session.test.tsx.
vi.mock("@/components/handwriting/hanzi-board", () => ({
  HanziBoard: ({ char, mode, onDone }: { char: string; mode: string; onDone: (r: object) => void }) => (
    <button onClick={() => onDone({ strokes: 3, mistakes: 0, hints: 0 })}>{`écrire ${char} (${mode})`}</button>
  ),
}));

const card = (key: string, hanzi: string, over: Partial<GameCard> = {}): GameCard => ({
  key, family: key.split(".")[0], hanzi, pinyin: "p", rarity: "common", meaning: `sens ${hanzi}`, note: `histoire de ${hanzi}`, level: 0, copies: 0, need: null, cost: null, ...over,
});

const state = (over: Partial<GameState> = {}): GameState => ({
  coins: 500,
  chests: [
    { kind: "bamboo", price: 150, cards: 3, odds: { common: 79, rare: 18, epic: 2.6, legendary: 0.4 }, promise: "common", owned: 0 },
    { kind: "lacquer", price: 400, cards: 6, odds: { common: 66, rare: 26, epic: 7, legendary: 1 }, promise: "rare", owned: 1 },
    { kind: "jade", price: 1000, cards: 10, odds: { common: 48, rare: 36, epic: 13.5, legendary: 2.5 }, promise: "epic", owned: 0 },
    { kind: "dragon", price: 2500, cards: 12, odds: { common: 28, rare: 42, epic: 25, legendary: 5 }, promise: "legendary", owned: 0 },
  ],
  guarantees: { epic: 21, legendary: 88 },
  chests_opened: 0,
  gifts: [],
  quests: {
    items: [
      { key: "goal", value: 100, target: 100, coins: 50, done: true, claimed: false },
      { key: "speaking", value: 0, target: 1, coins: 50, done: false, claimed: false },
      { key: "reading", value: 1, target: 1, coins: 40, done: true, claimed: true },
    ],
    chest: { kind: "bamboo", claimed: false },
    can_swap: true,
    next_at: new Date(Date.now() + 90 * 60_000).toISOString(),
  },
  shop: [{ key: "nature.rain", price: 60, bought: false }],
  families: [
    { key: "nature", hanzi: "自然", pinyin: "zìrán", name: "Nature", found: 1, total: 2, claimed: false },
    { key: "myths", hanzi: "神话", pinyin: "shénhuà", name: "Mythes", found: 0, total: 1, claimed: false },
  ],
  family_reward: { coins: 1000, chest: "jade" },
  cards: [card("nature.mountain", "山", { level: 1, copies: 2, need: 2, cost: 50 }), card("nature.rain", "雨"), card("myths.qilin", "麒麟", { rarity: "legendary" })],
  max_level: 5,
  showcase: null,
  ...over,
});

const drawn = (hanzi: string, over: Partial<DrawnCard> = {}): DrawnCard => ({ ...card("nature.rain", hanzi, { level: 1, need: 2, cost: 50 }), new: true, refund: 0, ...over });

let game: GameState;
const posts: [string, unknown][] = [];
beforeEach(() => {
  game = state();
  posts.length = 0;
  toast.success.mockClear();
  toast.error.mockClear();
  vi.stubGlobal("fetch", vi.fn(async (url: string) => new Response(url.startsWith("/strokes/cards/") ? "{}" : JSON.stringify({ strokes: ["M0 0"], medians: [[[0, 0], [9, 9]]] }))));
  api.mockReset();
  api.mockImplementation(async (path: string, init?: { method?: string; body?: unknown }) => {
    if (init?.method) posts.push([path, init.body]);
    if (path === "/v1/game") return game;
    if (path === "/v1/game/chests/open")
      return { kind: "lacquer", coins: 510, cards: [drawn("雨"), drawn("山", { new: false, copies: 1 }), drawn("麒麟", { rarity: "legendary", new: false, need: null, refund: 300 })] };
    if (path === "/v1/game/cards/upgrade") return card("nature.mountain", "山", { level: 2, copies: 0, need: 4, cost: 100 });
    if (path.endsWith("/claim")) return { coins: 50, chest: null };
    if (path === "/v1/game/cards/buy") {
      game = state({ cards: game.cards.map((c) => (c.key === "nature.rain" ? { ...c, level: 1, need: 2, cost: 50 } : c)) });
      return drawn("雨");
    }
    return undefined;
  });
});
const render = () =>
  rtlRender(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <CardsPage />
    </QueryClientProvider>
  );

describe("chests", () => {
  it("shows prices, the coins missing, and the odds", async () => {
    render();
    expect(await screen.findByText("1 à ouvrir")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ouvrir Panier de bambou" })).toBeEnabled();
    const jade = screen.getByRole("button", { name: "Ouvrir Coffret de jade" });
    expect(jade).toBeDisabled();
    expect(jade).toHaveTextContent("Encore 500 pièces");
    expect(screen.getByText(/épique dans tes 21 prochaines cartes, une légendaire dans les 88 prochaines/)).toBeInTheDocument();
    expect(screen.getByText("13,5 %")).toBeInTheDocument();
  });

  it("opens a won chest without paying: three knocks, then each card", async () => {
    render();
    fireEvent.click(await screen.findByRole("button", { name: "Ouvrir Coffre laqué" }));
    expect(posts).toEqual([["/v1/game/chests/open", { kind: "lacquer", buy: false }]]);
    const stage = await screen.findByRole("dialog", { name: "Coffre laqué" });
    for (let i = 0; i < 3; i++) fireEvent.click(within(stage).getByRole("button", { name: "Touche le coffre" }));
    expect(await within(stage).findByText("Nouvelle !")).toBeInTheDocument();
    expect(within(stage).getByText("2 cartes restantes")).toBeInTheDocument();
    fireEvent.click(within(stage).getByRole("button", { name: "Touche pour la carte suivante" }));
    expect(await within(stage).findByText("Exemplaires : 1 sur 2")).toBeInTheDocument();
    fireEvent.click(within(stage).getByRole("button", { name: "Tout afficher" }));
    expect(await within(stage).findByText("1 nouvelle carte")).toBeInTheDocument();
    expect(within(stage).getByText("+300 pièces")).toBeInTheDocument();
    fireEvent.click(within(stage).getByRole("button", { name: "Continuer" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("pays for a chest that was not won, and closes with the reason when refused", async () => {
    const { ApiError } = await import("@/lib/api/client");
    render();
    const button = await screen.findByRole("button", { name: "Ouvrir Panier de bambou" });
    api.mockImplementationOnce(async (path: string, init: { body: unknown }) => {
      posts.push([path, init.body]);
      throw new ApiError(409, "Pas assez de pièces.");
    });
    await act(async () => fireEvent.click(button));
    expect(posts).toEqual([["/v1/game/chests/open", { kind: "bamboo", buy: true }]]);
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("Pas assez de pièces."));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("quests, shop and collection", () => {
  it("collects a finished quest and can swap an unfinished one", async () => {
    render();
    fireEvent.click(await screen.findByRole("button", { name: "Récupérer" }));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Tu reçois 50 pièces."));
    fireEvent.click(screen.getByRole("button", { name: /Une autre quête/ }));
    await waitFor(() => expect(posts.map((p) => p[0])).toEqual(["/v1/game/quests/goal/claim", "/v1/game/quests/speaking/swap"]));
    expect(screen.getByRole("link", { name: "Y aller" })).toHaveAttribute("href", "/speaking");
  });

  it("raises a card once its character is written by hand", async () => {
    render();
    fireEvent.click(await screen.findByRole("button", { name: /^山 p, sens 山\. Peut monter/ }));
    const dialog = await screen.findByRole("dialog", { name: "山 p" });
    expect(within(dialog).getByText("histoire de 山")).toBeInTheDocument();
    // The five frames are announced; the first level has none yet.
    expect(within(dialog).getByRole("list", { name: "Les cadres à gagner" })).toHaveTextContent("SimpleBronzeArgentOrImpérial");
    expect(dialog.querySelector(".game-card-lively > .game-card-border")).toBeNull();
    fireEvent.click(within(dialog).getByRole("button", { name: /Passer au niveau 2/ }));
    expect(posts).toEqual([]);
    fireEvent.click(within(dialog).getByRole("button", { name: "écrire 山 (guided)" }));
    expect(await within(dialog).findByText("Niveau 2 !")).toBeInTheDocument();
    expect(dialog.querySelector(".game-card-lively > .game-card-border img")).toHaveAttribute("src", "/card-art/frame-2.webp");
    expect(posts).toEqual([["/v1/game/cards/upgrade", { key: "nature.mountain" }]]);
    expect(within(dialog).getByRole("button", { name: /Passer au niveau 3/ })).toBeDisabled();
    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("puts the picture of the word behind it, and shows it alone on demand", async () => {
    render();
    fireEvent.click(await screen.findByRole("button", { name: /^山/ }));
    const dialog = await screen.findByRole("dialog");
    const face = dialog.querySelector(".game-card-body")!;
    expect(face.querySelector("img")).toHaveAttribute("src", "/card-art/nature-mountain.webp");
    expect(face).not.toHaveAttribute("data-bare");
    fireEvent.click(within(dialog).getByRole("button", { name: "Voir l'illustration" }));
    expect(face).toHaveAttribute("data-bare");
    fireEvent.click(within(dialog).getByRole("button", { name: "Afficher le mot" }));
    expect(face).not.toHaveAttribute("data-bare");
  });

  it("hides the words of the cards not found yet, and shows a card just bought", async () => {
    render();
    fireEvent.click(await screen.findByRole("tab", { name: /Mythes/ }));
    expect(screen.getByRole("img", { name: "Carte pas encore trouvée (Légendaire)" })).toBeInTheDocument();
    expect(screen.queryByText("麒麟")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Acheter 雨/ }));
    expect(await screen.findByRole("dialog", { name: "雨 p" })).toBeInTheDocument();
  });
});

describe("navigation", () => {
  it("groups the sections in menus that close with Escape", () => {
    api.mockImplementation(() => new Promise(() => undefined));
    rtlRender(
      <QueryClientProvider client={new QueryClient()}>
        <TopNav />
      </QueryClientProvider>
    );
    expect(screen.getByRole("link", { name: "Coffres" })).toHaveAttribute("aria-current", "page");
    const menu = screen.getByRole("button", { name: "Parler et écrire" });
    expect(screen.queryByRole("link", { name: "Parler" })).toBeNull();
    fireEvent.click(menu);
    expect(menu).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "Parler" })).toHaveAttribute("href", "/speaking");
    expect(screen.getByRole("link", { name: "Écrire à la main" })).toHaveAttribute("href", "/handwriting");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("link", { name: "Parler" })).toBeNull();
    expect(menu).toHaveFocus();
  });
});

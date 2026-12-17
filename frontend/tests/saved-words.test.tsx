import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SaveWordButton } from "@/components/vocab/save-word-button";
import { SavedWordsSection } from "@/components/vocab/saved-words";
import type { SavedWord } from "@/lib/api/saved-words";

// A tiny in-memory server behind apiRequest.
let store: SavedWord[] = [];
const calls: string[] = [];

vi.mock("@/lib/api/client", () => ({
  apiRequest: async (path: string, options: { method?: string } = {}) => {
    const method = options.method ?? "GET";
    calls.push(`${method} ${path}`);
    const id = Number(path.split("/").pop());
    if (method === "GET") return [...store];
    if (method === "PUT") {
      const word = ALL.find((w) => w.entry_id === id)!;
      store = [{ ...word, saved_at: new Date().toISOString() }, ...store.filter((w) => w.entry_id !== id)];
      return store[0];
    }
    store = store.filter((w) => w.entry_id !== id);
    return undefined;
  },
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const ALL: SavedWord[] = [
  { entry_id: 1, hanzi: "认真", pinyin: "rènzhēn", translation: "sérieux", level: 3, saved_at: "2026-12-01T00:00:00Z" },
  { entry_id: 2, hanzi: "机会", pinyin: "jīhuì", translation: "occasion", level: 3, saved_at: "2026-12-02T00:00:00Z" },
];

function wrap(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

beforeEach(() => {
  store = [];
  calls.length = 0;
});

describe("star in the vocabulary session", () => {
  it("saves then unsaves the word", async () => {
    wrap(<SaveWordButton entry={{ id: 1, hanzi: "认真", pinyin: "rènzhēn", translation: "sérieux" }} />);
    const star = await screen.findByTestId("save-word");
    await waitFor(() => expect(calls).toContain("GET /v1/saved-words"));
    expect(star).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(star);
    await waitFor(() => expect(star).toHaveAttribute("aria-pressed", "true"));
    await waitFor(() => expect(store.map((w) => w.entry_id)).toEqual([1]));

    fireEvent.click(star);
    await waitFor(() => expect(star).toHaveAttribute("aria-pressed", "false"));
    await waitFor(() => expect(store).toEqual([]));
  });
});

describe("saved words in the account", () => {
  it("shows an invitation when empty", async () => {
    wrap(<SavedWordsSection />);
    expect(await screen.findByText(/Aucun mot sauvegardé/)).toBeInTheDocument();
  });

  it("removes a word, keeps it faded, and puts it back", async () => {
    store = [...ALL];
    wrap(<SavedWordsSection />);
    const list = await screen.findByTestId("saved-words");
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);

    fireEvent.click(within(list).getAllByRole("button", { name: "Retirer des mots sauvegardés" })[0]!);
    await waitFor(() => expect(store).toHaveLength(1));
    // Still on screen, marked as removed, with a button to put it back.
    expect(within(list).getAllByRole("listitem")).toHaveLength(2);
    expect(within(list).getByText("Retiré")).toBeInTheDocument();

    fireEvent.click(within(list).getByRole("button", { name: "Sauvegarder à nouveau" }));
    await waitFor(() => expect(store).toHaveLength(2));
    expect(within(list).queryByText("Retiré")).not.toBeInTheDocument();
  });
});

import { savedWordsCsv } from "@/lib/api/saved-words";

describe("saved words CSV export", () => {
  it("writes hanzi,pinyin,meaning lines Anki can import as-is", () => {
    const csv = savedWordsCsv([
      { hanzi: "认真", pinyin: "rènzhēn", translation: "sérieux" },
      { hanzi: "机会", pinyin: "jīhuì", translation: "occasion, chance" },
      { hanzi: "爱", pinyin: "ài", translation: 'dire "aimer"' },
    ]);
    expect(csv).toBe("\ufeff认真,rènzhēn,sérieux\n机会,jīhuì,\"occasion, chance\"\n爱,ài,\"dire \"\"aimer\"\"\"\n");
    expect(savedWordsCsv([])).toBe("\ufeff");
  });

  it("offers reviewing the saved words and exporting them", async () => {
    store = [...ALL];
    wrap(<SavedWordsSection />);
    const review = await screen.findByRole("link", { name: /réviser ces mots/i });
    expect(review).toHaveAttribute("href", "/comprehension?saved=1");
    expect(screen.getByRole("button", { name: /exporter en csv/i })).toBeInTheDocument();
  });
});

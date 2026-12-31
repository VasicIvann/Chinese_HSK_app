import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import ComprehensionPage from "@/app/(app)/comprehension/page";
import type { WheelState } from "@/lib/api/wheel";

const words = ["认真", "机会"].map((hanzi, i) => ({ id: i + 1, quiz_id: 1, hanzi, pinyin: "zì", translation: "mot", synonyms: [] }));
const rated: number[] = [];
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));
vi.mock("@/lib/api/endpoints", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/endpoints")>()),
  postRate: async ({ entry_id }: { entry_id: number }) => {
    rated.push(entry_id);
    return { entry_id, next_review_at: null, stability_days: 1 };
  },
}));
vi.mock("@/lib/api/wheel", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/wheel")>()),
  startWheelQuiz: async () => words.filter((w) => !rated.includes(w.id)),
  getWheel: async (): Promise<WheelState> => ({
    free: true,
    quiz: { size: 2, done: rated.length, open: rated.length === 2 },
    paid_left: 5,
    prices: { again: 250 },
    coins: 0,
    resets_at: "2026-12-31T00:00:00",
    places: [{ coins: 100, chest: null, odds: 100 }],
  }),
}));

describe("the quiz that opens the wheel", () => {
  it("starts from its button, goes on where it stopped, then gives the wheel", async () => {
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <ComprehensionPage />
      </QueryClientProvider>
    );
    const rateOne = async (hanzi: string) => {
      await screen.findByText(hanzi);
      fireEvent.keyDown(window, { key: " " });
      fireEvent.click(await screen.findByRole("button", { name: /Juste/ }));
    };
    fireEvent.click(await screen.findByRole("button", { name: "Lancer le quiz" }));
    expect(await screen.findByText(/Quiz de la roue/)).toBeInTheDocument();
    await rateOne("认真");
    // Stopped after one word: the rest waits under the summary.
    fireEvent.click(await screen.findByRole("button", { name: "Terminer" }));
    fireEvent.click(await screen.findByRole("button", { name: "Continuer" }));
    expect(await screen.findByText(/Question 1 \/\s*1/)).toBeInTheDocument();
    await rateOne("机会");
    expect(await screen.findByRole("button", { name: "Tourner" })).toBeInTheDocument();
    await waitFor(() => expect(rated).toEqual([1, 2]));
  });
});

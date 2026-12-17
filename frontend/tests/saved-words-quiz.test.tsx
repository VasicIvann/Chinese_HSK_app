import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import ComprehensionPage from "@/app/(app)/comprehension/page";

const getSavedWordEntries = vi.fn();
vi.mock("@/lib/api/saved-words", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/saved-words")>()),
  getSavedWordEntries: () => getSavedWordEntries(),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));

afterEach(() => window.history.pushState({}, "", "/"));

describe("reviewing the saved words", () => {
  it("?saved=1 starts a quiz with only the saved words", async () => {
    getSavedWordEntries.mockResolvedValue([
      { id: 1, quiz_id: 1, hanzi: "认真", pinyin: "rènzhēn", translation: "sérieux", synonyms: [] },
      { id: 2, quiz_id: 1, hanzi: "机会", pinyin: "jīhuì", translation: "occasion", synonyms: [] },
    ]);
    window.history.pushState({}, "", "/comprehension?saved=1");
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <ComprehensionPage />
      </QueryClientProvider>
    );
    expect(await screen.findByText(/mots sauvegardés/i)).toBeInTheDocument();
    expect(screen.getByText(/question 1 \/ 2/i)).toBeInTheDocument();
    expect(screen.getByText("认真")).toBeInTheDocument();
  });
});

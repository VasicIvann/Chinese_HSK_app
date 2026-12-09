import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import ComprehensionPage from "@/app/(app)/comprehension/page";
import type { DueEntry, RateRequest } from "@/lib/api/types";

const entries: DueEntry[] = [1, 2, 3, 4].map((id) => ({
  id,
  quiz_id: 1,
  hanzi: `字${id}`,
  pinyin: "zì",
  translation: `mot ${id}`,
  alt_translations: null,
  tags: null,
}));

const rated: RateRequest[] = [];
let releaseRate: (() => void) | null = null;

vi.mock("@/lib/api/endpoints", () => ({
  getDueEntries: async () => entries,
  postRate: (body: RateRequest) =>
    new Promise((resolve) => {
      const done = () => {
        rated.push(body);
        resolve({ entry_id: body.entry_id, rating: body.rating, next_review_at: null, stability_days: 1 });
      };
      if (releaseRate === null) done();
      else releaseRate = done;
    }),
  getAccountSettings: async () => ({ hsk_version: "3.0", pinyin_locked: false }),
  putAccountSettings: async () => ({ hsk_version: "3.0", pinyin_locked: false }),
}));
vi.mock("@/components/quiz/quiz-setup", () => ({
  QuizSetup: ({ onStart }: { onStart: (cfg: unknown) => void }) => (
    <button type="button" onClick={() => onStart({ quizzes: ["HSK1"], count: 4, mode: "auto-assess", words: "all" })}>
      start
    </button>
  ),
}));
vi.mock("@/components/quiz/word-study-tools", () => ({ WordStudyTools: () => null }));
vi.mock("@/components/listen-button", () => ({ ListenButton: () => null }));

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <ComprehensionPage />
    </QueryClientProvider>
  );
}

const rate = (label: RegExp) => fireEvent.click(screen.getByRole("button", { name: label }));

describe("Comprehension — finish a session early", () => {
  beforeEach(() => {
    rated.length = 0;
    releaseRate = null;
  });

  it("offers 'Quitter' before the first answer, then 'Terminer'", async () => {
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "start" }));
    expect(await screen.findByRole("button", { name: "Quitter" })).toBeInTheDocument();
    rate(/juste/i);
    expect(await screen.findByRole("button", { name: /terminer/i })).toBeInTheDocument();
  });

  it("stops after two words: summary of what was done, every answer saved", async () => {
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "start" }));
    await screen.findByRole("button", { name: "Quitter" });
    rate(/juste/i);
    rate(/juste/i); // double click on the leaving card: ignored
    await screen.findByText("字2", { selector: "p.hanzi" });
    rate(/faux/i);
    fireEvent.click(screen.getByRole("button", { name: /terminer/i }));
    expect(await screen.findByText("Session arrêtée")).toBeInTheDocument();
    expect(screen.getByText(/2 mots révisés sur 4/)).toBeInTheDocument();
    await screen.findByTestId("saved");
    expect(rated.map((r) => [r.entry_id, r.rating])).toEqual([
      [1, "good"],
      [2, "again"],
    ]);
  });

  it("says it is still saving while a rating is in flight", async () => {
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "start" }));
    await screen.findByRole("button", { name: "Quitter" });
    releaseRate = () => undefined; // hold the next request
    rate(/juste/i);
    fireEvent.click(await screen.findByRole("button", { name: /terminer/i }));
    expect(await screen.findByTestId("saving")).toBeInTheDocument();
    await waitFor(() => expect(typeof releaseRate).toBe("function"));
    releaseRate!();
    expect(await screen.findByTestId("saved")).toBeInTheDocument();
    expect(rated).toHaveLength(1);
  });

  it("cannot finish while re-rating the previous word", async () => {
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "start" }));
    await screen.findByRole("button", { name: "Quitter" });
    rate(/juste/i);
    fireEvent.click(screen.getByRole("button", { name: /mot précédent/i }));
    expect(screen.getByRole("button", { name: /terminer/i })).toBeDisabled();
  });
});

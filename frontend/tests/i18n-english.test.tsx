/**
 * Every translated screen rendered in English: no French text may be left.
 * One block per area; add a block whenever an area is translated.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LanguageProvider } from "@/lib/i18n";

vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock("@/lib/auth/auth-context", () => ({
  useAuth: () => ({ user: null, isAuthenticated: false, isHydrating: false, setSession: vi.fn(), signOut: vi.fn() }),
}));
vi.mock("@/lib/api/admin", () => ({ useIsAdmin: () => false }));
vi.mock("@/lib/api/exercises", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/exercises")>()),
  getCatalog: async (section: string) => ({
    version: "3.0",
    level: 3,
    section,
    parts:
      section === "writing"
        ? [
            { part: "W1", numbers: "1-5", type: "char_pinyin", count: 5, pinyin: false, title: "T", how: "H", available: 9, attempts: 0, last: null, best: null },
            {
              part: "W2", numbers: "6-10", type: "make_sentence", count: 5, pinyin: false, title: "T", how: "H", available: 9, attempts: 1,
              last: { score: 3, total: 5, at: "2026-12-01" }, best: { score: 4, total: 5 },
              word_counts: { seen: 30, weak: 2, structures: 40, structures_new: 12 },
            },
          ]
        : [
            { part: "L1", numbers: "1-5", type: "pic_choice", count: 5, pinyin: false, title: "T", how: "H", available: 20, attempts: 0, last: null, best: null },
            { part: "L2", numbers: "6-10", type: "unavailable", count: 5, pinyin: false, title: "T", how: "H", available: 0, attempts: 0, last: null, best: null },
          ],
    dictation: section === "listening" ? { available: 40, new: 30, attempts: 2, last: { score: 7, total: 10, at: "x" }, best: { score: 9, total: 10 } } : undefined,
  }),
}));
vi.mock("@/lib/api/endpoints", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/endpoints")>()),
  getAccountSettings: async () => ({ hsk_version: "3.0", pinyin_locked: false, language: "en" }),
  getQuizzes: async () => [{ key: "HSK1", title: "HSK 1", count: 300 }],
  getStats: async () => ({ due: 3, new: 10, upcoming: 5 }),
  getWordExamples: async () => [],
  getWordDrawings: async () => [],
}));

/** Words that only show up in French UI text. */
const FRENCH = /[éèêàùç]|\b(le|la|les|des|du|une|ton|tes|mot de passe|compte|connexion)\b/i;

export function renderEn(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <LanguageProvider>{ui}</LanguageProvider>
    </QueryClientProvider>
  );
}

export function expectNoFrench(container: HTMLElement) {
  const texts = [container.textContent ?? ""];
  container.querySelectorAll("[aria-label],[placeholder],[title]").forEach((el) => {
    // The language switch speaks the other language on purpose.
    if (el.closest("[data-testid=language-toggle]")) return;
    for (const a of ["aria-label", "placeholder", "title"]) texts.push(el.getAttribute(a) ?? "");
  });
  const french = texts.filter((t) => FRENCH.test(t));
  expect(french).toEqual([]);
}

beforeEach(() => {
  window.localStorage.setItem("hsk.language", "en");
});

describe("English: landing and sign in/up", () => {
  it("landing page", async () => {
    const { default: Home } = await import("@/app/page");
    const { container } = renderEn(<Home />);
    expect(await screen.findAllByText(/Create an account/)).not.toHaveLength(0);
    expectNoFrench(container);
  });

  it("sign-in page", async () => {
    const { default: SignIn } = await import("@/app/signin/page");
    const { container } = renderEn(<SignIn />);
    expect(screen.getAllByText("Sign in").length).toBeGreaterThan(0);
    expect(screen.getByLabelText("Password")).toBeInTheDocument();
    expectNoFrench(container);
  });

  it("sign-up page", async () => {
    const { default: SignUp } = await import("@/app/signup/page");
    const { container } = renderEn(<SignUp />);
    expect(screen.getByLabelText("Confirm password")).toBeInTheDocument();
    expectNoFrench(container);
  });
});

describe("English: vocabulary quiz", () => {
  const entry = {
    id: 1,
    hanzi: "你好",
    pinyin: "nǐ hǎo",
    translation: "hello",
    alt_translations: "hi",
    quiz_key: "HSK1",
    synonyms: [],
  } as unknown as import("@/lib/api/types").DueEntry;

  it("setup screen", async () => {
    const { QuizSetup } = await import("@/components/quiz/quiz-setup");
    const { container } = renderEn(<QuizSetup onStart={() => undefined} />);
    expect(await screen.findByText("Choose your levels")).toBeInTheDocument();
    expect(await screen.findByText("Due")).toBeInTheDocument();
    expectNoFrench(container);
  });

  it("question in every mode", async () => {
    const { QuizQuestion } = await import("@/components/quiz/quiz-question");
    for (const mode of ["auto-assess", "pinyin-input", "hanzi-input"] as const) {
      const { container, unmount } = renderEn(<QuizQuestion entry={entry} mode={mode} onRate={() => undefined} />);
      expect(screen.getByText("How well did you know this word?")).toBeInTheDocument();
      expectNoFrench(container);
      unmount();
    }
  });

  it("summary", async () => {
    const { QuizSummary } = await import("@/components/quiz/quiz-summary");
    const { container } = renderEn(
      <QuizSummary
        history={[{ entry, rating: "good", nextReviewAt: new Date(Date.now() + 3 * 86400000).toISOString() }] as never}
        plannedCount={5}
        onRestart={() => undefined}
        onBack={() => undefined}
      />
    );
    expect(screen.getByText("Session stopped")).toBeInTheDocument();
    expect(screen.getByText("in 3 d")).toBeInTheDocument();
    expectNoFrench(container);
  });

  it("drawing pad", async () => {
    const { DrawingPad } = await import("@/components/writing/drawing-pad");
    const { container } = renderEn(<DrawingPad hanzi="你好" onSave={async () => undefined} onClose={() => undefined} />);
    expect(screen.getByText("Eraser")).toBeInTheDocument();
    expectNoFrench(container);
  });
});

describe("English: listening / reading / writing practice", () => {
  for (const section of ["listening", "writing"] as const) {
    it(`${section} catalog`, async () => {
      const { PracticePage } = await import("@/components/exercises/practice-page");
      const { container } = renderEn(<PracticePage section={section} />);
      expect(await screen.findByText("Part 1")).toBeInTheDocument();
      if (section === "writing") expect(screen.getByText("Grammar structures")).toBeInTheDocument();
      else expect(screen.getByText("Sentence dictation")).toBeInTheDocument();
      expectNoFrench(container);
    });
  }

  const items = [
    { id: "a", type: "pic_judge", level: 2, audio: [{ s: "m", t: "你好" }], fr: "Hello", picture: "A cat", answer: true },
    { id: "b", type: "char_pinyin", level: 2, before: "你", pinyin: "hǎo", after: "", answer: "好", fr: "Hello" },
    { id: "c", type: "reorder", level: 2, words: ["你", "好"], answers: ["你好", "好你"], fr: "Hello" },
    { id: "d", type: "make_sentence", level: 3, word: "虽然……，但是……", kind: "structure", meaning: "although", history: "failed" },
    { id: "e", type: "dictation", level: 2, text: "你好。", fr: "Hello.", history: "failed" },
  ] as unknown as import("@/lib/api/exercises").ExerciseItem[];

  it("every question type, before and after answering", async () => {
    const { QuestionView } = await import("@/components/exercises/questions");
    for (const item of items) {
      for (const result of [undefined, { correct: false, given: item.type === "pic_judge" ? false : "你" }]) {
        const { container, unmount } = renderEn(
          <QuestionView item={item} level={3} showPinyin={false} result={result} onAnswer={() => undefined} />
        );
        expectNoFrench(container);
        unmount();
      }
    }
  });

  it("runner and score", async () => {
    const { ExerciseRunner } = await import("@/components/exercises/runner");
    const set = {
      version: "3.0", level: 2, section: "writing", part: "all",
      parts: [{ part: "W1", numbers: "1-1", type: "reorder", count: 1, pinyin: false, title: "T", how: "", items: [items[2]] }],
    } as unknown as import("@/lib/api/exercises").ExerciseSet;
    const { container } = renderEn(<ExerciseRunner set={set} onExit={() => undefined} onRestart={() => undefined} />);
    expect(screen.getByText(/Writing · part 1/)).toBeInTheDocument();
    expectNoFrench(container);
  });
});

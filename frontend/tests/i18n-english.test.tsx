/**
 * Every translated screen rendered in English: no French text may be left.
 * One block per area; add a block whenever an area is translated.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LanguageProvider } from "@/lib/i18n";

vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));
vi.mock("@/lib/auth/auth-context", () => ({
  useAuth: () => ({ user: null, isAuthenticated: false, isHydrating: false, setSession: vi.fn(), signOut: vi.fn() }),
}));
vi.mock("@/lib/api/admin", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/admin")>()),
  useIsAdmin: () => false,
  getAdminUsers: async () => ({
    summary: { users: 2, signups_7d: 1, signups_30d: 2, active_today: 1, active_7d: 1, active_30d: 2, reviews_7d: 120, claude_tokens: 4500 },
    signups_per_week: [{ week: "2026-10-19", count: 2 }],
    users: [ADMIN_USER],
  }),
  getAdminUserStats: async () => ({ stats: STATS }),
}));
vi.mock("@/lib/api/stats", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/stats")>()),
  getStudyStats: async () => STATS,
}));
vi.mock("@/lib/api/exercises", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/exercises")>()),
  getGrammar: async () => ({
    points: [
      {
        id: "g1", code: "一1", level: 1, no: 1, item: "词类", category: "代词", detail: "", content: "我",
        title: "Personal pronouns", explanation: "I, you, he.", pattern: "我 / 你",
        examples: [{ zh: "我是学生。", fr: "I am a student." }],
        quiz: [{ q: "（ ）是学生。", options: ["我", "很"], answer: 0, why: "A pronoun is needed." }],
        last: { score: 0, total: 1 },
      },
    ],
  }),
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
vi.mock("@/lib/api/classifiers", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/classifiers")>()),
  getClassifiers: async () => ({
    version: "3.0", level: 1, sentences: 38,
    classifiers: [
      {
        hanzi: "本", pinyin: "běn", kind: "nominal", level: 1, usage: "Books, notebooks.", explanation: "Bound things.",
        traps: "A sheet: 张.", nouns: [{ zh: "书", fr: "book", in_level: false }],
        examples: [{ zh: "这本书很好。", fr: "This book is good." }], sentence_count: 6,
      },
    ],
  }),
}));
vi.mock("@/lib/api/endpoints", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/endpoints")>()),
  getAccountSettings: async () => ({ hsk_version: "3.0", pinyin_locked: false, language: "en" }),
  getQuizzes: async () => [{ key: "HSK1", title: "HSK 1", count: 300, level: 1 }],
  getStats: async () => ({ due: 3, new: 10, upcoming: 5 }),
  getWordExamples: async () => [],
  getAccountOverview: async () => OVERVIEW,
  getMastery: async () => [
    {
      quiz_key: "HSK1", quiz_title: "HSK 1", entry_id: 1, hanzi: "好", pinyin: "hǎo", translation: "good", status: "review",
      confidence_score: 0.95, review_count: 4, last_seen_at: "2026-12-01", next_review_at: "2027-01-10T00:00:00Z", stability_days: 20,
    },
  ],
  getDrawingGallery: async () => ({
    total_drawings: 3, total_words: 1, has_more: false,
    words: [{ entry_id: 1, hanzi: "好", pinyin: "hǎo", translation: "good", hsk_level: 1, count: 3, latest_at: "2026-12-01", drawings: [] }],
  }),
  getQuota: async () => ({
    correction: { kind: "correction", count: 1, limit: 15, remaining: 14 },
    subject_generation: { kind: "subject", count: 0, limit: 15, remaining: 15 },
  }),
  getSubjects: async () => [{ subject: "My weekend", keywords: ["周末"] }],
  getAttempts: async () => [
    {
      id: 1, hsk_level: 2, score: 80, subject: "My weekend", user_text: "我周末很忙。", created_at: "2026-12-01T10:00:00",
      tokens_input: 100, tokens_output: 50, correction: { corrected_version: "我周末很忙。", errors: [], strengths: [] },
    },
  ],
  getQuizEntries: async () => [{ id: 7, hanzi: "你好", pinyin: "nǐ hǎo", translation: "hello" }],
  getWordDrawings: async () => [],
}));

const { STATS, OVERVIEW, ADMIN_USER } = vi.hoisted(() => {
  const zero = { vocab: 0, listening: 0, reading: 0, writing: 0, grammar: 0, classifiers: 0, tones: 0, expression: 0, drawings: 0 };
  const dates = ["2026-12-13", "2026-12-14", "2026-12-15"];
  const STATS = {
    days: 30, from_date: dates[0], to_date: dates[2], version: "3.0", active_days: 2,
    totals: { ...zero, vocab: 120, listening: 30 },
    activity: dates.map((date, i) => ({ date, ...zero, vocab: i * 40, listening: i === 2 ? 30 : 0 })),
    words: {
      per_day: dates.map((date, i) => ({ date, new: i * 5, seen: 300 + i * 5 })),
      seen_before: 300, seen_total: 310, new_in_period: 10, reviewed_in_period: 90,
      level_totals: [{ level: 1, total: 300 }, { level: 2, total: 500 }],
    },
    time: {
      per_day: dates.map((date, i) => ({ date, minutes: i * 20, cards: i * 40 })),
      total_minutes: 60,
      by_hour: Array.from({ length: 24 }, (_, hour) => ({ hour, count: hour === 21 ? 100 : 0 })),
      by_weekday: Array.from({ length: 7 }, (_, weekday) => ({ weekday, count: weekday === 6 ? 100 : 0 })),
    },
  };
  const OVERVIEW = {
    profile: { email: "a@b.c", joined_at: "2026-10-01T10:00:00", total_reviews: 1200, total_expressions: 3 },
    mastery: { mastered: 10, learning: 20, new: 270, total_entries: 300 },
    activity_heatmap: dates.map((date, i) => ({ date, count: i })),
    quiz_progression: [{ date: dates[2], avg_rating: 3 }],
    expression_progression: [{ date: dates[2], score: 80 }],
    level_progress: [{ quiz_key: "HSK1", title: "HSK 1", total: 300, mastered: 10, learning: 20, new: 270 }],
    streak: { current: 1, best: 4, studied_today: false },
    success_rate: { last_7_days: 0.8, last_30_days: 0.7, reviews_7_days: 1, reviews_30_days: 40, daily: [{ date: dates[2], rate: 0.8 }], tracking_since: dates[0] },
    upcoming: {
      due_now: 1, due_today: 2, due_tomorrow: 3, due_next_7_days: 9,
      forecast: Array.from({ length: 7 }, (_, i) => ({ date: `2026-12-${15 + i}`, count: i })),
    },
    hsk_version: "3.0",
  };
  const ADMIN_USER = {
    id: 1, email: "fresh@example.com", created_at: "2026-10-01T10:00:00", hsk_version: "3.0", last_active_at: "2026-12-14T10:00:00",
    active_days_30: 3, active_today: false, words_seen: 40, words_mastered: 2, reviews: 300, reviews_7d: 120,
    questions: { listening: 10, reading: 0, writing: 0, grammar: 3, classifiers: 0, tones: 20 },
    expressions: 1, drawings: 2, claude_calls: 4, claude_tokens: 900,
  };
  return { STATS, OVERVIEW, ADMIN_USER };
});

/** Words that only show up in French UI text. */
const FRENCH_WORDS = /\b(le|la|les|des|du|une|ton|tes|mot de passe|compte|connexion)\b/i;
const ACCENTED = /[A-Za-zÀ-ÿĀ-ž]*[éèêàùçâîôûëïÉÈÊÀÙÇÂÎÔÛ][A-Za-zÀ-ÿĀ-ž]*/g;

// Pinyin syllables (tone marks removed): words made only of these are not French.
const INITIALS = ["", "b", "p", "m", "f", "d", "t", "n", "l", "g", "k", "h", "j", "q", "x", "zh", "ch", "sh", "r", "z", "c", "s", "y", "w"];
const FINALS = "a o e i u v ai ei ao ou an en ang eng ong er ia ie iao iu ian in iang ing iong ua uo uai ui uan un uang ue van vn ve r".split(" ");
const SYLLABLES = new Set(INITIALS.flatMap((i) => FINALS.map((f) => i + f)));
function isPinyin(word: string): boolean {
  const nfd = word.normalize("NFD");
  const tones = (nfd.match(/[\u0300\u0301\u0304\u030c]/g) ?? []).length;
  const w = nfd.replace(/u\u0308/g, "v").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  // Fewest syllables the word splits into (Infinity: not pinyin at all).
  const best: number[] = [0];
  for (let end = 1; end <= w.length; end++) {
    best[end] = Infinity;
    for (let start = Math.max(0, end - 6); start < end; start++) {
      if (SYLLABLES.has(w.slice(start, end))) best[end] = Math.min(best[end], best[start] + 1);
    }
  }
  // Pinyin marks the tone of (almost) every syllable; French has one accent in a long word.
  return best[w.length] !== Infinity && tones >= best[w.length] - 1;
}
function frenchIn(text: string): boolean {
  if (FRENCH_WORDS.test(text)) return true;
  return (text.match(ACCENTED) ?? []).some((word) => !isPinyin(word) || /[çêâîôûëïÇÊÂÎÔÛ]/.test(word));
}

export function renderEn(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <LanguageProvider>{ui}</LanguageProvider>
    </QueryClientProvider>
  );
}

export function expectNoFrench(container: HTMLElement) {
  const texts: string[] = [];
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.parentElement?.closest("rt")) continue; // pinyin over the characters
    texts.push(node.textContent ?? "");
  }
  container.querySelectorAll("[aria-label],[placeholder],[title]").forEach((el) => {
    // The language switch speaks the other language on purpose.
    if (el.closest("[data-testid=language-toggle]")) return;
    for (const a of ["aria-label", "placeholder", "title"]) texts.push(el.getAttribute(a) ?? "");
  });
  expect(texts.filter(frenchIn)).toEqual([]);
}

beforeEach(() => {
  window.localStorage.setItem("hsk.language", "en");
});

describe("French detector", () => {
  it("catches French, lets English and pinyin through", () => {
    for (const fr of ["Mauvaise réponse", "Créer un compte", "le mot", "Leçon", "Écoute"]) expect(frenchIn(fr), fr).toBe(true);
    for (const ok of ["Wrong answer", "běn", "xué shēng", "nǐ hǎo", "lǜ", "Listening…"]) expect(frenchIn(ok), ok).toBe(false);
  });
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
    const { container } = renderEn(<QuizSetup onStart={() => undefined} onWheelQuiz={() => undefined} />);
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

  it("writing and speaking under a card", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ strokes: ["M0 0"], medians: [[[0, 0]]] }))));
    const { WordPractice } = await import("@/components/quiz/word-practice");
    const props = { entry, pinyinShown: false, meaningShown: false, onHideWord: () => undefined, onClose: () => undefined, onRate: () => undefined };
    const write = renderEn(<WordPractice kind="write" {...props} />);
    expectNoFrench(write.container);
    fireEvent.click(screen.getByRole("button", { name: /From memory/ }));
    expect(screen.getByText("hello")).toBeInTheDocument();
    expectNoFrench(write.container);
    write.unmount();
    const speak = renderEn(<WordPractice kind="speak" {...props} />);
    expectNoFrench(speak.container);
    vi.unstubAllGlobals();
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

describe("English: grammar and measure words", () => {
  it("grammar list, opened card and quiz", async () => {
    const { GrammarPage } = await import("@/components/grammar/grammar-page");
    const { container } = renderEn(<GrammarPage />);
    fireEvent.click(await screen.findByText("Personal pronouns"));
    fireEvent.click(screen.getByText("我", { selector: "button *" }));
    expect(screen.getByText("Word classes")).toBeInTheDocument();
    expectNoFrench(container);
    fireEvent.click(screen.getByText("Mixed quiz (10 questions)"));
    expectNoFrench(container);
  });

  it("measure-word tabs and an opened card", async () => {
    const { ClassifiersPage } = await import("@/components/classifiers/classifiers-page");
    const { container } = renderEn(<ClassifiersPage />);
    fireEvent.click(await screen.findByText("Books, notebooks."));
    expect(screen.getByText("Pitfalls")).toBeInTheDocument();
    expectNoFrench(container);
    for (const tab of ["Fill-in sentences", "Write the classifier", "Usage quiz"]) {
      fireEvent.click(screen.getByRole("tab", { name: tab }));
      expectNoFrench(container);
    }
  });

  it("measure-word quiz: options, typed answer, feedback and score", async () => {
    const { ClassifierQuiz } = await import("@/components/classifiers/classifier-quiz");
    const fill = {
      id: "f", mode: "fill", before: "我买了三", after: "书。", sentence: "我买了三本书。", options: ["张", "本", "件", "杯"],
      answer: 1, fr: "I bought three books.", classifier: "本", explain: "Books.", hint: "Books.", accepted: ["本", "册"],
      other_meanings: { 张: "three sheets" },
    };
    const usage = {
      id: "u", mode: "usage", kind: "noun_to_cl", classifier: "辆", prompt: "车", prompt_fr: "car",
      options: ["本", "辆", "件", "只"], answer: 1, explain: "Vehicles.",
    };
    for (const typed of [false, true]) {
      const { container, unmount } = renderEn(
        <ClassifierQuiz title="Quiz" questions={[fill, usage] as never} defaultPinyin={false} typed={typed} onExit={() => undefined} onRestart={() => undefined} />
      );
      expectNoFrench(container);
      if (typed) {
        fireEvent.click(screen.getByText("Hint"));
        fireEvent.change(screen.getByLabelText("Missing measure word"), { target: { value: "张" } });
        fireEvent.click(screen.getByText("Submit"));
      } else {
        fireEvent.click(screen.getByText("张"));
      }
      expectNoFrench(container);
      fireEvent.click(screen.getByText("Next question"));
      expectNoFrench(container);
      fireEvent.click(screen.getByText("件"));
      fireEvent.click(screen.getByText("See my score"));
      expect(screen.getByText("Your score")).toBeInTheDocument();
      expectNoFrench(container);
      unmount();
    }
  });
});

describe("English: tones", () => {
  it("tones page", async () => {
    const { TonesPage } = await import("@/components/tones/tones-page");
    const { container } = renderEn(<TonesPage />);
    expect(await screen.findByText("Find the tone")).toBeInTheDocument();
    expect(await screen.findAllByText("1 word available")).toHaveLength(2);
    expectNoFrench(container);
  });

  it("both sessions, wrong answers, sandhi note and score", async () => {
    const { ToneSession } = await import("@/components/tones/tone-session");
    const { toToneWord } = await import("@/lib/tones");
    const word = toToneWord({ id: 7, hanzi: "你好", pinyin: "nǐ hǎo", translation: "hello" })!;
    for (const mode of ["read", "listen"] as const) {
      const { container, unmount } = renderEn(
        <ToneSession mode={mode} words={[word]} title="Tones" onExit={() => undefined} onRestart={() => undefined} />
      );
      expectNoFrench(container);
      if (mode === "read") {
        fireEvent.click(screen.getByText("Show the pinyin (no tone)"));
        fireEvent.click(screen.getByRole("button", { name: "1st tone" }));
        fireEvent.click(screen.getByRole("button", { name: "1st tone" }));
      } else {
        fireEvent.change(screen.getByLabelText("Pinyin of syllable 1"), { target: { value: "na1" } });
        fireEvent.change(screen.getByLabelText("Pinyin of syllable 2"), { target: { value: "hao1" } });
        fireEvent.click(screen.getByText("Submit"));
      }
      expect(screen.getByText("Not quite.")).toBeInTheDocument();
      expect(screen.getByText(/In speech, a 3rd tone/)).toBeInTheDocument();
      expectNoFrench(container);
      unmount();
    }
  });
});

describe("English: free writing", () => {
  it("page with topic, quota and recent texts", async () => {
    const { default: ExpressionPage } = await import("@/app/(app)/expression/page");
    const { container } = renderEn(<ExpressionPage />);
    fireEvent.click(await screen.findByRole("button", { name: "My weekend" }));
    fireEvent.click(await screen.findByText("Recent texts"));
    fireEvent.click(screen.getAllByText("My weekend").at(-1)!);
    expect(screen.getByText("Chosen topic:")).toBeInTheDocument();
    expectNoFrench(container);
  });

  it("correction, streaming and finished", async () => {
    const { CorrectionView } = await import("@/components/expression/correction-view");
    const correction = {
      score: 70, corrected_version: "我很忙。", pinyin: "wǒ hěn máng", french_translation: "I am busy.",
      errors: [{ type: "orthographe", segment: "忙", correction: "忙", explanation: "Typo." }],
      strengths: ["Clear."], next_step_advice: "Use 因为.",
    } as never;
    const a = renderEn(<CorrectionView isStreaming tokensReceived={3} correction={null} relearnedCount={0} />);
    expectNoFrench(a.container);
    a.unmount();
    const b = renderEn(<CorrectionView isStreaming={false} tokensReceived={3} correction={correction} relearnedCount={2} />);
    expect(screen.getByText("spelling")).toBeInTheDocument();
    expectNoFrench(b.container);
  });
});

describe("English: account and admin", () => {
  it("dashboard with every widget", async () => {
    const { default: AccountPage } = await import("@/app/(app)/account/page");
    const { container } = renderEn(<AccountPage />);
    expect(await screen.findByText("Dashboard")).toBeInTheDocument();
    expect(await screen.findByText("Study statistics")).toBeInTheDocument();
    expect(await screen.findByText("My drawings")).toBeInTheDocument();
    expect(await screen.findByText("good", { selector: "td" })).toBeInTheDocument();
    expect(screen.getByText("1 day")).toBeInTheDocument(); // current streak, singular
    expectNoFrench(container);
  });

  it("admin list and one account", async () => {
    const { AdminPage } = await import("@/components/admin/admin-page");
    const { container } = renderEn(<AdminPage />);
    expect(await screen.findByText("Sign-ups per week")).toBeInTheDocument();
    expectNoFrench(container);
    fireEvent.click(screen.getByRole("button", { name: "fresh@example.com" }));
    expect(await screen.findByText("All accounts")).toBeInTheDocument();
    expect(await screen.findByText("Study statistics")).toBeInTheDocument();
    expectNoFrench(container);
  });
});

describe("English: welcome steps and settings", () => {
  it("welcome steps", async () => {
    const { WelcomePage } = await import("@/components/onboarding/welcome-page");
    const { container } = renderEn(<WelcomePage />);
    expect(await screen.findByText("Where are you with Chinese?")).toBeInTheDocument();
    expectNoFrench(container);
  });

  it("settings", async () => {
    const { SettingsPage } = await import("@/components/settings/settings-page");
    const { container } = renderEn(<SettingsPage />);
    expect(await screen.findByText("Daily goal")).toBeInTheDocument();
    // The language's own name stays in its language.
    screen.getByRole("radio", { name: "Français" }).remove();
    expectNoFrench(container);
  });
});

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import ExpressionPage from "@/app/(app)/expression/page";
import { LevelPicker, useExerciseLevel } from "@/components/exercises/level-picker";
import { levelsOf, topLevel, withinLevels } from "@/lib/levels";
import { QuestionView } from "@/components/exercises/questions";

vi.mock("@/lib/api/endpoints", () => ({
  expressionCorrectUrl: () => "/api/expression/correct",
  getQuota: async () => ({
    correction: { remaining: 15, limit: 15 },
    subject_generation: { remaining: 15, limit: 15 },
  }),
  getSubjects: async () => [],
  getAccountSettings: async () => ({ hsk_version: "3.0", pinyin_locked: false, hsk_level: accountLevel }),
  getAttempts: async () => [],
  postGenerateSubject: async () => ({ subject: "x", keywords: [], quota_remaining: 14 }),
}));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

let accountLevel: number | null = null;
const hookWrapper = () => {
  const client = new QueryClient();
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
};
const wrap = (ui: React.ReactNode) =>
  render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);

describe("useExerciseLevel", () => {
  beforeEach(() => window.localStorage.removeItem("hsk.exercise-level"));

  it("uses the fallback only before a level is stored", () => {
    expect(renderHook(() => useExerciseLevel("papers", 2), { wrapper: hookWrapper() }).result.current[0]).toBe(2);
    window.localStorage.setItem("hsk.exercise-level", "4");
    expect(renderHook(() => useExerciseLevel("papers", 2), { wrapper: hookWrapper() }).result.current[0]).toBe(4);
  });

  it("persists the chosen level under the shared key", () => {
    const { result } = renderHook(() => useExerciseLevel("papers", 2), { wrapper: hookWrapper() });
    act(() => result.current[1](5));
    expect(result.current[0]).toBe(5);
    expect(window.localStorage.getItem("hsk.exercise-level")).toBe("5");
  });
});

describe("level of the account", () => {
  it("is used on a device where nothing was picked yet", async () => {
    window.localStorage.removeItem("hsk.exercise-level");
    accountLevel = 4;
    const { result } = renderHook(() => useExerciseLevel("papers", 2), { wrapper: hookWrapper() });
    await waitFor(() => expect(result.current[0]).toBe(4));
    act(() => result.current[1](1)); // picking a level here wins
    expect(result.current[0]).toBe(1);
    accountLevel = null;
  });
});

describe("HSK 6", () => {
  it("is offered in the new format only, and only by the sections that have it", () => {
    expect(levelsOf("3.0", "words")).toEqual([1, 2, 3, 4, 5, 6]);
    for (const topic of ["words", "grammar", "papers", "classifiers", "expression"] as const)
      expect(levelsOf("2.0", topic)).toEqual([1, 2, 3, 4, 5]);
    expect(withinLevels(6, "2.0")).toBe(5);
    expect(withinLevels(3, "2.0")).toBe(3);
  });

  it("a section that stops lower shows its highest level and keeps the choice", () => {
    window.localStorage.setItem("hsk.exercise-level", "6");
    const top = topLevel("3.0", "papers");
    expect(renderHook(() => useExerciseLevel("words"), { wrapper: hookWrapper() }).result.current[0]).toBe(6);
    expect(renderHook(() => useExerciseLevel("papers"), { wrapper: hookWrapper() }).result.current[0]).toBe(top);
    expect(window.localStorage.getItem("hsk.exercise-level")).toBe("6");
    window.localStorage.removeItem("hsk.exercise-level");
  });
});

describe("free writing level", () => {
  beforeEach(() => window.localStorage.removeItem("hsk.exercise-level"));

  it("starts at HSK 2 on the first visit, then remembers the choice", async () => {
    const first = wrap(<ExpressionPage />);
    expect(await screen.findByRole("radio", { name: "HSK 2" })).toHaveAttribute("aria-checked", "true");

    fireEvent.click(screen.getByRole("radio", { name: "HSK 5" }));
    expect(window.localStorage.getItem("hsk.exercise-level")).toBe("5");
    first.unmount();

    wrap(<ExpressionPage />);
    expect(await screen.findByRole("radio", { name: "HSK 5" })).toHaveAttribute("aria-checked", "true");
  });

  it("opens on the level chosen in another section", async () => {
    window.localStorage.setItem("hsk.exercise-level", "3");
    wrap(<ExpressionPage />);
    expect(await screen.findByRole("radio", { name: "HSK 3" })).toHaveAttribute("aria-checked", "true");
  });
});

describe("LevelPicker on a phone", () => {
  it("keeps the levels on one line: no wrapping, equal shares of the row", () => {
    wrap(<LevelPicker level={1} onChange={vi.fn()} />);
    const group = screen.getByRole("radiogroup", { name: "Niveau HSK" });
    expect(group.className).not.toContain("flex-wrap");
    for (const lv of [1, 2, 3, 4, 5, 6]) {
      expect(screen.getByRole("radio", { name: `HSK ${lv}` }).className).toContain("flex-1");
    }
  });
});

describe("dark mode of the fill-in questions", () => {
  it("the correct character gets a dark-theme green, not only the light one", () => {
    render(
      <QuestionView
        item={{ id: "x", level: 2, type: "char_pinyin", before: "你", pinyin: "hǎo", after: "", answer: "好", fr: "Bonjour" }}
        level={2}
        showPinyin={false}
        result={{ correct: true, given: "好" }}
        onAnswer={vi.fn()}
      />
    );
    const filled = screen.getAllByText("好").find((el) => el.className.includes("border-b-2"));
    expect(filled?.className).toContain("dark:text-emerald-400");
  });
});

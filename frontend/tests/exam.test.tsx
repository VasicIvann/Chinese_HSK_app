import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { ExamCard } from "@/components/exam/exam-card";
import { ExamSetting } from "@/components/exam/exam-form";
import { planPoints } from "@/components/exam/exam-section";
import { isoDay, type ExamPlan } from "@/lib/api/exam";

const calls: { path: string; method: string; body?: unknown }[] = [];
let plan: ExamPlan | null = null;
vi.mock("@/lib/api/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/client")>()),
  apiRequest: async (path: string, options: { method?: string; body?: unknown } = {}) => {
    calls.push({ path, method: options.method ?? "GET", body: options.body });
    if (path === "/v1/account/settings") return { hsk_version: "3.0", hsk_level: 4, daily_goal: 100 };
    if (options.method === "DELETE") return undefined;
    return plan;
  },
}));

const PLAN: ExamPlan = {
  level: 4, version: "3.0", scope: "level", date: "2027-02-10", start: "2027-01-01", target: "2027-02-03", days_left: 30, phase: "learn",
  quizzes: ["HSK4"], total: 1000, seen: 300, seen_at_start: 100, per_day: 32, new_today: 2, left_today: 30, due: 8, ahead: -80, ahead_days: -2,
  series: [{ date: "2027-01-01", seen: 120 }, { date: "2027-01-02", seen: 300 }],
};

const wrap = (ui: React.ReactNode) => render(<QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>);

beforeEach(() => {
  calls.length = 0;
  plan = { ...PLAN };
});

describe("the exam goal", () => {
  it("shows nothing without an exam", async () => {
    plan = null;
    const { container } = wrap(<ExamCard onStart={vi.fn()} />);
    await waitFor(() => expect(calls).toHaveLength(1));
    expect(container).toBeEmptyDOMElement();
  });

  it("says what is left today and starts it, twenty words at a time", async () => {
    const onStart = vi.fn();
    wrap(<ExamCard onStart={onStart} />);
    expect(await screen.findByText("Encore 30 nouveaux mots aujourd'hui")).toBeInTheDocument();
    expect(screen.getByText("2 jours de retard")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Apprendre 20 mots" }));
    expect(onStart).toHaveBeenLastCalledWith({ quizzes: ["HSK4"], count: 20, mode: "auto-assess", words: "new" });
    fireEvent.click(screen.getByRole("button", { name: "Réviser 8 mots" }));
    expect(onStart).toHaveBeenLastCalledWith({ quizzes: ["HSK4"], count: 8, mode: "auto-assess", words: "seen" });
  });

  it("asks for the next one once it is over", async () => {
    plan = { ...PLAN, phase: "passed", days_left: -3, left_today: 0 };
    const { container } = wrap(<ExamCard onStart={vi.fn()} />);
    expect(await screen.findByText("Ton HSK 4 est passé")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retirer" }));
    await waitFor(() => expect(container).toBeEmptyDOMElement());
  });

  it("is chosen in the settings", async () => {
    plan = null;
    wrap(<ExamSetting />);
    fireEvent.click(await screen.findByRole("button", { name: "Choisir un examen" }));
    fireEvent.change(screen.getByLabelText("Date"), { target: { value: isoDay(40) } });
    await waitFor(() => expect(screen.getByRole("radio", { name: "HSK 4" })).toBeChecked());
    plan = { ...PLAN };
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));
    expect(await screen.findByText("HSK 4, le 10 février 2027")).toBeInTheDocument();
    expect(calls).toContainEqual({ path: "/v1/account/exam", method: "PUT", body: { level: 4, date: isoDay(40), scope: "level" } });
  });

  it("draws the plan until the exam, and what was done until today", () => {
    const points = planPoints(PLAN);
    expect(points).toHaveLength(41);
    expect(points[1]).toMatchObject({ seen: 300 });
    expect(points[2].seen).toBeUndefined();
    expect(points[33].ideal).toBe(1000);
    expect(points[40].ideal).toBe(1000);
    expect(points[0].ideal).toBe(126);
  });
});

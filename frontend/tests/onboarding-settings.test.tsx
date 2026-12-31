import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import AuthenticatedLayout from "@/app/(app)/layout";
import { WelcomePage } from "@/components/onboarding/welcome-page";
import { AchievementsListener, AchievementsSection } from "@/components/progress/achievements";
import { ProgressListener } from "@/components/progress/progress-listener";
import { QuizSetup } from "@/components/quiz/quiz-setup";
import { designOffered, setDesign } from "@/lib/design";
import { SettingsPage } from "@/components/settings/settings-page";
import type { Achievements, ProgressSummary } from "@/lib/api/progress";
import { PROGRESS_KEY } from "@/lib/api/progress";
import { LanguageProvider } from "@/lib/i18n";

const { toastSuccess, replace, push, nav } = vi.hoisted(() => ({
  toastSuccess: vi.fn(),
  replace: vi.fn(),
  push: vi.fn(),
  nav: { path: "/comprehension" },
}));
vi.mock("sonner", () => ({ toast: { success: toastSuccess, error: vi.fn(), info: vi.fn() } }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.path, useRouter: () => ({ replace, push }) }));
const user = { id: 1, email: "me@example.com", has_password: true, email_verified: true, email_verification_required: true };
const auth = { user, isAuthenticated: true, isHydrating: false, signOut: vi.fn(), updateUser: vi.fn() };
vi.mock("@/lib/auth/auth-context", () => ({ useAuth: () => auth }));

const KEYS = [
  "explorer", "streak", "words", "mastered", "sets", "perfect",
  "listening", "reading", "grammar", "tones", "expression", "drawings",
] as const;

function makeProgress(over: Partial<ProgressSummary> = {}): ProgressSummary {
  return {
    xp: 40,
    rank: { index: 1, key: "rat", hanzi: "鼠", floor: 0, next_key: "rooster", next_xp: 600 },
    streak: { current: 1, best: 1, freezes: 0, max_freezes: 2, today_done: true, next_milestone: 10, next_milestone_xp: 100, week: [] },
    nickname: "Lantern 9272",
    avatar_url: null,
    nickname_prompt: false,
    hidden: false,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    position: 4,
    today_xp: 40,
    daily_cap: 3000,
    daily_goal: 100,
    ...over,
  };
}
function makeAchievements(over: Partial<Achievements> = {}): Achievements {
  return {
    items: KEYS.map((key) => ({ key, value: 0, tier: 0, steps: [5, 25, 100], next: 5, unlocked_at: null })),
    unlocked: 0,
    total: 36,
    fresh: [],
    ...over,
  };
}

let settings: Record<string, unknown>;
let progress: ProgressSummary;
let achievements: Achievements;
const calls: { method: string; path: string; body?: Record<string, unknown> }[] = [];
const puts = (path: string) => calls.filter((c) => c.method === "PUT" && c.path === path).map((c) => c.body);

vi.mock("@/lib/api/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api/client")>()),
  apiRequest: async (path: string, options: { method?: string; body?: Record<string, unknown> } = {}) => {
    const method = options.method ?? "GET";
    calls.push({ method, path, body: options.body });
    if (path === "/v1/account/exam") return null;
    if (path === "/v1/account/settings") {
      if (method === "PUT") settings = { ...settings, ...options.body };
      return settings;
    }
    if (path === "/v1/progress/me") return progress;
    if (path === "/v1/progress/profile") {
      progress = { ...progress, nickname_prompt: false, nickname: String(options.body?.nickname ?? progress.nickname) };
      return progress;
    }
    if (path === "/v1/achievements") return achievements;
    if (path.startsWith("/v1/quizzes"))
      return [1, 2, 3, 4, 5].map((n) => ({ id: n, key: `HSK${n}`, title: `HSK ${n}`, description: null, level: n, version: "3.0" }));
    if (path.startsWith("/v1/srs/stats")) return { due: 0, new: 300, upcoming: 0 };
    if (path === "/v1/auth/me") return user;
    if (path === "/v1/auth/forgot-password") return { status: "sent" };
    if (path === "/v1/achievements/seen") return undefined;
    return {};
  },
}));

function wrap(ui: ReactNode, client = new QueryClient({ defaultOptions: { queries: { retry: false } } })) {
  render(
    <QueryClientProvider client={client}>
      <LanguageProvider>{ui}</LanguageProvider>
    </QueryClientProvider>
  );
  return client;
}

beforeEach(() => {
  settings = { hsk_version: "3.0", pinyin_locked: false, language: "fr", hsk_level: null, daily_goal: 100, onboarding: true };
  progress = makeProgress();
  achievements = makeAchievements();
  calls.length = 0;
  nav.path = "/comprehension";
  toastSuccess.mockClear();
  replace.mockClear();
  window.localStorage.removeItem("hsk.exercise-level");
});

describe("welcome steps", () => {
  it("new accounts are sent there once, others are not", async () => {
    wrap(<AuthenticatedLayout>page</AuthenticatedLayout>);
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/welcome"));
    cleanup();
    replace.mockClear();
    settings.onboarding = false;
    wrap(<AuthenticatedLayout>page</AuthenticatedLayout>);
    await screen.findByRole("button", { name: "Série : 1 jour" });
    expect(replace).not.toHaveBeenCalled();
  });

  it("level, goal and nickname, then the first quiz at that level", async () => {
    progress = makeProgress({ nickname_prompt: true });
    wrap(<WelcomePage />);
    const next = screen.getByRole("button", { name: "Continuer" });
    expect(next).toBeDisabled(); // no level picked yet
    fireEvent.click(screen.getByRole("radio", { name: /^HSK 3\s?,/ }));
    fireEvent.click(next);
    await screen.findByRole("heading", { name: "Combien chaque jour ?" });
    expect(window.localStorage.getItem("hsk.exercise-level")).toBe("3");

    fireEvent.click(screen.getByRole("radio", { name: /200 XP/ }));
    fireEvent.change(await screen.findByLabelText("Ton pseudo"), { target: { value: "a@" } });
    fireEvent.click(screen.getByRole("button", { name: "Continuer" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/3 à 20 caractères/);
    fireEvent.change(screen.getByLabelText("Ton pseudo"), { target: { value: "Petit Panda" } });
    fireEvent.click(screen.getByRole("button", { name: "Continuer" }));

    // Third step: the design, applied as soon as it is picked.
    expect(await screen.findByRole("heading", { name: "Choisis ton design" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: /Porcelaine/ }));
    expect(document.documentElement.dataset.design).toBe("porcelain");
    fireEvent.click(screen.getByRole("button", { name: "Continuer" }));

    fireEvent.click(await screen.findByRole("button", { name: "Lancer mon premier quiz" }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/comprehension?quiz=HSK3&count=10"));
    expect(designOffered()).toBe(true); // no prompt after that
    setDesign("simple");
    expect(puts("/v1/account/settings")).toEqual([{ hsk_level: 3 }, { daily_goal: 200 }, { onboarding: false }]);
    expect(puts("/v1/progress/profile")).toEqual([{ nickname: "Petit Panda" }]);
  });

  it("can be skipped", async () => {
    wrap(<WelcomePage />);
    fireEvent.click(screen.getByRole("button", { name: "Passer" }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/comprehension"));
    expect(puts("/v1/account/settings")).toEqual([{ onboarding: false }]);
  });
});

describe("settings page", () => {
  it("saves the level and the goal, and shows the rest", async () => {
    settings = { ...settings, hsk_level: 2, onboarding: false };
    wrap(<SettingsPage />);
    const levels = screen.getByRole("radiogroup", { name: "Niveau HSK" });
    await waitFor(() => expect(within(levels).getByRole("radio", { name: "HSK 2" })).toBeChecked());
    fireEvent.click(within(levels).getByRole("radio", { name: "HSK 4" }));
    await waitFor(() => expect(within(levels).getByRole("radio", { name: "HSK 4" })).toBeChecked());
    expect(window.localStorage.getItem("hsk.exercise-level")).toBe("4");
    fireEvent.click(screen.getByRole("radio", { name: /50 XP/ }));
    await waitFor(() => expect(puts("/v1/account/settings")).toEqual([{ hsk_level: 4 }, { daily_goal: 50 }]));

    expect(await screen.findByLabelText("Pseudo affiché")).toHaveValue("Lantern 9272");
    expect(screen.getByRole("radio", { name: "Automatique" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Télécharger mes données" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Envoyer le lien" }));
    await waitFor(() => expect(toastSuccess).toHaveBeenCalledWith("Lien envoyé à me@example.com. Il est valable une heure."));
  });

  it("the level is preselected in the vocabulary quiz", async () => {
    settings = { ...settings, hsk_level: 3 };
    wrap(<QuizSetup onStart={vi.fn()} onWheelQuiz={vi.fn()} />);
    await waitFor(() => expect(screen.getByRole("button", { name: "HSK 3" })).toHaveAttribute("aria-pressed", "true"));
    fireEvent.click(screen.getByRole("button", { name: "HSK 3" })); // and can be taken off
    expect(screen.getByRole("button", { name: "HSK 3" })).toHaveAttribute("aria-pressed", "false");
  });
});

describe("achievements", () => {
  it("lists the 12 seals with the way to the next step", async () => {
    achievements.items[5] = { key: "perfect", value: 4, tier: 1, steps: [1, 10, 50], next: 10, unlocked_at: "2026-12-29T10:00:00" };
    achievements.items[9] = { key: "tones", value: 130, tier: 3, steps: [5, 25, 100], next: null, unlocked_at: "2026-12-29T10:00:00" };
    achievements.unlocked = 4;
    wrap(<AchievementsSection />);
    expect(await screen.findAllByRole("listitem")).toHaveLength(12);
    expect(screen.getByText("4 sur 36")).toBeInTheDocument();
    expect(screen.getByText("4 / 10 séries sans erreur")).toBeInTheDocument();
    expect(screen.getByText("(sceau d'argile)")).toBeInTheDocument();
    expect(screen.getByText("130 séries de tons")).toBeInTheDocument();
  });

  it("announces a new seal once", async () => {
    achievements.fresh = [{ key: "perfect", tier: 1 }];
    wrap(<AchievementsListener />);
    await waitFor(() => expect(toastSuccess).toHaveBeenCalledWith("Succès : Sans faute", expect.anything()));
    await waitFor(() => expect(calls).toContainEqual(expect.objectContaining({ method: "POST", path: "/v1/achievements/seen" })));
    expect(toastSuccess).toHaveBeenCalledTimes(1);
  });

  it("groups many seals (past practice) in one message", async () => {
    achievements.fresh = KEYS.slice(0, 7).map((key) => ({ key, tier: 1 }));
    wrap(<AchievementsListener />);
    await waitFor(() => expect(toastSuccess).toHaveBeenCalledWith("7 succès débloqués", expect.anything()));
    expect(toastSuccess).toHaveBeenCalledTimes(1);
  });
});

describe("totals refreshed after a vocabulary quiz", () => {
  it("announces the daily goal and the new rank, once each", async () => {
    const client = wrap(<ProgressListener />);
    await waitFor(() => expect(client.getQueryData(PROGRESS_KEY)).toBeTruthy());
    await new Promise((resolve) => setTimeout(resolve, 0));
    const rooster = { index: 2, key: "rooster" as const, hanzi: "鸡", floor: 600, next_key: "rabbit" as const, next_xp: 2000 };
    progress = makeProgress({ xp: 620, today_xp: 120, rank: rooster });
    await client.refetchQueries({ queryKey: PROGRESS_KEY });
    await waitFor(() => expect(toastSuccess).toHaveBeenCalledWith("Objectif du jour atteint", expect.anything()));
    expect(await screen.findByRole("dialog", { name: /Tu es maintenant Coq/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Continuer" }));
    progress = { ...progress, xp: 640, today_xp: 140 };
    await client.refetchQueries({ queryKey: PROGRESS_KEY });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(toastSuccess).toHaveBeenCalledTimes(1);
  });
});

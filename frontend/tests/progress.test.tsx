import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import LeaderboardPage from "@/app/(app)/leaderboard/page";
import { NicknamePrompt } from "@/components/progress/nickname-prompt";
import { LeaderboardSettings, ProfileProgressView } from "@/components/progress/profile-progress";
import { ProgressChips } from "@/components/progress/progress-chips";
import { ProgressListener } from "@/components/progress/progress-listener";
import { SessionXp, useXpBaseline } from "@/components/progress/session-xp";
import { announceXp, rankProgress, type Leaderboard, type ProgressSummary, type RankInfo } from "@/lib/api/progress";
import { useQuietNotices } from "@/lib/quiet";

const { toastSuccess, toastError } = vi.hoisted(() => ({ toastSuccess: vi.fn(), toastError: vi.fn() }));
vi.mock("sonner", () => ({ toast: { success: toastSuccess, error: toastError } }));

// jsdom cannot decode pictures: the browser-side compression is replaced by a stub.
const { compressAvatar } = vi.hoisted(() => ({ compressAvatar: vi.fn() }));
vi.mock("@/lib/image-resize", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/image-resize")>()),
  compressAvatar,
}));
const SMALL = new Blob([new Uint8Array([82, 73, 70, 70])], { type: "image/webp" });

const RAT: RankInfo = { index: 1, key: "rat", hanzi: "鼠", floor: 0, next_key: "rooster", next_xp: 600 };
const ROOSTER: RankInfo = { index: 2, key: "rooster", hanzi: "鸡", floor: 600, next_key: "rabbit", next_xp: 2000 };

function makeProgress(over: Partial<ProgressSummary> = {}): ProgressSummary {
  return {
    xp: 900,
    rank: ROOSTER,
    streak: {
      current: 12,
      best: 15,
      freezes: 1,
      max_freezes: 2,
      today_done: true,
      next_milestone: 20,
      next_milestone_xp: 200,
      week: ["2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19", "2026-12-20"].map(
        (date, i) => ({ date, active: i < 5 })
      ),
    },
    nickname: "Tigre 0420",
    avatar_url: null,
    nickname_prompt: false,
    hidden: false,
    timezone: "Europe/Paris",
    position: 3,
    today_xp: 120,
    daily_cap: 3000,
    daily_goal: 100,
    ...over,
  };
}

// In-memory API behind apiRequest.
let progress = makeProgress();
let board: Leaderboard = { top: [], me: null, players: 0 };
const calls: { method: string; path: string; body?: unknown }[] = [];

vi.mock("@/lib/api/client", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/api/client")>();
  return {
    ...real,
    apiRequest: async (path: string, options: { method?: string; body?: Record<string, unknown> } = {}) => {
      const method = options.method ?? "GET";
      calls.push({ method, path, body: options.body });
      if (path === "/v1/progress/me") return progress;
      if (path === "/v1/leaderboard") return board;
      if (path.startsWith("/v1/leaderboard/more")) {
        const from = Number(path.split("=")[1]);
        const upTo = Math.min(board.players, from + 50);
        const one = (position: number) => ({ ...board.top[0], position, nickname: `Joueur ${position}`, is_me: position === 11 });
        return { players: board.players, entries: Array.from({ length: upTo - from }, (_, i) => one(from + i + 1)) };
      }
      if (path === "/v1/progress/avatar") {
        if (method === "DELETE") progress = { ...progress, avatar_url: null };
        else progress = { ...progress, avatar_url: "/v1/avatars/" + "a".repeat(32) + ".webp" };
        return progress;
      }
      if (path === "/v1/progress/profile") {
        const body = options.body ?? {};
        if (body.nickname === "Pris") throw new real.ApiError(409, "Ce pseudo est déjà pris.");
        const { nickname_prompt_off, ...rest } = body;
        progress = { ...progress, ...rest };
        if (rest.nickname || nickname_prompt_off) progress = { ...progress, nickname_prompt: false };
        return progress;
      }
      throw new Error(`unexpected ${method} ${path}`);
    },
  };
});

function wrap(ui: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

beforeEach(() => {
  progress = makeProgress();
  board = { top: [], me: null, players: 0 };
  calls.length = 0;
  toastSuccess.mockClear();
  toastError.mockClear();
  compressAvatar.mockReset();
  compressAvatar.mockResolvedValue(SMALL);
});

describe("rankProgress", () => {
  it("goes from 0 at the floor to 1 at the next rank", () => {
    expect(rankProgress(600, ROOSTER)).toBe(0);
    expect(rankProgress(1300, ROOSTER)).toBeCloseTo(0.5);
    expect(rankProgress(5000, ROOSTER)).toBe(1);
    expect(rankProgress(200_000, { ...RAT, index: 10, key: "dragon", next_key: null, next_xp: null })).toBe(1);
  });
});

describe("top bar chips", () => {
  it("shows the streak, opens its panel and closes it with Escape", async () => {
    wrap(<ProgressChips />);
    const button = await screen.findByRole("button", { name: "Série : 12 jours" });
    expect(screen.getByRole("link", { name: "Classement" })).toHaveAttribute("href", "/leaderboard");
    expect(screen.getByRole("link", { name: /900 XP, rang Coq/ })).toHaveAttribute("href", "/account#progress");

    fireEvent.click(button);
    const panel = screen.getByRole("dialog", { name: "Série : 12 jours" });
    expect(within(panel).getByText(/Reviens demain pour le jour 13/)).toBeInTheDocument();
    expect(within(panel).getByText("Prochain palier : 20 jours")).toBeInTheDocument();
    expect(within(panel).getByText("lundi : entraîné")).toBeInTheDocument();
    expect(within(panel).getByText("samedi : pas d'entraînement")).toBeInTheDocument();
    expect(within(panel).getByText("Jokers : 1 sur 2")).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("asks to train when today is not done yet", async () => {
    progress = makeProgress({ streak: { ...makeProgress().streak, today_done: false } });
    wrap(<ProgressChips />);
    fireEvent.click(await screen.findByRole("button", { name: "Série : 12 jours" }));
    expect(screen.getByText("Entraîne-toi aujourd'hui pour passer à 13.")).toBeInTheDocument();
  });
});

describe("profile block", () => {
  it("shows the rank, the 12 ranks and the streak tiles", () => {
    wrap(<ProfileProgressView progress={progress} />);
    expect(screen.getByText(/rang 2 sur 12/)).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Progression vers le rang suivant" })).toBeInTheDocument();
    expect(screen.getByText("Les 12 rangs")).toBeInTheDocument();
    expect(screen.getByText("Tu es 3e.")).toBeInTheDocument();
    expect(screen.getByText("Coq, 600 XP (atteint)")).toBeInTheDocument();
    expect(screen.getByText(/^Dragon, 1\s000\s000 XP$/)).toBeInTheDocument();
    expect(screen.getByText(/^Serpent, 200\s000 XP$/)).toBeInTheDocument();
    expect(screen.getByText(/^Cochon, 10\s000 XP$/)).toBeInTheDocument();
  });

  it("opens the 12 ranks in large, with the XP of each", () => {
    wrap(<ProfileProgressView progress={progress} />);
    fireEvent.click(screen.getByRole("button", { name: "Voir les détails" }));
    const dialog = screen.getByRole("dialog", { name: "Les 12 rangs du HSK Learner" });
    expect(within(dialog).getAllByRole("listitem")).toHaveLength(12);
    expect(within(dialog).getByRole("img", { name: "Dragon" })).toHaveAttribute("src", "/ranks/rank-12.svg");
    expect(within(dialog).getByText(/^dès 1\s000\s000 XP$/)).toBeInTheDocument();
    expect(within(dialog).getByText("Ton rang")).toBeInTheDocument(); // Coq, 900 XP
    expect(within(dialog).getByText(/^encore 1\s100 XP$/)).toBeInTheDocument(); // Lapin at 2 000
    expect(within(dialog).getByRole("button", { name: "Fermer" })).toHaveFocus();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("saves a nickname and shows the API's error when it is taken", async () => {
    wrap(<LeaderboardSettings progress={progress} />);
    const input = screen.getByLabelText("Pseudo affiché");
    const save = screen.getByRole("button", { name: "Enregistrer" });
    expect(save).toBeDisabled();

    fireEvent.change(input, { target: { value: "Pris" } });
    fireEvent.click(save);
    expect(await screen.findByText("Ce pseudo est déjà pris.")).toBeInTheDocument();
    expect(input).toHaveAttribute("aria-invalid", "true");

    fireEvent.change(input, { target: { value: "Dragon 88" } });
    fireEvent.click(save);
    await waitFor(() => expect(toastSuccess).toHaveBeenCalledWith("Enregistré."));
    expect(progress.nickname).toBe("Dragon 88");
  });

  it("can leave the public leaderboard", async () => {
    wrap(<LeaderboardSettings progress={progress} />);
    fireEvent.click(screen.getByLabelText("Ne pas apparaître dans le classement public"));
    await waitFor(() =>
      expect(calls).toContainEqual({ method: "PUT", path: "/v1/progress/profile", body: { hidden: true } })
    );
  });
});

describe("profile picture", () => {
  const corner = (root: HTMLElement) => within(root).getByTestId("rank-corner");

  it("shows the rank badge in large by default, with the badge in the corner", () => {
    wrap(<ProfileProgressView progress={progress} />);
    const avatar = screen.getAllByTestId("profile-avatar")[0];
    const images = avatar.querySelectorAll("img");
    expect(images).toHaveLength(2);
    expect(images[0]).toHaveAttribute("src", "/ranks/rank-2.svg");
    expect(corner(avatar)).toHaveAttribute("src", "/ranks/rank-2.svg");
  });

  it("uploads a picture with a click on the avatar, then can go back to the badge", async () => {
    const { rerender } = wrap(<ProfileProgressView progress={progress} />);
    expect(screen.getByRole("button", { name: "Changer ta photo de profil" })).toBeInTheDocument();
    const file = new File([new Uint8Array([137, 80, 78, 71])], "moi.png", { type: "image/png" });
    fireEvent.change(screen.getByTestId("avatar-input"), { target: { files: [file] } });
    await waitFor(() => expect(toastSuccess).toHaveBeenCalledWith("Photo de profil mise à jour."));
    expect(compressAvatar).toHaveBeenCalledWith(file);
    const upload = calls.find((c) => c.method === "PUT" && c.path === "/v1/progress/avatar");
    expect(upload?.body).toBe(SMALL); // only the compressed square is sent

    rerender(
      <QueryClientProvider client={new QueryClient()}>
        <ProfileProgressView progress={progress} />
      </QueryClientProvider>
    );
    const avatar = screen.getAllByTestId("profile-avatar")[0];
    expect(avatar.querySelectorAll("img")[0].getAttribute("src")).toMatch(/\/v1\/avatars\/a{32}\.webp$/);
    expect(corner(avatar)).toHaveAttribute("src", "/ranks/rank-2.svg");

    fireEvent.click(screen.getByRole("button", { name: "Reprendre le badge du rang" }));
    await waitFor(() => expect(progress.avatar_url).toBeNull());
  });

  it("accepts big photos but refuses files that are not pictures", async () => {
    wrap(<ProfileProgressView progress={progress} />);
    const input = screen.getByTestId("avatar-input");
    fireEvent.change(input, { target: { files: [new File(["x"], "notes.pdf", { type: "application/pdf" })] } });
    expect(toastError).toHaveBeenCalledWith("Ce fichier n'est pas une image lisible par ton navigateur.");

    compressAvatar.mockRejectedValueOnce(new Error("decode"));
    fireEvent.change(input, { target: { files: [new File(["x"], "broken.heic", { type: "image/heic" })] } });
    await waitFor(() => expect(toastError).toHaveBeenCalledTimes(2));
    expect(calls.some((c) => c.path === "/v1/progress/avatar")).toBe(false);

    // 12 MB photo: fine, it is compressed before sending.
    const photo = new File([new Uint8Array(12 * 1024 * 1024)], "IMG_0001.jpg", { type: "image/jpeg" });
    fireEvent.change(input, { target: { files: [photo] } });
    await waitFor(() => expect(calls.some((c) => c.method === "PUT" && c.path === "/v1/progress/avatar")).toBe(true));
  });
});

describe("nickname pop-up", () => {
  beforeEach(() => sessionStorage.clear());

  it("is not shown once a nickname was chosen", async () => {
    wrap(<NicknamePrompt />);
    await waitFor(() => expect(calls.some((c) => c.path === "/v1/progress/me")).toBe(true));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("saves the chosen nickname", async () => {
    progress = makeProgress({ nickname_prompt: true, nickname: "Lantern 9272" });
    wrap(<NicknamePrompt />);
    const dialog = await screen.findByRole("dialog", { name: "Choisis ton pseudo" });
    expect(within(dialog).getByText(/Pour l'instant, tu es « Lantern 9272 »/)).toBeInTheDocument();
    const input = within(dialog).getByLabelText("Pseudo");
    expect(input).toHaveFocus();

    fireEvent.change(input, { target: { value: "a@b" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Enregistrer" }));
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(calls.some((c) => c.method === "PUT")).toBe(false);

    fireEvent.change(input, { target: { value: "  Petit   Panda " } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Enregistrer" }));
    await waitFor(() =>
      expect(calls).toContainEqual({ method: "PUT", path: "/v1/progress/profile", body: { nickname: "Petit Panda" } })
    );
  });

  it("can be closed for this visit, or turned off for good", async () => {
    progress = makeProgress({ nickname_prompt: true });
    const first = wrap(<NicknamePrompt />);
    fireEvent.click(await screen.findByRole("button", { name: "Fermer" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    first.unmount();
    wrap(<NicknamePrompt />); // same visit: not asked again
    await waitFor(() => expect(calls.filter((c) => c.path === "/v1/progress/me").length).toBe(2));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    cleanup();

    sessionStorage.clear(); // next visit
    wrap(<NicknamePrompt />);
    fireEvent.click(await screen.findByRole("button", { name: "Ne plus demander" }));
    await waitFor(() =>
      expect(calls).toContainEqual({ method: "PUT", path: "/v1/progress/profile", body: { nickname_prompt_off: true } })
    );
  });
});

describe("XP of a session", () => {
  function Session({ done, pending = false }: { done: boolean; pending?: boolean }) {
    const baseline = useXpBaseline(true);
    return done ? <SessionXp baseline={baseline} pending={pending} /> : <p>quiz</p>;
  }

  it("counts after saving, then refreshes on XP events", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const ui = (done: boolean, pending = false) => (
      <QueryClientProvider client={client}>
        <Session done={done} pending={pending} />
      </QueryClientProvider>
    );
    const view = render(ui(false));
    await waitFor(() => expect(calls.filter((c) => c.path === "/v1/progress/me").length).toBe(1));
    progress = { ...progress, xp: 960 };
    view.rerender(ui(true, true));
    expect(screen.getByText("Calcul de tes XP…")).toBeInTheDocument();
    view.rerender(ui(true, false));
    expect(await screen.findByText("+60")).toBeInTheDocument();
    expect(screen.getByText("XP gagnés")).toBeInTheDocument();
    expect(screen.getByText(/encore 1\s040 XP avant Lapin/)).toBeInTheDocument();

    progress = { ...progress, xp: 1000 }; // a set sent in the background
    act(() => announceXp({ gained: 40, total: 1000, rank: ROOSTER, ranked_up: false }));
    expect(await screen.findByText("+100")).toBeInTheDocument();
  });
});

describe("leaderboard page", () => {
  const entry = (position: number, nickname: string, xp: number, is_me = false) => ({
    position,
    nickname,
    avatar_url: null as string | null,
    xp,
    rank: xp >= 300 ? ROOSTER : RAT,
    streak: position,
    is_me,
  });

  it("puts the top 3 on the podium, lists the rest and shows my place", async () => {
    board = {
      top: Array.from({ length: 10 }, (_, i) => entry(i + 1, `Joueur ${i + 1}`, 2000 - i * 100)),
      me: entry(14, "Moi", 120, true),
      players: 31,
    };
    wrap(<LeaderboardPage />);
    const podium = await screen.findByRole("region", { name: "Podium" });
    expect(within(podium).getByText("Joueur 1")).toBeInTheDocument();
    expect(within(podium).getByRole("img", { name: "Joueur 1, rang Coq" })).toBeInTheDocument();
    expect(within(podium).getByText("Joueur 3")).toBeInTheDocument();
    expect(within(podium).queryByText("Joueur 4")).not.toBeInTheDocument();
    expect(screen.getByText("Joueur 10")).toBeInTheDocument();
    expect(within(screen.getByRole("list", { name: "Toi" })).getByText("Toi · Moi")).toBeInTheDocument();
    expect(screen.getByText("31 learners classés")).toBeInTheDocument();
  });

  it("unfolds to the last learner, fifty at a time", async () => {
    board = { top: Array.from({ length: 10 }, (_, i) => entry(i + 1, `Joueur ${i + 1}`, 900)), me: entry(11, "Moi", 100, true), players: 70 };
    wrap(<LeaderboardPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Voir tout le classement" }));
    expect(await screen.findByText("Joueur 60")).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Toi" })).toBeNull(); // now in the list
    fireEvent.click(screen.getByRole("button", { name: "En voir 10 de plus" }));
    expect(await screen.findByText("Joueur 70")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /de plus/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Revenir au top 10" }));
    expect(screen.queryByText("Joueur 60")).toBeNull();
    expect(screen.getByRole("list", { name: "Toi" })).toBeInTheDocument();
  });

  it("says so when I am hidden", async () => {
    progress = makeProgress({ hidden: true, position: null });
    board = { top: [entry(1, "Solo", 500)], me: null, players: 1 };
    wrap(<LeaderboardPage />);
    expect(await screen.findByText("Tu n'apparais pas dans le classement.")).toBeInTheDocument();
  });
});

describe("XP events", () => {
  it("adds up the XP in the top bar and opens the new-rank dialog", async () => {
    wrap(
      <>
        <ProgressChips />
        <ProgressListener />
      </>
    );
    expect(await screen.findByRole("link", { name: /XP/ })).toBeInTheDocument();

    act(() => announceXp({ gained: 34, total: 610, rank: ROOSTER, ranked_up: true }));
    expect(screen.getByText("+34 XP")).toBeInTheDocument();
    act(() => announceXp({ gained: 5, total: 615, rank: ROOSTER, ranked_up: false }));
    expect(screen.getByText("+39 XP")).toBeInTheDocument();
    expect(toastSuccess).not.toHaveBeenCalled(); // nothing over the page
    const dialog = await screen.findByRole("dialog", { name: /Tu es maintenant Coq/ });
    expect(within(dialog).getByText(/Prochain rang : Lapin, à 2\s000 XP/)).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Continuer" })).toHaveFocus();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("keeps the good news for the end of a session", async () => {
    function Session() {
      const [running, setRunning] = useState(true);
      useQuietNotices(running);
      return <button onClick={() => setRunning(false)}>end</button>;
    }
    wrap(
      <>
        <ProgressChips />
        <ProgressListener />
        <Session />
      </>
    );
    expect(await screen.findByRole("link", { name: /XP/ })).toBeInTheDocument();
    act(() => announceXp({ gained: 34, total: 610, rank: ROOSTER, ranked_up: true }));
    await act(() => new Promise((r) => setTimeout(r, 1100)));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("end"));
    expect(await screen.findByRole("dialog", { name: /Tu es maintenant Coq/ })).toBeInTheDocument();
  });

  it("syncs the browser's time zone once", async () => {
    progress = makeProgress({ timezone: "UTC" });
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    wrap(<ProgressListener />);
    if (tz === "UTC") return; // nothing to sync on a UTC machine
    await waitFor(() =>
      expect(calls).toContainEqual({ method: "PUT", path: "/v1/progress/profile", body: { timezone: tz } })
    );
  });
});

import { apiRequest } from "@/lib/api/client";

export type RankKey = "rat" | "rooster" | "rabbit" | "goat" | "dog" | "monkey" | "horse" | "ox" | "tiger" | "dragon";

export type RankInfo = {
  /** 1 to 10. */
  index: number;
  key: RankKey;
  hanzi: string;
  /** XP where this rank starts. */
  floor: number;
  next_key: RankKey | null;
  next_xp: number | null;
};

export type ProgressSummary = {
  xp: number;
  rank: RankInfo;
  streak: {
    current: number;
    best: number;
    freezes: number;
    max_freezes: number;
    today_done: boolean;
    next_milestone: number;
    next_milestone_xp: number;
    week: { date: string; active: boolean }[];
  };
  nickname: string;
  hidden: boolean;
  timezone: string;
  /** Place on the leaderboard (null when hidden). */
  position: number | null;
  today_xp: number;
  daily_cap: number;
};

export type LeaderboardEntry = {
  position: number;
  nickname: string;
  xp: number;
  rank: RankInfo;
  streak: number;
  is_me: boolean;
};

export type Leaderboard = { top: LeaderboardEntry[]; me: LeaderboardEntry | null; players: number };

/** What a finished set earned (in the answer of POST /v1/exercises/results). */
export type XpAward = { gained: number; total: number; rank: RankInfo; ranked_up: boolean };

export const PROGRESS_KEY = ["progress"] as const;
export const LEADERBOARD_KEY = ["leaderboard"] as const;

export function getProgress() {
  return apiRequest<ProgressSummary>("/v1/progress/me");
}

export function putProfile(body: { nickname?: string; hidden?: boolean; timezone?: string }) {
  return apiRequest<ProgressSummary>("/v1/progress/profile", { method: "PUT", body });
}

export function getLeaderboard() {
  return apiRequest<Leaderboard>("/v1/leaderboard");
}

/** Progress of a rank: 0..1 between this rank's floor and the next one. */
export function rankProgress(xp: number, rank: RankInfo): number {
  if (rank.next_xp === null) return 1;
  return Math.max(0, Math.min(1, (xp - rank.floor) / (rank.next_xp - rank.floor)));
}

// --- XP events: a finished set tells the app what it earned ------------------------------

const XP_EVENT = "hsk:xp";

export function announceXp(award: XpAward | undefined | null) {
  if (!award || typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<XpAward>(XP_EVENT, { detail: award }));
}

export function onXp(listener: (award: XpAward) => void): () => void {
  const handler = (event: Event) => listener((event as CustomEvent<XpAward>).detail);
  window.addEventListener(XP_EVENT, handler);
  return () => window.removeEventListener(XP_EVENT, handler);
}

import { apiRequest } from "@/lib/api/client";
import type { GameCard } from "@/lib/api/game";

export type RankKey =
  | "rat"
  | "rooster"
  | "rabbit"
  | "goat"
  | "pig"
  | "dog"
  | "monkey"
  | "horse"
  | "ox"
  | "snake"
  | "tiger"
  | "dragon";

export type RankInfo = {
  /** 1 to 12. */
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
  /** Path of the profile picture on the API (null: the rank badge is shown). */
  avatar_url: string | null;
  /** True until a nickname is chosen or the user asked not to be asked again. */
  nickname_prompt: boolean;
  hidden: boolean;
  timezone: string;
  /** Place on the leaderboard (null when hidden). */
  position: number | null;
  today_xp: number;
  daily_cap: number;
  /** XP the user aims at each day (Settings). */
  daily_goal: number;
  /** Coins, chests won that are still closed, envelopes received and not opened. */
  game?: { coins: number; chests: number; gifts?: number };
};

export type LeaderboardEntry = {
  position: number;
  nickname: string;
  avatar_url: string | null;
  xp: number;
  rank: RankInfo;
  streak: number;
  is_me: boolean;
  /** Card this learner chose to show. */
  card?: Pick<GameCard, "key" | "hanzi" | "pinyin" | "rarity" | "meaning" | "level"> | null;
};

export type LeaderboardPageData = { entries: LeaderboardEntry[]; players: number };
export type Leaderboard = { top: LeaderboardEntry[]; me: LeaderboardEntry | null; players: number };

/** What a finished set earned (in the answer of POST /v1/exercises/results). */
export type XpAward = { gained: number; total: number; rank: RankInfo; ranked_up: boolean };

export const PROGRESS_KEY = ["progress"] as const;
export type AchievementKey =
  | "explorer"
  | "streak"
  | "words"
  | "mastered"
  | "sets"
  | "perfect"
  | "listening"
  | "reading"
  | "grammar"
  | "tones"
  | "expression"
  | "drawings"
  | "speaking"
  | "handwriting"
  | "cards";

export type Achievement = {
  key: AchievementKey;
  value: number;
  /** Tier reached: 0 (none) to 3. */
  tier: number;
  /** Value needed for tiers 1, 2 and 3. */
  steps: number[];
  /** Value of the next tier (null once the third is reached). */
  next: number | null;
  unlocked_at: string | null;
};

export type Achievements = {
  items: Achievement[];
  /** Tiers reached, out of `total`. */
  unlocked: number;
  total: number;
  /** Reached but not announced yet. */
  fresh: { key: AchievementKey; tier: number }[];
};

export const ACHIEVEMENTS_KEY = ["achievements"] as const;
export const LEADERBOARD_KEY = ["leaderboard"] as const;

export function getProgress() {
  return apiRequest<ProgressSummary>("/v1/progress/me");
}

export function putProfile(body: {
  nickname?: string;
  hidden?: boolean;
  timezone?: string;
  nickname_prompt_off?: boolean;
}) {
  return apiRequest<ProgressSummary>("/v1/progress/profile", { method: "PUT", body });
}

/** `file`: the 512 px square made by compressAvatar() (lib/image-resize.ts). */
export function putAvatar(file: Blob) {
  return apiRequest<ProgressSummary>("/v1/progress/avatar", { method: "PUT", body: file });
}

export function deleteAvatar() {
  return apiRequest<ProgressSummary>("/v1/progress/avatar", { method: "DELETE" });
}

export function getAchievements() {
  return apiRequest<Achievements>("/v1/achievements");
}

export function postAchievementsSeen() {
  return apiRequest<void>("/v1/achievements/seen", { method: "POST" });
}

export function getMoreLeaderboard(offset: number) {
  return apiRequest<LeaderboardPageData>(`/v1/leaderboard/more?offset=${offset}`);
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

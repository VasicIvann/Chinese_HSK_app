import { apiRequest } from "@/lib/api/client";

export type Rarity = "common" | "rare" | "epic" | "legendary";
export const RARITIES: Rarity[] = ["common", "rare", "epic", "legendary"];
export type ChestKind = "bamboo" | "lacquer" | "jade" | "dragon";

export type GameCard = {
  key: string;
  family: string;
  hanzi: string;
  pinyin: string;
  rarity: Rarity;
  meaning: string;
  note: string;
  /** 0: not found yet. */
  level: number;
  /** Spare copies. */
  copies: number;
  /** Copies and coins for the next level (null at the top level, or when not found). */
  need: number | null;
  cost: number | null;
};

export type DrawnCard = GameCard & {
  new: boolean;
  /** Coins received instead of a copy that can no longer serve. */
  refund: number;
};

export type ChestInfo = {
  kind: ChestKind;
  price: number;
  cards: number;
  /** % per card. */
  odds: Record<Rarity, number>;
  /** At least one card of this rarity, or better. */
  promise: Rarity;
  owned: number;
};

export type QuestKey =
  | "goal"
  | "words"
  | "handwriting"
  | "speaking"
  | "tones"
  | "listening"
  | "reading"
  | "grammar"
  | "classifiers"
  | "perfect"
  | "variety";

export type Quest = { key: QuestKey; value: number; target: number; coins: number; done: boolean; claimed: boolean };

export type CardFamily = {
  key: string;
  hanzi: string;
  pinyin: string;
  name: string;
  found: number;
  total: number;
  claimed: boolean;
};

export type GameState = {
  coins: number;
  chests: ChestInfo[];
  /** An epic / legendary card comes within this many cards at the latest. */
  guarantees: { epic: number; legendary: number };
  chests_opened: number;
  /** Chests just given for the ranks reached. */
  gifts: { rank: string; kind: ChestKind }[];
  quests: { items: Quest[]; chest: { kind: ChestKind; claimed: boolean }; can_swap: boolean; next_at: string };
  shop: { key: string; price: number; bought: boolean }[];
  families: CardFamily[];
  family_reward: { coins: number; chest: ChestKind };
  cards: GameCard[];
  max_level: number;
  showcase: string | null;
};

export type OpenedChest = { kind: ChestKind; cards: DrawnCard[]; coins: number };
export type Reward = { coins: number; chest: ChestKind | null };

export const GAME_KEY = ["game"] as const;

export const getGame = () => apiRequest<GameState>("/v1/game");
export const openChest = (kind: ChestKind, buy: boolean) =>
  apiRequest<OpenedChest>("/v1/game/chests/open", { method: "POST", body: { kind, buy } });
export const upgradeCard = (key: string) =>
  apiRequest<GameCard>("/v1/game/cards/upgrade", { method: "POST", body: { key } });
export const buyCard = (key: string) => apiRequest<DrawnCard>("/v1/game/cards/buy", { method: "POST", body: { key } });
export const putShowcase = (key: string | null) =>
  apiRequest<void>("/v1/game/showcase", { method: "PUT", body: { key } });
export const claimQuest = (key: QuestKey) => apiRequest<Reward>(`/v1/game/quests/${key}/claim`, { method: "POST" });
export const swapQuest = (key: QuestKey) => apiRequest<void>(`/v1/game/quests/${key}/swap`, { method: "POST" });
export const claimFamily = (key: string) => apiRequest<Reward>(`/v1/game/families/${key}/claim`, { method: "POST" });

import { apiRequest } from "@/lib/api/client";
import type { ChestKind } from "@/lib/api/game";

export type WheelPlace = { coins: number; chest: ChestKind | null; odds: number };
export type WheelMode = "free" | "again" | "double";
export type WheelState = {
  /** The free spin of the day is still there. */
  free: boolean;
  paid_left: number;
  prices: Record<Exclude<WheelMode, "free">, number>;
  coins: number;
  /** UTC. */
  resets_at: string;
  /** Clockwise, from the top. */
  places: WheelPlace[];
};
export type WheelSpin = {
  index: number;
  times: 1 | 2;
  /** Coins really won or lost (0 for a chest). */
  change: number;
  chest: ChestKind | null;
  state: WheelState;
};

export const WHEEL_KEY = ["wheel"] as const;
export const getWheel = () => apiRequest<WheelState>("/v1/game/wheel");
export const spinWheel = (mode: WheelMode) => apiRequest<WheelSpin>("/v1/game/wheel", { method: "POST", body: { mode } });

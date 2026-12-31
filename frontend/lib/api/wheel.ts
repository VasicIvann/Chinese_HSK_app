import { apiRequest } from "@/lib/api/client";
import type { ChestKind } from "@/lib/api/game";
import type { DueEntry } from "@/lib/api/types";

/** `double`: the wheel starts again by itself, with everything doubled. */
export type WheelPlace = { coins: number; chest: ChestKind | null; double?: boolean; odds: number };
export type WheelMode = "free" | "again";
export type WheelState = {
  /** The free spin of the day is still there. */
  free: boolean;
  /** The quiz of the day, which opens the wheel. */
  quiz?: { size: number; done: number; open: boolean };
  paid_left: number;
  prices: Record<Exclude<WheelMode, "free">, number>;
  coins: number;
  /** UTC. */
  resets_at: string;
  /** Clockwise, from the top. */
  places: WheelPlace[];
};
export type WheelSpin = {
  /** Where it ends, in `places`. */
  index: number;
  /** 2: it stopped on Double first. */
  times: 1 | 2;
  /** Coins really won or lost (0 for a chest). */
  change: number;
  chest: ChestKind | null;
  state: WheelState;
};

export const WHEEL_KEY = ["wheel"] as const;
/** The words of the quiz of the day still to rate; none left: the wheel is open. */
export const startWheelQuiz = () => apiRequest<DueEntry[]>("/v1/game/wheel/quiz", { method: "POST" });
export const getWheel = () => apiRequest<WheelState>("/v1/game/wheel");
export const spinWheel = (mode: WheelMode) => apiRequest<WheelSpin>("/v1/game/wheel", { method: "POST", body: { mode } });

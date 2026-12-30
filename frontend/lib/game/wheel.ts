import type { WheelPlace, WheelSpin } from "@/lib/api/wheel";

/** Degrees between two places. */
export const stepOf = (places: { length: number }) => 360 / places.length;
export const SPIN_MS = 5600;
const TURNS = 6;

/** Fast, then slower and slower, like a heavy wheel. */
export const ease = (t: number) => 1 - (1 - t) ** 3.4;

/** The wheel that starts again after Double does not have that place any more. */
export const doubledPlaces = (places: WheelPlace[]) => places.filter((place) => !place.double);

/** Where the wheel stops (degrees, always forward) so that place `index` is under the pointer. */
export function stopAngle(from: number, index: number, step: number, random = Math.random): number {
  // Anywhere in the place, never on its edge.
  const inside = (random() - 0.5) * step * 0.76;
  const wanted = (((-index * step + inside) % 360) + 360) % 360;
  const start = Math.ceil(from / 360) * 360;
  return start + TURNS * 360 + wanted;
}

export type Tone = "empty" | "coins" | "gold" | "loss" | "chest" | "double";
export function toneOf(place: Pick<WheelPlace, "coins" | "chest" | "double">): Tone {
  if (place.double) return "double";
  if (place.chest) return "chest";
  if (place.coins === 0) return "empty";
  if (place.coins < 0) return "loss";
  return place.coins >= 1000 ? "gold" : "coins";
}

/** 签: the words on the sticks drawn in a temple to know one's luck. */
export type Luck = { key: "great" | "good" | "nothing" | "bad"; hanzi: string; pinyin: string };
export function luckOf(spin: Pick<WheelSpin, "index" | "chest"> & { places: WheelPlace[] }): Luck {
  const tone = toneOf(spin.places[spin.index]);
  if (tone === "gold" || spin.chest === "dragon" || spin.chest === "jade") return { key: "great", hanzi: "大吉", pinyin: "dàjí" };
  if (tone === "coins" || tone === "chest") return { key: "good", hanzi: "吉", pinyin: "jí" };
  if (tone === "loss") return { key: "bad", hanzi: "小凶", pinyin: "xiǎoxiōng" };
  return { key: "nothing", hanzi: "平", pinyin: "píng" };
}

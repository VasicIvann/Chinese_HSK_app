import { apiRequest } from "@/lib/api/client";
import type { DueEntry, HskLevel } from "@/lib/api/types";

export const SKILLS = ["vocab", "tones", "speaking", "handwriting"] as const;
export type Skill = (typeof SKILLS)[number];

export type WeakWord = DueEntry & { skills: Partial<Record<Skill, number>> };
export type WeakPoints = {
  counts: Record<Skill, number>;
  /** The weakest first. */
  words: WeakWord[];
  papers: { section: "listening" | "reading" | "writing" | "classifiers"; level: HskLevel; rate: number }[];
  grammar: { id: string; title: string; level: HskLevel; rate: number }[];
};

export const WEAK_KEY = ["weak"] as const;
export const getWeakPoints = () => apiRequest<WeakPoints>("/v1/weak");

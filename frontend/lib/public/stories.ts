import type { Lang } from "@/lib/public/content";

/**
 * Learners who passed the HSK after preparing with the site, shown on the home page.
 *
 * Real people only, with their agreement. `quote` holds their own words, unchanged; without
 * one, `text` states the facts.
 */
export type Story = {
  name: string;
  level: 1 | 2 | 3 | 4 | 5;
  /** Month of the result, as shown. */
  date: Record<Lang, string>;
  quote?: Record<Lang, string>;
  text?: Record<Lang, string>;
};

export const STORIES: Story[] = [
  {
    name: "Ivann",
    level: 3,
    date: { en: "December 2026", fr: "décembre 2026" },
    text: {
      en: "I built HSK Trainer to prepare for my own exam, and I got my HSK 3 with it.",
      fr: "J’ai créé HSK Trainer pour préparer mon propre examen, et j’ai obtenu mon HSK 3 avec.",
    },
  },
];

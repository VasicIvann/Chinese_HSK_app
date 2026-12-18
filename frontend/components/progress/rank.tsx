"use client";

import type { RankKey } from "@/lib/api/progress";
import { messages, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export const RANK_M = messages({
  en: {
    names: {
      rat: "Rat",
      rooster: "Rooster",
      rabbit: "Rabbit",
      goat: "Goat",
      dog: "Dog",
      monkey: "Monkey",
      horse: "Horse",
      ox: "Ox",
      tiger: "Tiger",
      dragon: "Dragon",
    } as Record<RankKey, string>,
    rankOf: (n: number) => `rank ${n} of 10`,
    badgeAlt: (name: string) => `Rank: ${name}`,
  },
  fr: {
    names: {
      rat: "Rat",
      rooster: "Coq",
      rabbit: "Lapin",
      goat: "Chèvre",
      dog: "Chien",
      monkey: "Singe",
      horse: "Cheval",
      ox: "Buffle",
      tiger: "Tigre",
      dragon: "Dragon",
    } as Record<RankKey, string>,
    rankOf: (n: number) => `rang ${n} sur 10`,
    badgeAlt: (name: string) => `Rang : ${name}`,
  },
});

export const RANK_KEYS: RankKey[] = ["rat", "rooster", "rabbit", "goat", "dog", "monkey", "horse", "ox", "tiger", "dragon"];

/** Colour of each badge's material (clay, bronze, jade, gold, imperial), for text and bars. */
export const RANK_INK: Record<RankKey, string> = {
  rat: "#9a4a2c",
  rooster: "#9a4a2c",
  rabbit: "#9a4a2c",
  goat: "#7d6b3f",
  dog: "#7d6b3f",
  monkey: "#7d6b3f",
  horse: "#2f8a6c",
  ox: "#2f8a6c",
  tiger: "#9c7310",
  dragon: "#b42318",
};

/** The medallion of a rank (1 to 10). Decorative unless `label` is given. */
export function RankBadge({
  index,
  size = 40,
  label,
  muted = false,
  className,
}: {
  index: number;
  size?: number;
  label?: string;
  muted?: boolean;
  className?: string;
}) {
  const n = Math.min(10, Math.max(1, Math.round(index)));
  return (
    // eslint-disable-next-line @next/next/no-img-element -- small static SVGs, no optimisation needed
    <img
      src={`/ranks/rank-${n}.svg`}
      width={size}
      height={size}
      alt={label ?? ""}
      aria-hidden={label ? undefined : true}
      draggable={false}
      className={cn("shrink-0 select-none", muted && "opacity-35 grayscale", className)}
    />
  );
}

export function useRankName() {
  const t = useT(RANK_M);
  return (key: RankKey) => t.names[key];
}

/** The streak flame (filled when today is done, grey otherwise). */
export function Flame({ size = 18, lit = true, className }: { size?: number; lit?: boolean; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className={cn("shrink-0", className)}>
      <path
        d="M12.6 2.2c.4 3-1.6 4.6-3 6.3C8 10.3 7 12 7 14.2 7 17.7 9.4 20.5 12.5 20.5S18 18 18 14.6c0-2.6-1.3-4.3-2.3-5.4-.2 1.6-1 2.6-2 3 .6-3.7-.2-7.6-1.1-10Z"
        fill={lit ? "#e8590c" : "#b9b0a6"}
      />
      <path
        d="M12.5 20.5c-1.9 0-3.2-1.5-3.2-3.3 0-1.6 1-2.6 1.9-3.6.3 1 .9 1.6 1.6 1.8-.1-1.4.4-2.6 1.3-3.5.3 1.4 1.6 2.6 1.6 4.8 0 2.2-1.4 3.8-3.2 3.8Z"
        fill={lit ? "#ffc53d" : "#e3ddd6"}
      />
    </svg>
  );
}

export function formatXp(xp: number, language: "en" | "fr") {
  return new Intl.NumberFormat(language === "fr" ? "fr-FR" : "en-US").format(xp);
}

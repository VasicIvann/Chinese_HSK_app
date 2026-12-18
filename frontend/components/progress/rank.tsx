"use client";

import { apiUrl } from "@/lib/api/client";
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
      pig: "Pig",
      dog: "Dog",
      monkey: "Monkey",
      horse: "Horse",
      ox: "Ox",
      snake: "Snake",
      tiger: "Tiger",
      dragon: "Dragon",
    } as Record<RankKey, string>,
    rankOf: (n: number) => `rank ${n} of 12`,
    badgeAlt: (name: string) => `Rank: ${name}`,
  },
  fr: {
    names: {
      rat: "Rat",
      rooster: "Coq",
      rabbit: "Lapin",
      goat: "Chèvre",
      pig: "Cochon",
      dog: "Chien",
      monkey: "Singe",
      horse: "Cheval",
      ox: "Buffle",
      snake: "Serpent",
      tiger: "Tigre",
      dragon: "Dragon",
    } as Record<RankKey, string>,
    rankOf: (n: number) => `rang ${n} sur 12`,
    badgeAlt: (name: string) => `Rang : ${name}`,
  },
});

export const RANK_KEYS: RankKey[] = [
  "rat",
  "rooster",
  "rabbit",
  "goat",
  "pig",
  "dog",
  "monkey",
  "horse",
  "ox",
  "snake",
  "tiger",
  "dragon",
];

/** Colour of each badge's material (clay, bronze, jade, gold, imperial), for text and bars. */
export const RANK_INK: Record<RankKey, string> = {
  rat: "#9a4a2c",
  rooster: "#9a4a2c",
  rabbit: "#9a4a2c",
  goat: "#7d6b3f",
  pig: "#7d6b3f",
  dog: "#7d6b3f",
  monkey: "#2f8a6c",
  horse: "#2f8a6c",
  ox: "#2f8a6c",
  snake: "#9c7310",
  tiger: "#9c7310",
  dragon: "#b42318",
};

/** The medallion of a rank (1 to 12). Decorative unless `label` is given. */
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
  const n = Math.min(12, Math.max(1, Math.round(index)));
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

/**
 * The profile picture of an HSK Learner, as in games: the user's photo (or, by default, the
 * badge of their rank) in large, with the rank badge pinned to its bottom-right corner.
 * The box is square: `size` is its width, and `className` can shrink it (max-w-…).
 */
export function ProfileAvatar({
  avatarUrl,
  rankIndex,
  rankKey,
  size = 40,
  label,
  className,
}: {
  avatarUrl?: string | null;
  rankIndex: number;
  rankKey: RankKey;
  size?: number;
  /** Accessible name (e.g. "Lantern 9272, rank Rooster"); decorative when omitted. */
  label?: string;
  className?: string;
}) {
  const n = Math.min(12, Math.max(1, Math.round(rankIndex)));
  const ink = RANK_INK[rankKey];
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-testid="profile-avatar"
      className={cn("relative inline-block aspect-square shrink-0 select-none", className)}
      style={{ width: size }}
    >
      {avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- 256 px WebP served by the API
        <img
          src={apiUrl(avatarUrl)}
          alt=""
          draggable={false}
          className="h-full w-full rounded-full bg-muted object-cover"
          style={{ boxShadow: `0 0 0 ${Math.max(2, Math.round(size / 28))}px ${ink}` }}
        />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- small static SVGs
        <img src={`/ranks/rank-${n}.svg`} alt="" draggable={false} className="h-full w-full" />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element -- small static SVGs */}
      <img
        src={`/ranks/rank-${n}.svg`}
        alt=""
        draggable={false}
        data-testid="rank-corner"
        className="absolute -bottom-[3%] -right-[3%] w-[42%] drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]"
      />
    </span>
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

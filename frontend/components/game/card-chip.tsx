import type { LeaderboardEntry } from "@/lib/api/progress";
import { cn } from "@/lib/utils";

/** The card a learner shows next to their name: its word, in the colour of its rarity. */
export function CardChip({ card, className }: { card: NonNullable<LeaderboardEntry["card"]>; className?: string }) {
  return (
    <span
      title={`${card.pinyin} · ${card.meaning}`}
      className={cn("hanzi inline-block whitespace-nowrap rounded border px-1.5 text-xs font-semibold leading-5", className)}
      style={{ color: `var(--rarity-${card.rarity})`, borderColor: `var(--rarity-${card.rarity})` }}
    >
      {card.hanzi}
      <span className="sr-only"> ({card.meaning})</span>
    </span>
  );
}

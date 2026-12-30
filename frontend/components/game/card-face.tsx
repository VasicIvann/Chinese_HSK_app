"use client";

import { useId, type CSSProperties, type PointerEvent } from "react";

import { Glyph, WrittenGlyph } from "@/components/game/glyph";
import type { GameCard, Rarity } from "@/lib/api/game";
import { messages, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export const CARD_TEXT = messages({
  en: {
    rarity: { common: "Common", rare: "Rare", epic: "Epic", legendary: "Legendary" } as Record<Rarity, string>,
    level: (n: number) => `level ${n}`,
    missing: (rarity: string) => `Card not found yet (${rarity})`,
    frames: "The frames to win",
    frame: { 1: "Plain", 2: "Bronze", 3: "Silver", 4: "Gold", 5: "Imperial" },
  },
  fr: {
    rarity: { common: "Commune", rare: "Rare", epic: "Épique", legendary: "Légendaire" } as Record<Rarity, string>,
    level: (n: number) => `niveau ${n}`,
    missing: (rarity: string) => `Carte pas encore trouvée (${rarity})`,
    frames: "Les cadres à gagner",
    frame: { 1: "Simple", 2: "Bronze", 3: "Argent", 4: "Or", 5: "Impérial" },
  },
});

/** Background motif of each family, one 48 × 48 tile drawn in line. */
const MOTIFS: Record<string, string> = {
  // paw prints
  zodiac: "M12 20a4 3.400 0 1 0 8 0 4 3.400 0 1 0-8 0M34 42a4 3.400 0 1 0 8 0 4 3.400 0 1 0-8 0M7.9 14a1.6 1.600 0 1 0 3.200 0 1.600 1.600 0 1 0-3.200 0M12.4 10.5a1.6 1.600 0 1 0 3.200 0 1.600 1.600 0 1 0-3.200 0M17.4 10.8a1.6 1.600 0 1 0 3.200 0 1.600 1.600 0 1 0-3.200 0M21.4 15a1.6 1.600 0 1 0 3.200 0 1.600 1.600 0 1 0-3.200 0M29.9 36a1.6 1.600 0 1 0 3.200 0 1.600 1.600 0 1 0-3.200 0M34.4 32.5a1.6 1.600 0 1 0 3.200 0 1.600 1.600 0 1 0-3.200 0M39.4 32.8a1.6 1.600 0 1 0 3.200 0 1.600 1.600 0 1 0-3.200 0M43.4 37a1.6 1.600 0 1 0 3.200 0 1.600 1.600 0 1 0-3.200 0",
  // bowl and steam
  food: "M10 24h20a10 9 0 0 1-20 0M15 33h10M15 19c-2-3 2-4 0-7M20 19c-2-3 2-4 0-7M25 19c-2-3 2-4 0-7M38 44c-2-3 2-4 0-7",
  // ridges
  nature: "M0 30l10-14 8 10 8-16 12 20 10-10M0 46l12-9 10 6 12-10 14 13",
  // meander
  arts: "M0 40h40V8H8v24h24V16H16v8h8M48 40h-8",
  // endless knot
  festivals: "M24 6l18 18-18 18L6 24zM24 15l9 9-9 9-9-9zM24 6v36M6 24h36",
  // roof tiles
  places: "M0 24a12 12 0 0 0 24 0 12 12 0 0 0 24 0M-12 48a12 12 0 0 0 24 0 12 12 0 0 0 24 0 12 12 0 0 0 24 0M0 0a12 12 0 0 0 24 0 12 12 0 0 0 24 0",
  // auspicious clouds
  myths: "M4 30c0-6 8-8 11-3 1-9 15-9 16 0 4-4 12-1 11 5H8M20 27c0-4 6-4 6 0s-5 4-5 1M30 10c0-4 6-4 6 0h6M4 10h12",
  // towers and houses
  cities: "M0 46h48M3 46V22h10v24M13 46V10l5-6 5 6v36M23 46V28h9v18M32 46V16h12v30M7 28h2M7 35h2M17 17h2M17 25h2M17 33h2M36 23h4M36 30h4M36 37h4",
  // speech bubble with a smile
  fun: "M6 8h26a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4H18l-7 7v-7H6a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4zM12 15v1M26 15v1M12 20c3 4 11 4 14 0M40 38a3 3 0 1 0 6 0 3 3 0 1 0-6 0",
  // writing grid
  idioms: "M0 0h48v48H0zM24 0v48M0 24h48M0 0l48 48M48 0L0 48",
};

export function CardMotif({ family, className }: { family: string; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg className={cn("absolute inset-0 h-full w-full", className)} aria-hidden>
      <defs>
        <pattern id={id} width="48" height="48" patternUnits="userSpaceOnUse" patternTransform="scale(.75)">
          <path d={MOTIFS[family] ?? MOTIFS.myths} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

/** The picture of a card's word (public/card-art, drawn for this site: docs/GAME.md). */
export const cardArt = (key: string) => `/card-art/${key.replace(".", "-")}.webp`;

/** The frame a card wins with its level: bronze, silver, gold, then the imperial one. None at level 1. */
export const cardFrame = (level: number) => (level >= 2 ? `/card-art/frame-${Math.min(level, 5)}.webp` : null);

type CardLike = Pick<GameCard, "key" | "family" | "hanzi" | "pinyin" | "rarity" | "meaning" | "level">;

type Props = {
  card: CardLike;
  /** The two characters of the family, on the seal. */
  seal?: string;
  /** Writes the word stroke by stroke. */
  written?: boolean;
  /** Leans towards the pointer, with light running over the epic and legendary cards. */
  lively?: boolean;
  /** Only the picture, without the word over it. */
  bare?: boolean;
  /** The frame has just been won: it comes to settle around the card. */
  fresh?: boolean;
  className?: string;
  style?: CSSProperties;
};

/** The front of a card. Everything is sized from its width, so one drawing serves every size. */
export function CardFace({ card, seal, written, lively, bare, fresh, className, style }: Props) {
  const t = useT(CARD_TEXT);
  const lean = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width;
    const y = (event.clientY - box.top) / box.height;
    event.currentTarget.style.setProperty("--x", x.toFixed(3));
    event.currentTarget.style.setProperty("--y", y.toFixed(3));
    event.currentTarget.dataset.lean = "";
  };
  const rest = (event: PointerEvent<HTMLDivElement>) => {
    delete event.currentTarget.dataset.lean;
    event.currentTarget.style.setProperty("--x", ".5");
    event.currentTarget.style.setProperty("--y", ".5");
  };
  const long = card.meaning.length > 22;
  const frame = cardFrame(card.level);
  return (
    <div className={cn("game-card", lively && "game-card-lively", className)} style={style} onPointerMove={lively ? lean : undefined} onPointerLeave={lively ? rest : undefined}>
      <div className="game-card-body" data-rarity={card.rarity} data-level={card.level} data-bare={bare ? "" : undefined}>
        <CardMotif family={card.family} className="game-card-motif" />
        {/* Hidden if it cannot be loaded: the motif of the family then shows, as a background. */}
        {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed */}
        <img
          src={cardArt(card.key)}
          alt=""
          width={552}
          height={773}
          loading={lively ? "eager" : "lazy"}
          decoding="async"
          draggable={false}
          className="game-card-art"
          onError={(event) => {
            event.currentTarget.hidden = true;
          }}
        />
        <div className="game-card-veil" aria-hidden />
        {!frame && <div className="game-card-frame" aria-hidden />}
        {seal && (
          <span className="game-card-seal hanzi" aria-hidden>
            {[...seal].map((c, i) => (
              <span key={i}>{c}</span>
            ))}
          </span>
        )}
        {card.level > 0 && (
          <span className="game-card-level" aria-label={t.level(card.level)}>
            {Array.from({ length: 5 }, (_, i) => (
              <i key={i} data-on={i < card.level ? "" : undefined} />
            ))}
          </span>
        )}
        <div className="game-card-glyph" data-length={[...card.hanzi].length}>
          {written ? <WrittenGlyph hanzi={card.hanzi} family={card.family} /> : <Glyph hanzi={card.hanzi} family={card.family} />}
          <span className="sr-only">{card.hanzi}</span>
        </div>
        <div className="game-card-text">
          <span className="game-card-pinyin">{card.pinyin}</span>
          <span className={cn("game-card-meaning", long && "game-card-meaning-long")}>{card.meaning}</span>
        </div>
        {(card.rarity === "epic" || card.rarity === "legendary") && <div className="game-card-foil" aria-hidden />}
      </div>
      {frame && (
        <div className="game-card-border" data-fresh={fresh ? "" : undefined} aria-hidden>
          <CardFrame src={frame} />
          {lively && card.level >= 4 && <div className="game-card-shine" style={{ maskImage: `url(${frame})`, WebkitMaskImage: `url(${frame})` }} />}
        </div>
      )}
    </div>
  );
}

function CardFrame({ src }: { src: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- already sized and compressed
    <img
      src={src}
      alt=""
      width={627}
      height={847}
      decoding="async"
      draggable={false}
      onError={(event) => {
        event.currentTarget.hidden = true;
      }}
    />
  );
}

/** What each level looks like, on the picture of the card: the frames to win. */
export function CardFrames({ card, max }: { card: CardLike; max: number }) {
  const t = useT(CARD_TEXT);
  return (
    <ol className="grid grid-cols-5 gap-x-3 gap-y-1" aria-label={t.frames}>
      {Array.from({ length: max }, (_, i) => i + 1).map((level) => {
        const frame = cardFrame(level);
        return (
          <li key={level} className="flex min-w-0 flex-col items-center gap-1.5 text-center" aria-current={level === card.level ? "true" : undefined}>
            <div className={cn("game-card", level > card.level && "opacity-55")}>
              <div className="game-card-body" data-rarity={card.rarity} data-level={level}>
                {/* eslint-disable-next-line @next/next/no-img-element -- already sized and compressed */}
                <img src={cardArt(card.key)} alt="" width={552} height={773} decoding="async" draggable={false} className="game-card-art" />
                {!frame && <div className="game-card-frame" aria-hidden />}
              </div>
              {frame && (
                <div className="game-card-border">
                  <CardFrame src={frame} />
                </div>
              )}
            </div>
            <span className={cn("text-xs leading-tight", level === card.level ? "font-bold" : "text-muted-foreground")}>{t.frame[level as 1 | 2 | 3 | 4 | 5]}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** A card not found yet: its family and rarity are known, not the word. */
export function CardMissing({ family, rarity, className }: { family: string; rarity: Rarity; className?: string }) {
  const t = useT(CARD_TEXT);
  return (
    <div className={cn("game-card", className)}>
      <div className="game-card-missing" data-rarity={rarity} role="img" aria-label={t.missing(t.rarity[rarity])}>
        <CardMotif family={family} className="game-card-motif" />
        <span aria-hidden>?</span>
        <i aria-hidden />
      </div>
    </div>
  );
}

/** The back, the same for every card. */
export function CardBack({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <div className={cn("game-card", className)} style={style} aria-hidden>
      <div className="game-card-back">
        <CardMotif family="festivals" className="game-card-motif" />
        <span className="hanzi">学</span>
      </div>
    </div>
  );
}

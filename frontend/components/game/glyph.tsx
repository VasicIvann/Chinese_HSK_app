"use client";

import { useQuery } from "@tanstack/react-query";
import { useId } from "react";

import { hanCharacters, loadStrokes } from "@/lib/strokes";
import { cn } from "@/lib/utils";

/** The brush-written characters of one family of cards (public/strokes/cards). */
function useFamilyGlyphs(family: string) {
  return useQuery({
    queryKey: ["card-glyphs", family],
    queryFn: async () => {
      const response = await fetch(`/strokes/cards/${family}.json`);
      if (!response.ok) throw new Error(String(response.status));
      return (await response.json()) as Record<string, string[]>;
    },
    staleTime: Infinity,
    gcTime: Infinity,
  });
}

/** Where each character goes: 1 centred, 2 and 3 in a column, 4 in a square read left to right. */
function layout(n: number): { cells: [number, number][]; width: number; height: number } {
  if (n <= 1) return { cells: [[0, 0]], width: 1, height: 1 };
  if (n === 4) return { cells: [[0, 0], [1, 0], [0, 1], [1, 1]], width: 2, height: 2 };
  return { cells: Array.from({ length: n }, (_, i) => [0, i]), width: 1, height: n };
}

const CELL = 1024;
/** The data has its baseline 124 units above the bottom, and y going up. */
const flip = (column: number, row: number) => `translate(${column * CELL} ${row * CELL + 900}) scale(1 -1)`;

type Props = { hanzi: string; family: string; className?: string };

/** The word of a card in brush strokes. */
export function Glyph({ hanzi, family, className }: Props) {
  const { data } = useFamilyGlyphs(family);
  const chars = hanCharacters(hanzi);
  const { cells, width, height } = layout(chars.length);
  return (
    <svg viewBox={`0 0 ${width * CELL} ${height * CELL}`} className={cn("block", className)} aria-hidden>
      {chars.map((char, i) => (
        <g key={i} transform={flip(...cells[i])} fill="currentColor">
          {data?.[char]?.map((d, k) => <path key={k} d={d} />)}
        </g>
      ))}
    </svg>
  );
}

/** The same, written stroke by stroke in the right order. */
export function WrittenGlyph({
  hanzi,
  family,
  className,
  speed = 1,
}: {
  hanzi: string;
  /** Family of the card: its still drawing is shown if the strokes cannot be loaded. */
  family?: string;
  className?: string;
  speed?: number;
}) {
  const id = useId().replace(/:/g, "");
  const chars = hanCharacters(hanzi);
  const { cells, width, height } = layout(chars.length);
  const { data, isError } = useQuery({
    queryKey: ["strokes", hanzi],
    queryFn: () => Promise.all(chars.map(loadStrokes)),
    staleTime: Infinity,
    retry: 1,
  });
  // Always about the same time, whatever the number of strokes.
  const total = data?.reduce((n, c) => n + c.strokes.length, 0) ?? 1;
  const step = Math.min(130, 1500 / total) / speed;
  const before = data?.map((_, i) => data.slice(0, i).reduce((n, c) => n + c.strokes.length, 0));
  if (isError && family) return <Glyph hanzi={hanzi} family={family} className={className} />;
  return (
    <svg viewBox={`0 0 ${width * CELL} ${height * CELL}`} className={cn("block", className)} aria-hidden>
      {data?.map((char, i) => (
        <g key={i} transform={flip(...cells[i])}>
          {char.strokes.map((d, k) => (
            <g key={k}>
              <clipPath id={`${id}-${i}-${k}`}>
                <path d={d} />
              </clipPath>
              <path
                d={`M${char.medians[k].map((p) => p.join(" ")).join("L")}`}
                clipPath={`url(#${id}-${i}-${k})`}
                pathLength={1}
                fill="none"
                stroke="currentColor"
                strokeWidth={210}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="glyph-stroke"
                style={{ animationDelay: `${(before![i] + k) * step}ms`, animationDuration: `${step * 1.9}ms` }}
              />
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}

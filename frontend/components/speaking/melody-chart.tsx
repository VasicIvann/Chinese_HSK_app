"use client";

import { useMemo } from "react";

import type { SyllableScore } from "@/lib/pronunciation/score";
import { useTr } from "@/lib/i18n";

/** Semitones shown above and below the middle of the voice. */
const TOP = 9;
const BOTTOM = -11;
const HEIGHT = 150;
const COLUMN = 130;

const y = (semitones: number) => ((TOP - Math.max(BOTTOM, Math.min(TOP, semitones))) / (TOP - BOTTOM)) * HEIGHT;

/** A smooth line through the points of one syllable, inside its column. */
function linePath(contour: number[], column: number): string {
  const pad = 20;
  const points = contour.map((v, i) => [column * COLUMN + pad + (i * (COLUMN - 2 * pad)) / (contour.length - 1), y(v)]);
  return points
    .map(([px, py], i) => {
      if (i === 0) return `M${px.toFixed(1)} ${py.toFixed(1)}`;
      const [qx, qy] = points[i - 1];
      const mid = (qx + px) / 2;
      return `C${mid.toFixed(1)} ${qy.toFixed(1)} ${mid.toFixed(1)} ${py.toFixed(1)} ${px.toFixed(1)} ${py.toFixed(1)}`;
    })
    .join("");
}

const COLORS = { good: "var(--melody-good)", close: "var(--melody-close)", wrong: "var(--melody-wrong)" } as const;

type Props = {
  /** Native melody of each syllable (null: neutral tone without a recording). */
  model: (number[] | null)[];
  /** The learner's, once measured, around the same middle. */
  mine?: { contour: number[]; verdict: SyllableScore["verdict"] }[] | null;
  /** While speaking: the pitch measured so far, one value per 10 ms (NaN: no voice). */
  live?: number[] | null;
  label: string;
};

/** The melody of the word: the native voice as a wide band, the learner's voice drawn over it. */
export function MelodyChart({ model, mine, live, label }: Props) {
  const tr = useTr();
  const n = model.length;
  const width = n * COLUMN;
  const livePaths = useMemo(() => {
    if (!live?.length) return [];
    const from = live.findIndex((v) => !Number.isNaN(v));
    if (from < 0) return [];
    const span = Math.max(live.length - from, n * 28);
    const paths: string[] = [];
    let path = "";
    for (let i = from; i < live.length; i++) {
      if (Number.isNaN(live[i])) {
        if (path) paths.push(path);
        path = "";
        continue;
      }
      path += `${path ? "L" : "M"}${(12 + ((i - from) / span) * (width - 24)).toFixed(1)} ${y(live[i]).toFixed(1)}`;
    }
    if (path) paths.push(path);
    return paths;
  }, [live, n, width]);

  return (
    <figure className="w-full">
      <svg
        viewBox={`0 0 ${width} ${HEIGHT}`}
        role="img"
        aria-label={label}
        className="melody mx-auto block w-full overflow-visible"
        style={{ maxWidth: n === 1 ? 200 : n * 190 }}
      >
        {model.map((_, i) => (
          <rect key={i} x={i * COLUMN + 4} y={0} width={COLUMN - 8} height={HEIGHT} rx={12} className="fill-muted/60" />
        ))}
        {[6, 0, -6].map((level) => (
          <line key={level} x1={8} x2={width - 8} y1={y(level)} y2={y(level)} className="stroke-foreground/10" strokeWidth={1} />
        ))}
        {model.map((contour, i) =>
          contour ? (
            <path key={i} d={linePath(contour, i)} fill="none" strokeLinecap="round" strokeWidth={15} className="stroke-primary/25 dark:stroke-primary/45" />
          ) : (
            <circle key={i} cx={i * COLUMN + COLUMN / 2} cy={y(0)} r={9} className="fill-primary/25 dark:fill-primary/45" />
          )
        )}
        {mine?.map(({ contour, verdict }, i) => (
          <path
            key={i}
            d={linePath(contour, i)}
            pathLength={1}
            fill="none"
            stroke={COLORS[verdict]}
            strokeWidth={5}
            strokeLinecap="round"
            className="melody-mine"
            style={{ animationDelay: `${i * 180}ms` }}
          />
        ))}
        {livePaths.map((d, i) => (
          <path key={i} d={d} fill="none" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" className="stroke-foreground/80" />
        ))}
      </svg>
      <figcaption className="mt-2 flex justify-center gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-5 rounded-full bg-primary/30" aria-hidden /> {tr("the model", "le modèle")}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-1 w-5 rounded-full bg-foreground/80" aria-hidden /> {tr("your voice", "ta voix")}
        </span>
      </figcaption>
    </figure>
  );
}

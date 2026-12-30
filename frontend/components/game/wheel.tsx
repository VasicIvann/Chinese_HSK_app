"use client";

import { forwardRef } from "react";

import { Chest, Coin } from "@/components/game/chest";
import type { WheelPlace } from "@/lib/api/wheel";
import { stepOf, toneOf } from "@/lib/game/wheel";
import { cn } from "@/lib/utils";

const R = 168;
const point = (angle: number, radius: number) => {
  const a = ((angle - 90) * Math.PI) / 180;
  return `${(Math.cos(a) * radius).toFixed(2)} ${(Math.sin(a) * radius).toFixed(2)}`;
};
const sector = (step: number) => `M0 0L${point(-step / 2, R)}A${R} ${R} 0 0 1 ${point(step / 2, R)}Z`;
const STUDS = 24;

type Props = {
  places: WheelPlace[];
  times?: 1 | 2;
  /** The place it stopped on: the others step back. */
  won?: number | null;
  /** The lights of the rim run. */
  running?: boolean;
  /** Small, without the prizes. */
  mini?: boolean;
  className?: string;
};

/**
 * 转盘: the wheel. The rim stands still; the disc turns by its --turn (degrees), set by the page.
 * Colours: black for nothing, yellow for coins, gold for the thousand, red for losses, green for chests,
 * violet for the place that doubles everything.
 * The rim and the lights wear the design (app/wheel.css).
 */
export const Wheel = forwardRef<HTMLDivElement, Props>(function Wheel({ places, times = 1, won = null, running, mini, className }, disc) {
  const step = stepOf(places);
  const shape = sector(step);
  return (
    <div className={cn("wheel", className)} data-running={running ? "" : undefined} data-double={times === 2 ? "" : undefined} aria-hidden>
      <svg viewBox="-200 -200 400 400" className="wheel-rim">
        <circle r="198" className="wheel-rim-edge" />
        <circle r="192" className="wheel-rim-band" />
        <circle r="172" className="wheel-rim-edge" />
        {Array.from({ length: STUDS }, (_, i) => (
          <circle key={i} r={mini ? 8 : 5.6} cx="0" cy="-182" transform={`rotate(${(i * 360) / STUDS + 7.5})`} className="wheel-stud" style={{ "--n": i % 4 } as React.CSSProperties} />
        ))}
      </svg>
      <div ref={disc} className="wheel-disc">
        <svg viewBox="-200 -200 400 400">
          {places.map((place, i) => (
            <path key={i} d={shape} transform={`rotate(${i * step})`} className="wheel-sector" data-tone={toneOf(place)} data-won={won === i ? "" : undefined} data-off={won !== null && won !== i ? "" : undefined} />
          ))}
          <circle r={R} className="wheel-shade" />
        </svg>
        {!mini &&
          places.map((place, i) => (
            <span key={i} className="wheel-label" data-tone={toneOf(place)} data-off={won !== null && won !== i ? "" : undefined} style={{ rotate: `${i * step}deg` }}>
              {place.double ? (
                <>
                  <b className="wheel-number">×2</b>
                  <b className="wheel-double">Double</b>
                </>
              ) : place.chest ? (
                <>
                  <Chest kind={place.chest} className="wheel-chest" />
                  {times === 2 && <b className="wheel-times">×2</b>}
                </>
              ) : (
                <>
                  <b key={times} className="wheel-number">
                    {place.coins < 0 ? "−" : ""}
                    {Math.abs(place.coins * times)}
                  </b>
                  {place.coins !== 0 && <Coin className="wheel-coin" />}
                </>
              )}
            </span>
          ))}
      </div>
      <span className="wheel-hub hanzi">{times === 2 ? "×2" : "转"}</span>
    </div>
  );
});
